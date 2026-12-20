"use client";

import { useState, useEffect, useRef, use, useMemo } from "react";
import { db, storage } from "@/lib/firebase"; 
import { 
  collection, addDoc, deleteDoc, doc, getDoc, updateDoc, setDoc,
  arrayUnion, arrayRemove, increment, serverTimestamp, 
  query, where, orderBy, onSnapshot 
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL, uploadBytesResumable } from "firebase/storage";
import { 
  Loader2, Camera, Image as ImageIcon, Lock, Globe, 
  Trash2, User, X, AlertCircle, MessageSquare, 
  Play, Ban, Search,
  Sparkles
} from "lucide-react";

import { extractFaceDescriptors } from "@/lib/faceRecognition";
import FaceSearchModal from "@/components/guest/FaceSearchModal";

import { THEMES } from "@/lib/themes";
import { motion, AnimatePresence } from "framer-motion";
import InstaCurator from "@/components/InstaCurator"; 
import { compressImage } from "@/lib/compression";
import { getThumbnailUrl, generateVideoThumbnail } from "@/lib/utils"; 
import ThemeWrapper from "@/components/themes/ThemeWrapper";
import LikeButton from "@/components/LikeButton";
// --- YENİ BİLEŞENLER ---
import AudioPlayer from "@/components/guest/AudioPlayer";
import GuestbookInput from "@/components/guest/GuestbookInput";
import GuestLogin from "@/components/guest/GuestLogin"; 

// =================================================================================================
// 1. TİP TANIMLAMALARI VE YARDIMCI FONKSİYONLAR
// =================================================================================================

interface MediaItem {
  id: string;
  url: string;
  thumbnailUrl?: string; 
  guestName: string;
  type: "image" | "video";
  createdAt: any;
  deviceId: string;
  isPublic: boolean;
  likeCount?: number; 
  likes?: string[]; 
  faceDescriptors?: number[][];
}

interface MessageItem {
  id: string;
  text?: string;
  audioUrl?: string;
  audioDuration?: number;
  guestName: string;
  createdAt: any;
  deviceId: string;
  type: "text" | "audio";
}

// Video süresi kontrolü
const getVideoDuration = (file: File): Promise<number> => {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.onloadedmetadata = () => {
      window.URL.revokeObjectURL(video.src);
      resolve(video.duration);
    }
    video.onerror = () => {
      reject("Video süresi okunamadı");
    }
    video.src = URL.createObjectURL(file);
  });
};

// =================================================================================================
// 3. ANA SAYFA MANTIĞI
// =================================================================================================

export default function EventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: eventId } = use(params);

  // --- STATE ---
  const [eventData, setEventData] = useState<any>(null);
  const [isEventLoading, setIsEventLoading] = useState(true);
  const [guestName, setGuestName] = useState<string>("");
  const [deviceId, setDeviceId] = useState<string>(""); 
  const [isBanned, setIsBanned] = useState(false); // <--- YENİ: Ban durumu
  // SİLİNEN STATE'LER: inputValue, kvkkAccepted, showKvkkModal (Artık GuestLogin'de)
  const [guestStatus, setGuestStatus] = useState<string>('pending'); // Varsayılan pending 
  const [isLoaded, setIsLoaded] = useState(false);
  const [activeTab, setActiveTab] = useState<"feed" | "mine" | "guestbook" | "curator">("feed");
  const [feedMedia, setFeedMedia] = useState<MediaItem[]>([]);
  const [myMedia, setMyMedia] = useState<MediaItem[]>([]);
  const [myMessages, setMyMessages] = useState<MessageItem[]>([]);
  const [totalMediaCount, setTotalMediaCount] = useState(0);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const qMyMessages = query(collection(db, "messages"), where("eventId", "==", eventId), where("deviceId", "==", deviceId), orderBy("createdAt", "desc"));
  // Yükleme ve UI State'leri
  const [isUploadPublic, setIsUploadPublic] = useState(true);
  const [selectedMedia, setSelectedMedia] = useState<MediaItem | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0); 
  const [currentFileName, setCurrentFileName] = useState(""); 
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [messageToDelete, setMessageToDelete] = useState<string | null>(null);
  const [mediaToDelete, setMediaToDelete] = useState<MediaItem | null>(null); 
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [processingLikes, setProcessingLikes] = useState<Set<string>>(new Set());

  // Tema Hesaplamaları
  const activeTheme = eventData ? (THEMES.find(t => t.id === eventData.theme) || THEMES[0]) : THEMES[0];
  const [bgColor, primaryColor, textColor] = activeTheme.colors;
  const isDarkMode = ['#1A0B2E', '#050505', '#4A0404', '#660000', '#0D1117'].includes(bgColor);
  const dynamicTextColor = isDarkMode ? '#FFFFFF' : textColor;
  const cardClass = isDarkMode ? 'bg-white/5 border border-white/10 text-white backdrop-blur-md shadow-xl' : 'bg-white/80 border border-white/40 text-gray-900 backdrop-blur-md shadow-sm';
  const inputClass = isDarkMode ? 'bg-black/20 border-white/10 text-white placeholder-white/30 focus:bg-black/40 focus:border-white/30' : 'bg-white/50 border-gray-200 text-gray-900 placeholder-gray-400 focus:bg-white focus:border-indigo-300';

  //Filtre
  const [selectedFilterGuest, setSelectedFilterGuest] = useState<string | null>(null); 

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  
  // --- USE EFFECTS ---
  useEffect(() => {
    const savedName = localStorage.getItem("guestName");
    let savedDeviceId = localStorage.getItem("deviceId");
    if (!savedDeviceId) {
      savedDeviceId = crypto.randomUUID(); 
      localStorage.setItem("deviceId", savedDeviceId);
    }
    setDeviceId(savedDeviceId);
    if (savedName) setGuestName(savedName);
    setIsLoaded(true);

    const fetchEventDetails = async () => {
        try {
            const eventRef = doc(db, "events", eventId);
            const eventSnap = await getDoc(eventRef);
            if (eventSnap.exists()) setEventData(eventSnap.data());
        } catch (error) { console.error(error); } finally { setIsEventLoading(false); }
    };
    fetchEventDetails();
  }, [eventId]);

  useEffect(() => {
    if (!deviceId) return;
    const qFeed = query(collection(db, "media"), where("eventId", "==", eventId), where("isPublic", "==", true), where("isApproved", "==", true), orderBy("createdAt", "desc"));
    const qMine = query(collection(db, "media"), where("eventId", "==", eventId), where("deviceId", "==", deviceId), orderBy("createdAt", "desc"));
// SADECE ONAYLI MESAJLARI ÇEK
  const qMessages = query(
    collection(db, "messages"), 
    where("eventId", "==", eventId), 
    where("isApproved", "==", true), // <--- BU ÇOK ÖNEMLİ
    orderBy("createdAt", "desc")
);    
    const qTotal = query(collection(db, "media"), where("eventId", "==", eventId));

    const unsubFeed = onSnapshot(qFeed, (snap) => setFeedMedia(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as MediaItem))));
    const unsubMine = onSnapshot(qMine, (snap) => setMyMedia(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as MediaItem))));
    const unsubMessages = onSnapshot(qMessages, (snap) => setMessages(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as MessageItem))));
    const unsubMyMessages = onSnapshot(qMyMessages, (snap) => setMyMessages(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as MessageItem))));
    const unsubTotal = onSnapshot(qTotal, (snap) => setTotalMediaCount(snap.size));

    return () => { unsubFeed(); unsubMine(); unsubMessages(); unsubMyMessages(); unsubTotal(); };
  }, [eventId, deviceId]);

  useEffect(() => {
    if (selectedMedia) {
        const updatedItem = feedMedia.find(m => m.id === selectedMedia.id) || myMedia.find(m => m.id === selectedMedia.id);
        if (updatedItem) {
            setSelectedMedia(updatedItem);
        }
    }
  }, [feedMedia, myMedia]);

  // --- YENİ: CANLI BAN KONTROLÜ ---

    
useEffect(() => {
    if (!deviceId) return;
    
    const unsub = onSnapshot(doc(db, "guests", deviceId), (docSnap) => {
        if (docSnap.exists()) {
            const data = docSnap.data();
            setGuestStatus(data.status || 'pending'); // Statüyü kaydet
            
            if (data.status === 'banned') {
                setIsBanned(true);
            } else {
                setIsBanned(false);
            }
        }
    });
    return () => unsub();
  }, [deviceId]);
  // --- ACTIONS ---
  
  // SİLİNDİ: handleLogin fonksiyonu (Artık GuestLogin içinde)

  const handleDeleteRequest = (item: MediaItem) => setMediaToDelete(item);
  const confirmDeleteMessage = (msgId: string) => setMessageToDelete(msgId);

  // --- 2. YARDIMCI FONKSİYONLAR ---
  const mergeLists = (publicList: any[], myList: any[]) => {
      const combined = [...publicList];
      myList.forEach(item => {
          if (!combined.find(i => i.id === item.id)) {
              combined.push(item);
          }
      });
      return combined.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
  };

  // --- 3. USE MEMO HESAPLAMALARI (BURASI YUKARI TAŞINDI!) ---
  // (Eski `const displayList = ...` satırlarını sildik)

// A. Benzersiz Misafir Listesi (ARAMA FİLTRESİ DAHİL)
  const uniqueGuests = useMemo(() => {
    const allMedia = mergeLists(feedMedia, myMedia);
    const guests: Record<string, number> = {};
    
    allMedia.forEach(item => {
      if(item.guestName) {
        guests[item.guestName] = (guests[item.guestName] || 0) + 1;
      }
    });

    let list = Object.entries(guests)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => a.name.localeCompare(b.name));

    // Eğer arama yapılıyorsa listeyi filtrele
    if (searchQuery) {
        list = list.filter(g => g.name.toLowerCase().includes(searchQuery.toLowerCase()));
    }

    return list;
  }, [feedMedia, myMedia, searchQuery]); // searchQuery eklendi

const [isFaceModalOpen, setIsFaceModalOpen] = useState(false);
const [faceMatchedIds, setFaceMatchedIds] = useState<string[] | null>(null);
const [selfiePreviewUrl, setSelfiePreviewUrl] = useState<string | null>(null);


  // B. Görüntülenecek Liste (Filtreli)
const displayList = useMemo(() => {
    let combined = mergeLists(feedMedia, myMedia);
    if (faceMatchedIds !== null) {
        combined = combined.filter(item => faceMatchedIds.includes(item.id));
    } else if (selectedFilterGuest) {
        combined = combined.filter(item => item.guestName === selectedFilterGuest);
    }
    return combined;
}, [feedMedia, myMedia, selectedFilterGuest, faceMatchedIds]);



  // C. Mesaj Listesi
  const combinedMessages = useMemo(() => {
      return mergeLists(messages, myMessages);
  }, [messages, myMessages]);
// --- MEDYA SİLME FONKSİYONU (LOGLU & STORAGE KORUMALI) ---
  const executeDeleteMedia = async () => {
    if (!mediaToDelete) {
        console.warn("⚠️ Silinecek medya state'i boş.");
        return;
    }

    console.log("🚀 Silme işlemi başladı:", mediaToDelete.id);
    console.log("👤 İşlemi yapan DeviceID:", deviceId);
    console.log("📄 Medya Sahibi DeviceID:", mediaToDelete.deviceId);

    // 1. Client Tarafı Güvenlik Kontrolü
    if (mediaToDelete.deviceId !== deviceId) {
        console.error("⛔ YETKİSİZ İŞLEM: Cihaz ID'leri eşleşmiyor.");
        alert("Bu medyayı silme yetkiniz yok (ID Eşleşmedi).");
        return;
    }

    try {
      // 2. Sadece Firestore Dokümanını Sil (Storage dosyası yedek için kalır)
      const docRef = doc(db, "media", mediaToDelete.id);
      
      await deleteDoc(docRef);
      console.log("✅ Firestore dokümanı başarıyla silindi.");

      // 3. UI Güncelleme (Listeden anında düşmesi için)
      // Snapshot listener zaten güncelleyecek ama UI'ı rahatlatmak için:
      if (selectedMedia?.id === mediaToDelete.id) {
          setSelectedMedia(null); // Lightbox'ı kapat
      }
      setMediaToDelete(null); // Modalı kapat

    } catch (error: any) {
      // 4. HATA YAKALAMA
      console.error("❌ SİLME HATASI (FIREBASE):", error);
      
      if (error.code === 'permission-denied') {
          alert("HATA: Firebase izin vermedi. (Kuralları kontrol et)");
      } else {
          alert(`Silinemedi: ${error.message}`);
      }
    }
  };

  const executeDeleteMessage = async () => {
      if (!messageToDelete) return;
      try {
          await deleteDoc(doc(db, "messages", messageToDelete));
          setMessageToDelete(null); 
      } catch (error) { alert("Silinemedi."); }
  };

  const handleLike = async (e: React.MouseEvent, item: MediaItem) => {
    e.stopPropagation(); 
    if (!deviceId) return;
    
    if (processingLikes.has(item.id)) return;
    setProcessingLikes(prev => new Set(prev).add(item.id));

    const mediaRef = doc(db, "media", item.id);
    const isLiked = item.likes?.includes(deviceId);
    
    try {
        if (isLiked) {
            await updateDoc(mediaRef, { likes: arrayRemove(deviceId), likeCount: increment(-1) });
        } else {
            await updateDoc(mediaRef, { likes: arrayUnion(deviceId), likeCount: increment(1) });
        }
    } catch (error) { 
        console.error(error); 
    } finally {
        setProcessingLikes(prev => {
            const next = new Set(prev);
            next.delete(item.id);
            return next;
        });
    }
  };

  const handleSendMessage = async (text: string, audioBlob: Blob | null, duration: number) => {
    try {
        let downloadURL = null;
        if (audioBlob) {
            const extension = audioBlob.type.includes('mp4') ? 'm4a' : 'webm';
            const storageRef = ref(storage, `voice_notes/${eventId}/${Date.now()}.${extension}`);
            const snapshot = await uploadBytes(storageRef, audioBlob);
            downloadURL = await getDownloadURL(snapshot.ref);
        }
   
        const isAutoApproved = guestStatus === 'approved';

        await addDoc(collection(db, "messages"), {
            eventId, guestName, deviceId, 
            text: text.trim(), 
            audioUrl: downloadURL,
            audioDuration: duration, 
            type: downloadURL ? "audio" : "text", 
            createdAt: serverTimestamp(),
            isApproved: isAutoApproved // <--- DİNAMİK ONAY
        });

        // Misafir zaten onaylıysa statüsünü bozma, değilse 'pending' kalsın
        await setDoc(doc(db, "guests", deviceId), {
            hasUploaded: true, 
            lastUploadAt: serverTimestamp(),
            // status: 'pending' SATIRINI SİL VEYA GÜNCELLEME
            // Eğer misafir zaten approved ise status alanına dokunmuyoruz.
            ...(guestStatus !== 'approved' ? { status: 'pending' } : {}) 
        }, { merge: true });
    } catch (error) { 
        setErrorMessage("Mesaj gönderilemedi."); 
        throw error; 
    } 
  };

// app/e/[id]/page.tsx içindeki handleFileUpload fonksiyonu

const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (isEventEnded) {
        setErrorMessage("Etkinlik sonlandırıldığı için yeni medya yüklenemez.");
        if (fileInputRef.current) fileInputRef.current.value = "";
        return;
    }
    if (!e.target.files || e.target.files.length === 0) return;
    
    const files = Array.from(e.target.files);
    
    // Kota kontrolü
    if (eventData?.tier === 'free' && (totalMediaCount + files.length) > 500) {
        setErrorMessage("Ücretsiz plan limiti (500 adet) doldu!");
        if (fileInputRef.current) fileInputRef.current.value = "";
        return;
    }

    const maxVideoSize = eventData?.tier === 'free' ? 100 * 1024 * 1024 : 500 * 1024 * 1024;
    setIsUploading(true);
    let errorLog: string[] = [];

    for (let i = 0; i < files.length; i++) {
        let file = files[i]; 
        let thumbnailUrl: string | null = null;
        // Firestore uyumlu düzleştirilmiş yüz vektörü dizisi
        let faceEmbeddings: Array<{
            vector: number[];
            box: { x: number; y: number; width: number; height: number };
            score: number;
        }> = [];

        try {
            // --- A. VİDEO İŞLEME ---
            if (file.type.startsWith('video/')) {
                if (file.size > maxVideoSize) { 
                    errorLog.push(`${file.name}: Boyut çok büyük.`); continue; 
                }
                
                if (eventData?.tier === 'free') {
                    try {
                        const duration = await getVideoDuration(file);
                        if (duration > 30) { errorLog.push(`${file.name}: Süre çok uzun.`); continue; }
                    } catch (err) {}
                }

                setCurrentFileName(`Kapak resmi hazırlanıyor: ${file.name}...`);
                const thumbFile = await generateVideoThumbnail(file);

                if (thumbFile) {
                    const thumbRef = ref(storage, `uploads/${eventId}/${deviceId}/thumb_${Date.now()}.jpg`);
                    const thumbSnap = await uploadBytes(thumbRef, thumbFile);
                    thumbnailUrl = await getDownloadURL(thumbSnap.ref);
                }
            } 
            // --- B. RESİM İŞLEME ---
            else if (file.type.startsWith('image/')) {
                setCurrentFileName(`Sıkıştırılıyor: ${file.name}...`);
                try { file = await compressImage(file); } catch (err) {}

                // AI Yüz Vektörü Çıkarımı (Firestore uyumlu obje formatında)
                try {
                    setCurrentFileName(`Yüz öznitelikleri analiz ediliyor: ${file.name}...`);
                    const faces = await extractFaceDescriptors(file);
                    faceEmbeddings = faces.map((f) => ({
                        vector: f.descriptor,
                        box: f.box,
                        score: f.score,
                    }));
                } catch (err) {
                    console.warn("Yüz analizi atlandı:", err);
                }
            }

            // --- C. DOSYA YÜKLEME ---
            setCurrentFileName(`Yükleniyor (${i+1}/${files.length}): ${file.name}`);
            setUploadProgress(0); 
            
            const storageRef = ref(storage, `uploads/${eventId}/${deviceId}/${Date.now()}-${file.name}`);
            const uploadTask = uploadBytesResumable(storageRef, file);
            
            await new Promise<void>((resolve, reject) => {
                uploadTask.on('state_changed', 
                    (snapshot) => setUploadProgress(Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100)), 
                    (error) => reject(error), 
                    async () => {
                        const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
                        const isAutoApproved = guestStatus === 'approved';
                        
                        await addDoc(collection(db, "media"), {
                            eventId, guestName, deviceId, 
                            type: file.type.startsWith("video/") ? "video" : "image",
                            url: downloadURL,
                            thumbnailUrl: thumbnailUrl,
                            isPublic: isUploadPublic, 
                            isApproved: isAutoApproved,
                            createdAt: serverTimestamp(), 
                            likeCount: 0, likes: [], 
                            storagePath: uploadTask.snapshot.ref.fullPath,
                            faceEmbeddings // Firestore uyumlu yüz verisi
                        });

                        await setDoc(doc(db, "guests", deviceId), {
                            deviceId, eventId, guestName,
                            hasUploaded: true,
                            lastUploadAt: serverTimestamp(),
                            ...(guestStatus !== 'approved' ? { status: 'pending' } : {}) 
                        }, { merge: true });

                        resolve();
                    }
                );
            });

        } catch (error: any) {
            console.error("Hata:", error);
            errorLog.push(`${file.name} yüklenemedi.`);
        }
    }

    setIsUploading(false); 
    setUploadProgress(0); 
    setCurrentFileName(""); 
    if (errorLog.length > 0) setErrorMessage(errorLog.join("\n"));
    else setActiveTab("feed");
    
    if (fileInputRef.current) fileInputRef.current.value = "";
};



  if (!isLoaded || isEventLoading) return <div className="h-screen flex items-center justify-center bg-gray-50"><Loader2 className="animate-spin text-indigo-600" size={32} /></div>;
  if (isBanned) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center bg-gray-50">
        <div className="w-24 h-24 bg-red-100 text-red-600 rounded-full flex items-center justify-center mb-6 animate-bounce">
            <Ban size={48} />
        </div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Erişim Engellendi</h1>
        <p className="text-gray-500 max-w-xs mx-auto">
            Üzgünüz, bu etkinliğe erişiminiz yönetici tarafından kısıtlanmıştır.
        </p>
        {/* <div className="mt-8 p-4 bg-white rounded-xl border border-gray-200 shadow-sm text-xs text-gray-400">
            ID: {deviceId.slice(0, 8)}...
        </div> */}
      </div>
    );
  }
  const isEventEnded = eventData?.status === 'ended' || (eventData?.expiresAt && new Date() > new Date(eventData.expiresAt.seconds * 1000));

  return (
    <ThemeWrapper themeId={eventData?.theme}>
      <div className={`min-h-screen pb-40 ${activeTheme.fonts.body}`} style={{ color: dynamicTextColor }}>
        
        {/* GİRİŞ EKRANI - REFACTORED: GuestLogin Component Kullanımı */}
        {!guestName ? (
            <GuestLogin 
                eventId={eventId}
                eventName={eventData?.eventName}
                eventType={eventData?.eventType}
                deviceId={deviceId}
                primaryColor={primaryColor}
                isDarkMode={isDarkMode}
                cardClass={cardClass}
                inputClass={inputClass}
                fontHeading={activeTheme.fonts.heading}
                onLogin={(name) => setGuestName(name)} // Sadece ismi al ve state'i güncelle
            />
        ) : (
            <>
            {/* HEADER */}
            <header className={`border-b sticky top-0 z-30 text-center py-4 px-4 shadow-sm backdrop-blur-xl transition-colors duration-300 ${isDarkMode ? 'bg-black/60 border-white/5' : 'bg-white/80 border-gray-200'}`}>
                <div className="flex flex-col items-center justify-center gap-1">
                    <p className="text-[10px] font-extrabold tracking-widest uppercase opacity-60" style={{ color: isDarkMode ? 'white' : primaryColor }}>
                        {eventData?.eventType?.toUpperCase()}
                    </p>
                    {isEventEnded && (
                        <span className="bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 animate-pulse">
                            <Lock size={10} /> SONLANDI
                        </span>
                    )}
                </div>
                <h1 className={`text-2xl font-bold leading-tight ${activeTheme.fonts.heading} mt-1`}>{eventData?.eventName}</h1>
            </header>

            {/* TABLAR */}
            <div className={`border-b sticky top-[68px] z-20 backdrop-blur-xl transition-colors duration-300 ${isDarkMode ? 'bg-black/60 border-white/5' : 'bg-white/90 border-gray-200'}`}>
                <div className="flex justify-center max-w-md mx-auto px-2">
                    {["feed", "guestbook", "curator"].map((tab) => (
                        <button key={tab} onClick={() => setActiveTab(tab as any)} className={`flex-1 py-4 text-sm font-bold text-center border-b-2 transition-all flex items-center justify-center gap-2 relative overflow-hidden`} style={{ borderColor: activeTab === tab ? primaryColor : 'transparent', color: activeTab === tab ? primaryColor : (isDarkMode ? 'rgba(255,255,255,0.4)' : '#9CA3AF'), opacity: activeTab === tab ? 1 : 0.7 }}>
                            {tab === "feed" && <Globe size={18} />} {tab === "guestbook" && <MessageSquare size={18} />} {tab === "mine" && <User size={18} />}
                            <span className="relative z-10">{tab === "feed" ? "Anı Akışı" : tab === "guestbook" ? "Defter" : tab === "curator" ? "InstaÇark" : "Benimkiler"}</span>
                        </button>
                    ))}
                </div>
            </div>

            {/* İÇERİK */}
            <div className="px-3 py-6 max-w-7xl mx-auto min-h-[60vh]">
                
                {/* 1. GALERİ VE BENİMKİLER (GRID) */}
                {activeTab === 'feed' && (
                    <>
                        {/* KOTA BARI */}
                        {eventData?.tier === 'free' && activeTab === 'feed' && (
                            <div className="mb-6 bg-white/50 backdrop-blur-sm border border-gray-200 p-4 rounded-2xl shadow-sm">
                                <div className="flex justify-between items-end mb-2">
                                    <div>
                                        <h4 className="text-xs font-bold uppercase tracking-wider opacity-70">Etkinlik Kotası</h4>
                                        <p className="text-[10px] opacity-60 font-medium">Toplam yükleme hakkı</p>
                                    </div>
                                    <div className="text-right">
                                        <span className={`text-lg font-bold transition-colors duration-500 ${
                                            totalMediaCount > 333 ? 'text-red-600' : 
                                            totalMediaCount > 166 ? 'text-yellow-600' : 
                                            'text-green-600'
                                        }`}>
                                            {totalMediaCount}
                                        </span>
                                        <span className="text-xs font-medium opacity-50"> / 500</span>
                                    </div>
                                </div>
                                <div className="h-3 w-full bg-gray-200 rounded-full overflow-hidden relative">
                                    <motion.div 
                                        initial={{ width: 0 }}
                                        animate={{ width: `${Math.min((totalMediaCount / 500) * 100, 100)}%`, backgroundColor: totalMediaCount > 333 ? "#ef4444" : totalMediaCount > 166 ? "#eab308" : "#22c55e" }}
                                        transition={{ duration: 1, ease: "easeOut" }}
                                        className="h-full rounded-full relative"
                                    >
                                        <div className="absolute top-0 left-0 bottom-0 w-full bg-gradient-to-r from-transparent via-white/30 to-transparent -translate-x-full animate-[shimmer_2s_infinite]"></div>
                                    </motion.div>
                                </div>
                                {totalMediaCount >= 450 && totalMediaCount < 500 && (
                                    <p className="text-[10px] text-orange-600 font-bold mt-2 flex items-center gap-1"><AlertCircle size={10} /> Dikkat! Kota dolmak üzere.</p>
                                )}
                                {totalMediaCount >= 500 && (
                                    <p className="text-[10px] text-red-600 font-bold mt-2 flex items-center gap-1"><X size={10} /> Kota doldu! Yeni yükleme yapılamaz.</p>
                                )}
                            </div>
                        )}
{/* 👇 YENİ: MİSAFİR FİLTRELEME ÇUBUĞU 👇 */}
     {/* 👇 YENİ: AKILLI FİLTRELEME ÇUBUĞU (SEARCH + SCROLL) 👇 */}
                        {(uniqueGuests.length > 0 || searchQuery) && (
                            <div className="mb-6 flex items-center gap-3">
                                
                                {/* Arama Butonu / Alanı */}
                                <div className={`transition-all duration-300 ease-out overflow-hidden ${isSearchOpen ? 'w-full max-w-[200px]' : 'w-10'}`}>
                                    {isSearchOpen ? (
                                        <div className="relative h-10">
                                            <input 
                                                autoFocus
                                                type="text" 
                                                placeholder="İsim ara..." 
                                                value={searchQuery}
                                                onChange={(e) => setSearchQuery(e.target.value)}
                                                className={`w-full h-full pl-9 pr-8 rounded-full text-xs font-bold outline-none border transition-colors ${isDarkMode ? 'bg-white/10 border-white/20 text-white placeholder-white/50' : 'bg-white border-gray-200 text-gray-900'}`}
                                            />
                                            <Search size={14} className="absolute left-3 top-3 opacity-50" />
                                            <button onClick={() => { setIsSearchOpen(false); setSearchQuery(""); }} className="absolute right-2 top-2 p-1 hover:bg-black/10 rounded-full">
                                                <X size={14} className="opacity-50" />
                                            </button>
                                        </div>
                                    ) : (
                                        <button 
                                            onClick={() => setIsSearchOpen(true)}
                                            className={`w-10 h-10 rounded-full flex items-center justify-center border shadow-sm transition-transform hover:scale-105 ${isDarkMode ? 'bg-white/10 border-white/20 text-white' : 'bg-white border-gray-200 text-gray-600'}`}
                                        >
                                            <Search size={18} />
                                        </button>
                                    )}
                                </div>

                                {/* Yatay Kaydırılabilir Liste */}
                                <div className="flex-1 overflow-x-auto pb-2 -my-2 px-1 scrollbar-hide mask-fade-right">
                                    <div className="flex gap-2">
                                        {/* "Tümü" Butonu (Sadece arama yoksa göster) */}
                                        {!searchQuery && (
                                            <button
                                                onClick={() => setSelectedFilterGuest(null)}
                                                className={`
                                                    whitespace-nowrap px-4 py-2.5 rounded-full text-xs font-bold transition-all border shrink-0
                                                    ${!selectedFilterGuest 
                                                        ? `bg-[${primaryColor}] text-white border-transparent shadow-md scale-105` 
                                                        : `bg-white/10 text-current border-current/20 hover:bg-white/20`
                                                    }
                                                `}
                                                style={{ 
                                                    backgroundColor: !selectedFilterGuest ? primaryColor : undefined,
                                                    color: !selectedFilterGuest ? 'white' : undefined
                                                }}
                                            >
                                                Tümü
                                            </button>
                                        )}
 {/* ✨ BENİ BUL (AI FACE SEARCH) BUTONU */}
        <button
            onClick={() => {
                if (faceMatchedIds !== null) {
                    setFaceMatchedIds(null);
                    setSelfiePreviewUrl(null);
                } else {
                    setIsFaceModalOpen(true);
                }
            }}
            className={`whitespace-nowrap px-4 py-2.5 rounded-full text-xs font-bold transition-all border flex items-center gap-1.5 shrink-0 shadow-sm ${
                faceMatchedIds !== null
                    ? "bg-indigo-600 text-white border-transparent scale-105"
                    : isDarkMode
                    ? "bg-indigo-500/20 text-indigo-300 border-indigo-400/30 hover:bg-indigo-500/30"
                    : "bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100"
            }`}
        >
            {selfiePreviewUrl ? (
                <img src={selfiePreviewUrl} alt="Ben" className="w-4 h-4 rounded-full object-cover" />
            ) : (
                <Sparkles size={14} />
            )}
            <span>{faceMatchedIds !== null ? `Beni Bul (${faceMatchedIds.length}) ✕` : "Beni Bul"}</span>
        </button>
                                        {/* Misafir İsimleri */}
                                        {uniqueGuests.map((guest) => (
                                            <button
                                                key={guest.name}
                                                onClick={() => setSelectedFilterGuest(guest.name === selectedFilterGuest ? null : guest.name)}
                                                className={`
                                                    whitespace-nowrap px-4 py-2.5 rounded-full text-xs font-bold transition-all border flex items-center gap-1.5 shrink-0
                                                    ${selectedFilterGuest === guest.name 
                                                        ? `bg-[${primaryColor}] text-white border-transparent shadow-md scale-105` 
                                                        : `bg-white/10 text-current border-current/20 hover:bg-white/20`
                                                    }
                                                `}
                                                style={{ 
                                                    backgroundColor: selectedFilterGuest === guest.name ? primaryColor : undefined,
                                                    color: selectedFilterGuest === guest.name ? 'white' : undefined
                                                }}
                                            >
                                                {guest.name}
                                                <span className="opacity-60 text-[10px] bg-black/10 px-1.5 py-0.5 rounded-full ml-1">
                                                    {guest.count}
                                                </span>
                                            </button>
                                        ))}
                                        
                                        {/* Arama Sonucu Yoksa */}
                                        {searchQuery && uniqueGuests.length === 0 && (
                                            <span className="text-xs opacity-50 py-2 pl-2">Sonuç bulunamadı.</span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}
                        {/* 👆 FİLTRELEME ÇUBUĞU BİTİŞ 👆 */}
                        {/* FOTOĞRAF IZGARASI */}
                        <motion.div className="columns-2 gap-3 space-y-3 pb-24">
                            <AnimatePresence mode="popLayout">
                            {displayList.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-24 text-center opacity-60 break-inside-avoid">
                                <div className="bg-current opacity-10 p-6 rounded-full mb-4"> {activeTab === 'feed' ? <ImageIcon size={48} /> : <Camera size={48} />} </div>
                                <p className="font-bold text-xl">{activeTab === "feed" ? "Henüz fotoğraf yok." : "Henüz bir yüklemen yok."}</p>
                            </div>
                            ) : (
                                displayList.map((item) => (
                                <motion.div 
                                    key={item.id} 
                                    onClick={() => setSelectedMedia(item)} 
                                    className={`break-inside-avoid relative group cursor-pointer rounded-2xl overflow-hidden shadow-sm transition-all duration-300 ${isDarkMode ? 'bg-white/5' : 'bg-gray-100'}`}
                                    initial={{ opacity: 0, scale: 0.9 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    transition={{ duration: 0.3 }}
                                    layout
                                >
                             {item.deviceId === deviceId && !item.isApproved && (
                                <div className="absolute top-2 left-2 z-30">
                                    <div className="bg-yellow-500/90 backdrop-blur-md text-white text-[10px] font-bold px-2 py-1 rounded-lg shadow-sm flex items-center gap-1 animate-pulse">
                                        <Loader2 size={10} className="animate-spin" />
                                        ONAY BEKLİYOR
                                    </div>
                                </div>
                            )}
                              {item.type === 'video' ? (
                                <div className="relative w-full h-auto">
                                    {/* VİDEO YERİNE RESİM (THUMBNAIL) GÖSTERİYORUZ */}
                                    <img 
                                        src={item.thumbnailUrl || item.url} // Thumbnail varsa onu, yoksa videoyu (fallback)
                                        className="w-full h-auto object-cover opacity-90" 
                                        loading="lazy" 
                                    />
                                    {/* Play İkonu (Zaten vardı ama yerini garantiye alalım) */}
                                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
                                        <div className="bg-black/30 backdrop-blur-sm p-3 rounded-full border border-white/30 shadow-lg group-hover:scale-110 transition-transform duration-300">
                                            <Play size={24} className="text-white fill-white" />
                                        </div>
                                    </div>
                                </div>
                                ) : (
                                    <img 
                                        src={getThumbnailUrl(item.url)} 
                                        className="w-full h-auto object-cover" 
                                        loading="lazy" 
                                        onError={(e) => { e.currentTarget.src = item.url; }} 
                                    />
                                )}    
                                {item.type === 'video' && (
                                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
                                            <div className="bg-black/30 backdrop-blur-sm p-3 rounded-full border border-white/30 shadow-lg group-hover:scale-110 transition-transform duration-300">
                                                <Play size={24} className="text-white fill-white" />
                                            </div>
                                    </div>
                                )}
                                    <div className="absolute top-2 right-2 z-20" onClick={(e) => e.stopPropagation()}>
                                        <LikeButton item={item} deviceId={deviceId} handleLike={handleLike} isOverlay={true} isDarkMode={isDarkMode} />
                                    </div>

                                    {!item.isPublic && <div className="absolute bottom-2 left-2 right-2"><span className="bg-black/60 text-white text-[10px] font-bold px-2 py-1 rounded-lg inline-flex items-center gap-1 backdrop-blur-md"><Lock size={10} /> Gizli</span></div>}
                                 {/* 👇 BU KODU HEMEN ALTINA YAPIŞTIR 👇 */}
                                    {item.deviceId === deviceId && !item.isApproved && (
                                        <div className="absolute top-2 left-2 z-30">
                                            <div className="bg-yellow-500/90 backdrop-blur-md text-white text-[10px] font-bold px-2 py-1 rounded-lg shadow-sm flex items-center gap-1 animate-pulse">
                                                <Loader2 size={10} className="animate-spin" />
                                                ONAY BEKLİYOR
                                            </div>
                                        </div>
                                    )}
                                </motion.div>
                                ))
                            )}
                            </AnimatePresence>
                        </motion.div>
                    </> 
                )}

                {/* 2. INSTACURATOR */}
                {activeTab === 'curator' && (
                    <InstaCurator mediaList={feedMedia} primaryColor={primaryColor} isDarkMode={isDarkMode} />
                )}

                {/* 3. DEFTER */}
                {activeTab === 'guestbook' && (
                    <div className="max-w-md mx-auto space-y-4 pb-24">
                        {combinedMessages.length === 0 ? (
                            <div className="text-center py-20 opacity-50">
                                <MessageSquare size={64} className="mx-auto mb-4 opacity-50" />
                                <p className="text-lg font-bold">Defter henüz boş.</p>
                            </div>
                        ) : (
                            combinedMessages.map((msg) => (
                                <motion.div key={msg.id} className={`p-6 rounded-3xl border relative group transition-all hover:shadow-md ${cardClass}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                                    {msg.deviceId === deviceId && !(msg as any).isApproved && (
                                <div className="absolute -top-3 -right-2 z-20">
                                    <div className="bg-yellow-100 text-yellow-700 border border-yellow-200 text-[10px] font-bold px-3 py-1 rounded-full shadow-sm flex items-center gap-1">
                                        <Loader2 size={10} className="animate-spin" />
                                        Onay Bekleniyor
                                    </div>
                                </div>
                            )}
                                    {msg.text && <p className="text-base leading-relaxed mb-4 whitespace-pre-wrap font-medium opacity-90">{msg.text}</p>}
                                    {msg.type === 'audio' && msg.audioUrl && (
                                        <AudioPlayer 
                                            url={msg.audioUrl} 
                                            duration={msg.audioDuration} 
                                            primaryColor={primaryColor} 
                                            isDarkMode={isDarkMode} 
                                        />
                                    )}
                                    {msg.deviceId === deviceId && !msg.isApproved && (
                                    <div className="absolute -top-3 -right-2 z-20">
                                        <div className="bg-yellow-100 text-yellow-700 border border-yellow-200 text-[10px] font-bold px-3 py-1 rounded-full shadow-sm flex items-center gap-1">
                                            <Loader2 size={10} className="animate-spin" />
                                            Onay Bekleniyor
                                        </div>
                                    </div>
                                )}
                                    {/* --- HAYALET ETİKET (MESAJ İÇİN) - EN TEPEYE EKLE --- */}
                                    {msg.deviceId === deviceId && !(msg as any).isApproved && (
                                        <div className="absolute -top-3 -right-2 z-20">
                                            <div className="bg-yellow-100 text-yellow-700 border border-yellow-200 text-[10px] font-bold px-3 py-1 rounded-full shadow-sm flex items-center gap-1">
                                                <Loader2 size={10} className="animate-spin" />
                                                Onay Bekleniyor
                                            </div>
                                        </div>
                                    )}
                                    <div className="flex items-center justify-between mt-4 pt-4 border-t border-current border-opacity-10">
                                        <div className="flex items-center gap-2.5">
                                            <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shadow-md" style={{ backgroundColor: primaryColor }}>{msg.guestName.charAt(0)}</div>
                                            <span className="text-sm font-bold opacity-90">{msg.guestName}</span>
                                        </div>
                                        <span className="text-[10px] opacity-50 font-mono font-medium">{msg.createdAt?.seconds ? new Date(msg.createdAt.seconds * 1000).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : ''}</span>
                                    </div>
                                    {msg.deviceId === deviceId && (
                                        <button onClick={(e) => { e.stopPropagation(); confirmDeleteMessage(msg.id); }} className="absolute top-4 right-4 p-2 bg-red-500/10 rounded-full text-red-500 hover:bg-red-500 hover:text-white transition-all z-50 cursor-pointer">
                                            <Trash2 size={16} />
                                        </button>
                                    )}
                                </motion.div>
                            ))
                        )}
                    </div>
                )}
            </div>

            {/* ALT BAR (UPLOAD) */}
           {activeTab === 'feed' && !isUploading && (
                <div className={`fixed bottom-0 left-0 right-0 border-t p-4 pb-8 z-40 shadow-xl backdrop-blur-xl transition-transform duration-500 ${isDarkMode ? 'bg-black/70 border-white/10' : 'bg-white/80 border-white/50'}`}>
                    <div className="max-w-md mx-auto flex items-center gap-4">
                        <div className="flex flex-col items-center gap-1.5 cursor-pointer group" onClick={() => setIsUploadPublic(!isUploadPublic)}>
                            <div className="w-14 h-8 rounded-full p-1 transition-colors relative shadow-inner" style={{ backgroundColor: isUploadPublic ? primaryColor : (isDarkMode ? '#333' : '#E5E7EB') }}>
                                <div className={`bg-white w-6 h-6 rounded-full shadow-lg transform transition-transform duration-300 ${isUploadPublic ? "translate-x-6" : "translate-x-0"}`} />
                            </div>
                            <span className="text-[10px] font-bold opacity-60 w-20 text-center leading-tight">{isUploadPublic ? "Herkes" : "Sadece Ben"}</span>
                        </div>
                        <button onClick={() => fileInputRef.current?.click()} className="flex-1 flex items-center justify-center gap-2.5 py-4 rounded-2xl text-white font-bold text-lg shadow-xl hover:shadow-2xl transition-all active:scale-95" style={{ backgroundColor: primaryColor }}>
                            <Camera size={26} /><span>Anı Paylaş</span>
                        </button>
                        <input type="file" multiple ref={fileInputRef} onChange={handleFileUpload} accept="image/*,video/*" className="hidden" />
                    </div>
                </div>
            )}

            {/* ALT BAR (MESSAGE & AUDIO) */}
            {activeTab === 'guestbook' && (
                <GuestbookInput
                    primaryColor={primaryColor}
                    isDarkMode={isDarkMode}
                    isEventEnded={!!isEventEnded}
                    tier={eventData?.tier}
                    currentAudioCount={messages.filter(m => m.type === 'audio').length} 
                    onSendMessage={handleSendMessage}
                    onError={(msg) => setErrorMessage(msg)}
                    inputClass={inputClass}
                />
            )}
            </>
        )}

        {/* MODALLAR (KVKK artık GuestLogin içinde) */}
        {/* showKvkkModal KODLARI SİLİNDİ */}

        {isUploading && (
            <div className="fixed inset-0 z-[60] bg-black/90 backdrop-blur-xl flex flex-col items-center justify-center p-6 text-white">
                <Loader2 className="animate-spin mx-auto mb-6" size={64} style={{ color: primaryColor }} />
                <h3 className="text-2xl font-bold mb-2">Yükleniyor...</h3>
                <p className="text-sm text-white/50 mb-8">{currentFileName}</p>
                <div className="w-full max-w-xs bg-white/5 rounded-full h-2 overflow-hidden"><div className="h-full transition-all duration-300" style={{ width: `${uploadProgress}%`, backgroundColor: primaryColor }}/></div>
            </div>
        )}

        {errorMessage && (
            <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
                <div className={`rounded-3xl p-8 max-w-sm w-full text-center shadow-2xl border ${isDarkMode ? 'bg-gray-900 border-white/10 text-white' : 'bg-white border-white text-gray-900'}`}>
                    <AlertCircle size={48} className="mx-auto mb-4 text-red-500" />
                    <h3 className="text-xl font-bold mb-2">Dikkat</h3>
                    <p className="text-sm opacity-80 mb-6">{errorMessage}</p>
                    <button onClick={() => setErrorMessage(null)} className="w-full py-3 font-bold rounded-2xl bg-gray-100 text-gray-900 hover:bg-gray-200">Tamam</button>
                </div>
            </div>
        )}

        {messageToDelete && (
            <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
                <div className={`rounded-3xl p-8 max-w-sm w-full text-center shadow-2xl border ${isDarkMode ? 'bg-gray-900 border-white/10 text-white' : 'bg-white border-white text-gray-900'}`}>
                    <h3 className="text-xl font-bold mb-2">Emin misin?</h3>
                    <div className="flex gap-3 mt-6"><button onClick={() => setMessageToDelete(null)} className="flex-1 py-3 font-bold rounded-2xl bg-gray-500/10">Vazgeç</button><button onClick={executeDeleteMessage} className="flex-1 py-3 bg-red-600 text-white font-bold rounded-2xl">Sil</button></div>
                </div>
            </div>
        )}

        {/* LIGHTBOX */}
        <AnimatePresence>
        {selectedMedia && (
            <motion.div className="fixed inset-0 z-[60] bg-black/95 backdrop-blur-2xl flex items-center justify-center p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSelectedMedia(null)}>
                <button className="absolute top-6 right-6 text-white/70 hover:text-white p-3 z-50 rounded-full bg-white/5"><X size={28} /></button>
                {selectedMedia.deviceId === deviceId && (
                    <button onClick={(e) => { e.stopPropagation(); handleDeleteRequest(selectedMedia); }} className="absolute top-6 left-6 text-red-100 hover:text-white bg-red-600/20 hover:bg-red-600/40 p-3 rounded-full z-50 cursor-pointer"><Trash2 size={24} /></button>
                )}
                <div className="relative max-w-5xl max-h-[80vh] w-full flex items-center justify-center shadow-2xl" onClick={(e) => e.stopPropagation()}>
                    {selectedMedia.type === 'video' ? <video src={selectedMedia.url} className="max-w-full max-h-[80vh] rounded-2xl" controls autoPlay /> : <img src={selectedMedia.url} className="max-w-full max-h-[80vh] object-contain rounded-2xl" />}
                </div>
                <div className="absolute bottom-10 left-0 right-0 text-center pointer-events-none flex flex-col items-center gap-6">
                    <div className="pointer-events-auto" onClick={(e) => e.stopPropagation()}><LikeButton item={selectedMedia} deviceId={deviceId} handleLike={handleLike} isOverlay={true} isDarkMode={isDarkMode} /></div>
                    <div className="bg-white/10 backdrop-blur-md px-8 py-4 rounded-3xl border border-white/10 shadow-xl"><p className="text-white font-bold text-xl">{selectedMedia.guestName}</p></div>
                </div>
            </motion.div>
        )}
        </AnimatePresence>
    {mediaToDelete && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setMediaToDelete(null)}></div>
            <div className="relative bg-white w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
                <div className="p-6 text-center">
                    <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Trash2 size={32} />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2">Anıyı Sil?</h3>
                    <p className="text-sm text-gray-500 mb-6">
                        Bu anı kalıcı olarak silinecektir.
                        {/* <br/><span className="text-xs text-gray-400">(Yönetici yedeği saklı kalır)</span> */}
                    </p>
                    <div className="flex gap-3">
                        <button 
                            onClick={() => setMediaToDelete(null)} 
                            className="flex-1 py-3 font-bold rounded-xl bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors"
                        >
                            Vazgeç
                        </button>
                        <button 
                            onClick={executeDeleteMedia} 
                            className="flex-1 py-3 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition-colors shadow-lg shadow-red-200"
                        >
                            Evet, Sil
                        </button>
                    </div>
                </div>
            </div>
        </div>
      )}
      <FaceSearchModal
    isOpen={isFaceModalOpen}
    onClose={() => setIsFaceModalOpen(false)}
    mediaList={mergeLists(feedMedia, myMedia)}
    onMatchFound={(matchedIds, preview) => {
        setSelectedFilterGuest(null);
        setFaceMatchedIds(matchedIds);
        setSelfiePreviewUrl(preview);
    }}
    primaryColor={primaryColor}
    isDarkMode={isDarkMode}
/>

      </div>
    </ThemeWrapper>
  );
}
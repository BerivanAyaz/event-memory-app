"use client";

import { useState, useEffect, useRef, use } from "react";
// Path'i senin proje yapına göre güncelledim (@ alias'ı genelde daha güvenlidir)
import { db, storage } from "@/lib/firebase"; 
import { 
  collection, 
  addDoc, 
  deleteDoc, 
  doc,
  getDoc, // <--- YENİ: Etkinlik bilgisini çekmek için
  serverTimestamp, 
  query, 
  where,
  orderBy, 
  onSnapshot 
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { Loader2, Camera, Image as ImageIcon, Video, Lock, Globe, Trash2, User } from "lucide-react"; // İkonları Lucide'e çevirdim, daha modern.

// --- TİP TANIMLAMALARI ---
interface MediaItem {
  id: string;
  url: string;
  guestName: string;
  type: "image" | "video";
  createdAt: any;
  deviceId: string;
  isPublic: boolean;
}

export default function EventPage({ params }: { params: Promise<{ id: string }> }) {
  // Next.js 15 için params unwrapping
  const { id: eventId } = use(params);

  // --- STATE YÖNETİMİ ---
  
  // 1. Etkinlik Bilgisi (YENİ)
  const [eventData, setEventData] = useState<any>(null);
  const [isEventLoading, setIsEventLoading] = useState(true);

  // 2. Kullanıcı Bilgileri
  const [guestName, setGuestName] = useState<string>("");
  const [deviceId, setDeviceId] = useState<string>(""); 
  
  // 3. Form & KVKK
  const [inputValue, setInputValue] = useState<string>("");
  const [kvkkAccepted, setKvkkAccepted] = useState(false);
  const [showKvkkModal, setShowKvkkModal] = useState(false);

  // 4. Uygulama Durumu
  const [isLoaded, setIsLoaded] = useState(false); // LocalStorage okundu mu?
  const [isUploading, setIsUploading] = useState(false);
  const [activeTab, setActiveTab] = useState<"feed" | "mine">("feed");
  
  // 5. Medya Listeleri
  const [feedMedia, setFeedMedia] = useState<MediaItem[]>([]);
  const [myMedia, setMyMedia] = useState<MediaItem[]>([]);

  // 6. Upload Seçenekleri
  const [isUploadPublic, setIsUploadPublic] = useState(true);
  
  // 7. Lightbox
  const [selectedMedia, setSelectedMedia] = useState<MediaItem | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // --- 1. BAŞLANGIÇ (LocalStorage & Etkinlik Çekme) ---
  useEffect(() => {
    // A. Cihaz ve İsim Kontrolü
    const savedName = localStorage.getItem("guestName");
    let savedDeviceId = localStorage.getItem("deviceId");

    if (!savedDeviceId) {
      savedDeviceId = crypto.randomUUID(); 
      localStorage.setItem("deviceId", savedDeviceId);
    }
    setDeviceId(savedDeviceId);
    if (savedName) setGuestName(savedName);
    setIsLoaded(true);

    // B. Etkinlik Detaylarını Getir (YENİ KISIM)
    const fetchEventDetails = async () => {
        try {
            const eventRef = doc(db, "events", eventId);
            const eventSnap = await getDoc(eventRef);
            if (eventSnap.exists()) {
                setEventData(eventSnap.data());
            } else {
                console.error("Etkinlik bulunamadı");
                // Burada 404 sayfasına yönlendirme yapılabilir
            }
        } catch (error) {
            console.error("Etkinlik çekilemedi:", error);
        } finally {
            setIsEventLoading(false);
        }
    };
    fetchEventDetails();

  }, [eventId]);

  // --- 2. VERİTABANI DİNLEYİCİLERİ ---
  useEffect(() => {
    if (!deviceId) return;

    // A. Genel Akış (Sadece 'isPublic' olanlar ve BU etkinliğe ait olanlar)
    const qFeed = query(
      collection(db, "media"), 
      where("eventId", "==", eventId),
      where("isPublic", "==", true),
      orderBy("createdAt", "desc")
    );

    // B. Benimkiler (Benim cihazımdan çıkanlar - Gizli/Açık hepsi)
    const qMine = query(
      collection(db, "media"), 
      where("eventId", "==", eventId),
      where("deviceId", "==", deviceId),
      orderBy("createdAt", "desc")
    );

    const unsubFeed = onSnapshot(qFeed, (snapshot) => {
      setFeedMedia(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as MediaItem)));
    });

    const unsubMine = onSnapshot(qMine, (snapshot) => {
      setMyMedia(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as MediaItem)));
    });

    return () => {
      unsubFeed();
      unsubMine();
    };
  }, [eventId, deviceId]);

  // --- İŞLEVLER ---

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || !kvkkAccepted) return;
    localStorage.setItem("guestName", inputValue);
    setGuestName(inputValue);
  };

  const handleDelete = async (item: MediaItem) => {
    if (!confirm("Bu anıyı silmek istediğine emin misin?")) return;
    try {
      await deleteDoc(doc(db, "media", item.id));
      if (selectedMedia?.id === item.id) setSelectedMedia(null);
    } catch (error) {
      console.error("Silme hatası:", error);
      alert("Silinirken bir hata oluştu.");
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const files = Array.from(e.target.files);
    
    setIsUploading(true);
    const currentPrivacy = isUploadPublic; 

    try {
      for (const file of files) {
        const isVideo = file.type.startsWith("video/");
        const isImage = file.type.startsWith("image/");
        
        if (!isImage && !isVideo) {
          alert(`${file.name} desteklenmiyor.`);
          continue; 
        }
        
        if (file.size > 100 * 1024 * 1024) {
          alert(`${file.name} çok büyük (Max 100MB).`);
          continue;
        }

        // Storage Yolu: uploads / EtkinlikID / CihazID / Dosya
        const storageRef = ref(storage, `uploads/${eventId}/${deviceId}/${Date.now()}-${file.name}`);
        const snapshot = await uploadBytes(storageRef, file);
        const downloadURL = await getDownloadURL(snapshot.ref);

        await addDoc(collection(db, "media"), {
          eventId: eventId,
          guestName: guestName,
          deviceId: deviceId,
          type: isVideo ? "video" : "image",
          url: downloadURL,
          isPublic: currentPrivacy,
          createdAt: serverTimestamp(),
        });
      }
      setActiveTab("feed"); // Yükleyince akışa dön
    } catch (error) {
      console.error(error);
      alert("Yükleme sırasında bir hata oluştu.");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  if (!isLoaded || isEventLoading) return (
    <div className="h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="animate-spin text-indigo-600" size={32} />
    </div>
  );

  // --- EKRAN 1: GİRİŞ & KVKK (İsim yoksa) ---
  if (!guestName) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 px-6">
        <div className="w-full max-w-sm bg-white p-8 rounded-3xl shadow-xl border border-gray-100">
            {/* Logo veya İkon Alanı */}
            <div className="w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <Camera className="text-indigo-600" size={32} />
            </div>

            <div className="text-center mb-8">
                {/* Dinamik Etkinlik Adı */}
                <h2 className="text-sm font-bold text-indigo-600 tracking-wider uppercase mb-1">
                    {eventData?.eventType === 'wedding' ? 'DÜĞÜN HATIRASI' : eventData?.eventType?.toUpperCase()}
                </h2>
                <h1 className="text-2xl font-bold text-gray-900">
                    {eventData?.eventName || "Etkinlik"}
                </h1>
                <p className="text-sm text-gray-500 mt-2">Hoş geldin! Fotoğraf paylaşmak için ismini gir.</p>
            </div>
          
          <form onSubmit={handleLogin} className="space-y-6">
            <div className="relative">
                <User className="absolute left-4 top-4 text-gray-400" size={20} />
                <input
                type="text"
                placeholder="Adınız Soyadınız"
                className="w-full pl-12 pr-4 py-4 rounded-xl bg-gray-50 border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                />
            </div>

            {/* KVKK Checkbox */}
            <div className="flex items-start gap-3">
              <div className="flex h-6 items-center">
                <input
                  id="kvkk"
                  type="checkbox"
                  checked={kvkkAccepted}
                  onChange={(e) => setKvkkAccepted(e.target.checked)}
                  className="h-5 w-5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-600"
                />
              </div>
              <div className="text-xs leading-5 text-gray-500">
                <label htmlFor="kvkk">
                  <button type="button" onClick={() => setShowKvkkModal(true)} className="text-indigo-600 font-bold hover:underline">
                    KVKK ve Gizlilik Metni
                  </button>'ni okudum, kişisel verilerimin işlenmesini kabul ediyorum.
                </label>
              </div>
            </div>

            <button 
              type="submit" 
              disabled={!inputValue.trim() || !kvkkAccepted} 
              className="w-full py-4 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 disabled:opacity-50 transition-all shadow-lg shadow-indigo-200"
            >
              Giriş Yap
            </button>
          </form>

          {/* KVKK Modal */}
          {showKvkkModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
              <div className="bg-white rounded-2xl p-6 max-w-md w-full max-h-[80vh] overflow-y-auto">
                <h3 className="text-lg font-bold mb-4">Aydınlatma Metni</h3>
                <p className="text-sm text-gray-600 mb-6 leading-relaxed">
                  Bu uygulama, {eventData?.eventName} etkinliği süresince katılımcıların anı paylaşımı yapabilmesi amacıyla geliştirilmiştir. Yüklediğiniz fotoğraflar ve videolar, etkinlik sahibinin belirlediği süre boyunca saklanacak ve dilerseniz diğer katılımcılarla paylaşılacaktır.
                  <br/><br/>
                  Yüklediğiniz içeriklerden kişisel olarak sorumlu olduğunuzu ve 3. şahısların haklarını ihlal etmediğinizi beyan edersiniz.
                </p>
                <button onClick={() => setShowKvkkModal(false)} className="w-full py-3 bg-gray-100 text-gray-800 font-bold rounded-xl hover:bg-gray-200">
                  Okudum, Anladım
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    );
  }

  // --- EKRAN 2: ANA UYGULAMA (Giriş Yapıldıysa) ---
  const displayList = activeTab === "feed" ? feedMedia : myMedia;

  return (
    <main className="min-h-screen bg-gray-50 pb-40">
      
      {/* 1. HEADER (YENİ EKLENDİ) */}
      <header className="bg-white/90 backdrop-blur-md border-b border-gray-200 sticky top-0 z-30 text-center py-3 px-4 shadow-sm">
        <p className="text-[10px] text-indigo-600 font-extrabold tracking-widest uppercase">
            {eventData?.eventType === 'wedding' ? 'DÜĞÜN HATIRASI' : eventData?.eventType?.toUpperCase()}
        </p>
        <h1 className="text-lg font-bold text-gray-900 leading-tight">
            {eventData?.eventName}
        </h1>
      </header>

      {/* 2. TABLAR */}
      <div className="bg-white border-b border-gray-200 sticky top-[53px] z-20">
        <div className="flex">
          <button 
            onClick={() => setActiveTab("feed")}
            className={`flex-1 py-3 text-sm font-bold text-center border-b-2 transition-colors flex items-center justify-center gap-2 ${
              activeTab === "feed" ? "border-indigo-600 text-indigo-600" : "border-transparent text-gray-400"
            }`}
          >
            <Globe size={16} /> Anı Akışı
          </button>
          <button 
            onClick={() => setActiveTab("mine")}
            className={`flex-1 py-3 text-sm font-bold text-center border-b-2 transition-colors flex items-center justify-center gap-2 ${
              activeTab === "mine" ? "border-indigo-600 text-indigo-600" : "border-transparent text-gray-400"
            }`}
          >
            <User size={16} /> Benimkiler
          </button>
        </div>
      </div>

      {/* 3. GALERİ */}
      <div className="px-2 py-4">
        {displayList.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center opacity-60">
            {activeTab === 'feed' ? <ImageIcon size={48} className="text-gray-300 mb-2"/> : <Camera size={48} className="text-gray-300 mb-2"/>}
            <p className="text-gray-500 font-medium">
              {activeTab === "feed" ? "Henüz fotoğraf yok. İlk sen yükle!" : "Henüz bir yüklemen yok."}
            </p>
          </div>
        ) : (
          <div className="columns-2 gap-2 space-y-2">
            {displayList.map((item) => (
              <div 
                key={item.id} 
                onClick={() => setSelectedMedia(item)} 
                className="break-inside-avoid relative group cursor-pointer rounded-lg overflow-hidden bg-gray-200 shadow-sm"
              >
                {item.type === 'video' ? (
                   <div className="relative">
                     <video src={item.url} className="w-full h-auto object-cover pointer-events-none" />
                     <div className="absolute top-2 right-2 bg-black/30 p-1 rounded-full backdrop-blur-sm">
                        <Video size={12} className="text-white" />
                     </div>
                   </div>
                ) : (
                  <img src={item.url} alt="Memory" className="w-full h-auto object-cover" loading="lazy" />
                )}
                
                {/* Gizlilik İkonu */}
                <div className="absolute bottom-2 left-2 right-2 flex justify-between items-end">
                  {!item.isPublic && (
                    <span className="bg-black/60 text-white text-[10px] px-2 py-0.5 rounded flex items-center gap-1 backdrop-blur-md">
                      <Lock size={10} /> Gizli
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    {/* 4. ALT YÜKLEME PANELİ */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 p-4 pb-8 z-40 shadow-[0_-5px_30px_rgba(0,0,0,0.05)]">
        <div className="max-w-md mx-auto flex items-center gap-3">
          
          {/* Gizlilik Anahtarı */}
          <div 
            className={`flex flex-col items-center gap-1 transition-opacity ${isUploading ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`} 
            onClick={() => !isUploading && setIsUploadPublic(!isUploadPublic)}
          >
            <div className={`w-10 h-6 rounded-full p-1 transition-colors ${isUploadPublic ? "bg-indigo-600" : "bg-gray-300"}`}>
              <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${isUploadPublic ? "translate-x-4" : "translate-x-0"}`} />
            </div>
            <span className="text-[10px] font-bold text-gray-500 w-14 text-center leading-tight">
              {isUploadPublic ? "Herkes" : "Sadece Ben"}
            </span>
          </div>

          {/* Yükleme Butonu */}
          <button 
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className={`flex-1 flex items-center justify-center gap-2 py-4 rounded-2xl text-white font-bold shadow-lg shadow-indigo-200 transition-all active:scale-95 ${
              isUploading ? "bg-indigo-400 cursor-wait" : "bg-indigo-600"
            }`}
          >
            {isUploading ? (
                <>
                    <Loader2 className="animate-spin" size={20} />
                    <span>Yükleniyor...</span>
                </>
            ) : (
                <>
                    <Camera size={22} />
                    <span>Anı Paylaş</span>
                </>
            )}
          </button>
          
          <input 
            type="file" 
            multiple 
            ref={fileInputRef} 
            onChange={handleFileUpload} 
            accept="image/*,video/*" 
            className="hidden" 
          />
        </div>
      </div>

      {/* 5. LIGHTBOX (Modal) */}
      {selectedMedia && (
        <div className="fixed inset-0 z-[60] bg-black/95 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200" onClick={() => setSelectedMedia(null)}>
          <button className="absolute top-4 right-4 text-white/70 hover:text-white p-2 z-50">
            <span className="text-3xl">&times;</span>
          </button>

          {/* SİLME BUTONU (Sadece sahibi görür) */}
          {selectedMedia.deviceId === deviceId && (
            <button 
              onClick={(e) => {
                e.stopPropagation();
                handleDelete(selectedMedia);
              }}
              className="absolute top-4 left-4 text-red-100 hover:text-white bg-red-600/20 hover:bg-red-600/40 p-3 rounded-full backdrop-blur-md transition-all z-50"
            >
              <Trash2 size={20} />
            </button>
          )}

          {selectedMedia.type === 'video' ? (
            <video src={selectedMedia.url} className="max-w-full max-h-[80vh] rounded-lg shadow-2xl" controls autoPlay playsInline onClick={(e) => e.stopPropagation()} />
          ) : (
            <img src={selectedMedia.url} className="max-w-full max-h-[80vh] object-contain rounded-lg shadow-2xl" onClick={(e) => e.stopPropagation()} />
          )}

          <div className="absolute bottom-8 left-0 right-0 text-center pointer-events-none">
            <p className="text-white/90 font-bold text-lg">{selectedMedia.guestName}</p>
            <p className="text-white/50 text-xs mt-1">
                {new Date(selectedMedia.createdAt?.seconds * 1000).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
            </p>
            {!selectedMedia.isPublic && (
                <div className="flex items-center justify-center gap-1 text-red-300 text-xs mt-2 bg-red-900/30 w-fit mx-auto px-2 py-1 rounded">
                    <Lock size={12} /> Sadece sen görüyorsun
                </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
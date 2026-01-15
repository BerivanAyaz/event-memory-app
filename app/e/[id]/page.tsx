"use client";

import { useState, useEffect, useRef, use } from "react";
import { db, storage } from "@/lib/firebase"; 
import { 
  collection, addDoc, deleteDoc, doc, getDoc, updateDoc, setDoc,
  arrayUnion, arrayRemove, increment, serverTimestamp, 
  query, where, orderBy, onSnapshot 
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL, uploadBytesResumable } from "firebase/storage";
import { 
  Loader2, Camera, Image as ImageIcon, Video, Lock, Globe, 
  Trash2, User, Heart, X, AlertCircle, MessageSquare, 
  Send, Mic, Square, Play, Pause, Sparkles, CalendarX
} from "lucide-react";

import { THEMES } from "@/lib/themes";
import { motion, AnimatePresence } from "framer-motion";
import InstaCurator from "@/components/InstaCurator"; 
import { compressImage } from "@/lib/compression";
import { getThumbnailUrl } from "@/lib/utils"; 

// =================================================================================================
// 1. TİP TANIMLAMALARI VE YARDIMCI FONKSİYONLAR
// =================================================================================================

interface MediaItem {
  id: string;
  url: string;
  guestName: string;
  type: "image" | "video";
  createdAt: any;
  deviceId: string;
  isPublic: boolean;
  likeCount?: number; 
  likes?: string[];   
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

const formatTime = (seconds: number) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

// YENİ: Video süresini kontrol eden fonksiyon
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
// 2. GÖRSEL BİLEŞENLER (VISUAL LAYER)
// =================================================================================================

// 1. CRIMSON GALA
const CrimsonBackground = () => (
  <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[600px] bg-red-600/30 blur-[150px] rounded-full mix-blend-screen" />
    {[...Array(25)].map((_, i) => (
      <motion.div
        key={i}
        className="absolute bg-yellow-400 shadow-[0_0_6px_rgba(255,215,0,0.6)]"
        initial={{ y: -20, x: Math.random() * 100 + "%", opacity: 0, rotate: 0 }}
        animate={{ y: "110vh", x: `calc(${Math.random() * 100}% + ${Math.random() * 100 - 50}px)`, opacity: [0, 1, 1, 0], rotate: 360 }}
        transition={{ duration: Math.random() * 5 + 5, repeat: Infinity, ease: "linear", delay: Math.random() * 5 }}
        style={{ width: Math.random() * 6 + 4, height: Math.random() * 8 + 4, borderRadius: Math.random() > 0.5 ? '50%' : '2px' }}
      />
    ))}
  </div>
);

// 2. ROYAL LUXURY
const RoyalBackground = () => (
  <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
    <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-amber-500/10 via-transparent to-transparent" />
    {[...Array(30)].map((_, i) => (
      <motion.div
        key={i}
        className="absolute bg-yellow-200 rounded-full blur-[0.5px]"
        initial={{ opacity: 0, scale: 0 }}
        animate={{ opacity: [0, 1, 0], scale: [0, 1.5, 0], rotate: [0, 45, 0] }}
        transition={{ duration: Math.random() * 2 + 1, repeat: Infinity, repeatDelay: Math.random() * 3, ease: "easeInOut" }}
        style={{ top: Math.random() * 100 + "%", left: Math.random() * 100 + "%", width: Math.random() * 4 + 2 + "px", height: Math.random() * 4 + 2 + "px", boxShadow: "0 0 6px 2px rgba(255, 215, 0, 0.4)" }}
      />
    ))}
  </div>
);

// 3. BOHO SAGE
const BohoBackground = () => (
  <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
    <motion.div className="absolute top-[-10%] left-[-10%] w-[60vw] h-[60vw] bg-[#7C9A92]/20 blur-[80px] rounded-full mix-blend-multiply" animate={{ scale: [1, 1.2, 1], x: [0, 30, 0], y: [0, -30, 0], rotate: [0, 10, 0] }} transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }} />
    <motion.div className="absolute bottom-[-10%] right-[-10%] w-[50vw] h-[50vw] bg-[#E8E4D9]/40 blur-[80px] rounded-full mix-blend-multiply" animate={{ scale: [1, 1.3, 1], x: [0, -40, 0], y: [0, 40, 0], rotate: [0, -15, 0] }} transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }} />
  </div>
);

// 4. SUMMIT BLUE
const SummitBackground = () => (
  <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
    <div className="absolute inset-0 bg-[linear-gradient(to_right,#cbd5e1_1px,transparent_1px),linear-gradient(to_bottom,#cbd5e1_1px,transparent_1px)] bg-[size:40px_40px] opacity-10" />
    {[...Array(15)].map((_, i) => (
      <motion.div
        key={i}
        className="absolute border border-blue-400/30 bg-blue-500/5 backdrop-blur-[1px]"
        initial={{ y: "110vh", opacity: 0 }}
        animate={{ y: "-10vh", opacity: [0, 0.6, 0] }}
        transition={{ duration: Math.random() * 10 + 10, repeat: Infinity, ease: "linear", delay: Math.random() * 10 }}
        style={{ left: Math.random() * 100 + "%", width: Math.random() * 40 + 20 + "px", height: Math.random() * 40 + 20 + "px", borderRadius: "4px" }}
      />
    ))}
  </div>
);

// 5. BLUSH & BLOOM
const BlushBackground = () => (
  <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
    <div className="absolute inset-0 bg-gradient-to-b from-transparent via-rose-100/30 to-rose-200/20" />
    {[...Array(15)].map((_, i) => (
      <motion.div
        key={i}
        className="absolute rounded-tl-2xl rounded-br-2xl shadow-sm"
        initial={{ y: -20, x: Math.random() * 100 + "%", opacity: 0, rotate: 0 }}
        animate={{ y: "110vh", x: ["0px", "50px", "-50px", "0px"], opacity: [0, 0.8, 0], rotate: 360 }}
        transition={{ duration: Math.random() * 8 + 8, repeat: Infinity, ease: "linear", delay: Math.random() * 5, x: { duration: 4, repeat: Infinity, repeatType: "reverse", ease: "easeInOut" } }}
        style={{ backgroundColor: i % 2 === 0 ? '#FECDD3' : '#FFF0F5', width: Math.random() * 15 + 10 + "px", height: Math.random() * 15 + 10 + "px" }}
      />
    ))}
  </div>
);

// 6. NEON NIGHTS
const NeonBackground = () => (
  <div className="fixed inset-0 overflow-hidden bg-black pointer-events-none z-0">
    <div className="absolute inset-0 opacity-20 perspective-500">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#333_1px,transparent_1px),linear-gradient(to_bottom,#333_1px,transparent_1px)] bg-[size:3rem_3rem] animate-[gridMove_2s_linear_infinite]"></div>
    </div>
    <div className="fixed top-[-100px] left-1/2 -translate-x-1/2 w-[80%] h-[400px] bg-fuchsia-600/30 blur-[100px] rounded-full mix-blend-screen animate-pulse duration-[4000ms]"></div>
  </div>
);

// 7. TECH TERMINAL (CANVAS)
const TechBackground = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const ctx = canvas.getContext('2d'); if (!ctx) return;
    let width = window.innerWidth; let height = window.innerHeight;
    canvas.width = width; canvas.height = height;
    const columns = Math.floor(width / 20);
    const drops: number[] = []; for (let i = 0; i < columns; i++) drops[i] = 1;
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%^&*";
    const draw = () => {
      ctx.fillStyle = 'rgba(13, 17, 23, 0.05)'; ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = '#0F0'; ctx.font = '15px monospace';
      for (let i = 0; i < drops.length; i++) {
        const text = chars.charAt(Math.floor(Math.random() * chars.length));
        ctx.fillText(text, i * 20, drops[i] * 20);
        if (drops[i] * 20 > height && Math.random() > 0.975) drops[i] = 0;
        drops[i]++;
      }
    };
    const interval = setInterval(draw, 50);
    const handleResize = () => { width = window.innerWidth; height = window.innerHeight; canvas.width = width; canvas.height = height; };
    window.addEventListener('resize', handleResize);
    return () => { clearInterval(interval); window.removeEventListener('resize', handleResize); };
  }, []);
  return (
    <div className="fixed inset-0 overflow-hidden bg-[#0D1117] pointer-events-none z-0">
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full opacity-30" />
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#0D1117]/60 to-[#0D1117]"></div>
    </div>
  );
};

const ThemeLayout = ({ themeId, children }: { themeId: string, children: React.ReactNode }) => {
    const activeTheme = THEMES.find(t => t.id === themeId) || THEMES[0];
    const [bgColor] = activeTheme.colors;

    return (
        <div className="relative min-h-screen w-full overflow-x-hidden transition-colors duration-700 ease-in-out" style={{ backgroundColor: bgColor }}>
            {themeId === 'crimson-gala' && <CrimsonBackground />}
            {themeId === 'royal-luxury' && <RoyalBackground />}
            {themeId === 'boho-sage' && <BohoBackground />}
            {themeId === 'summit-blue' && <SummitBackground />}
            {themeId === 'blush-bloom' && <BlushBackground />}
            {themeId === 'neon-nights' && <NeonBackground />}
            {themeId === 'tech-terminal' && <TechBackground />}
            <div className="relative z-10">{children}</div>
        </div>
    );
}

// --- UI BİLEŞENLERİ ---
const AudioPlayer = ({ url, duration, primaryColor, isDarkMode }: { url: string, duration?: number, primaryColor: string, isDarkMode: boolean }) => {
    const [playing, setPlaying] = useState(false);
    const audioRef = useRef<HTMLAudioElement>(null);
    const togglePlay = () => {
        if (!audioRef.current) return;
        if (playing) { audioRef.current.pause(); } else { audioRef.current.play(); }
        setPlaying(!playing);
    };
    return (
        <div className={`flex items-center gap-3 rounded-xl p-3 pr-4 border w-fit mt-2 transition-all ${isDarkMode ? 'bg-white/10 border-white/10 hover:bg-white/15' : 'bg-gray-50 border-gray-200 hover:bg-gray-100'}`}>
            <button type="button" onClick={(e) => { e.stopPropagation(); togglePlay(); }} style={{ backgroundColor: primaryColor }} className="w-10 h-10 flex items-center justify-center rounded-full text-white hover:opacity-90 transition shadow-lg active:scale-95">
                {playing ? <Pause size={18} /> : <Play size={18} className="ml-1" />}
            </button>
            <div className="flex flex-col justify-center">
                <div className={`w-32 h-1.5 rounded-full overflow-hidden ${isDarkMode ? 'bg-white/20' : 'bg-gray-300'}`}>
                    <div className={`h-full ${playing ? 'animate-pulse' : ''} w-full transition-all duration-300`} style={{ backgroundColor: primaryColor }}></div>
                </div>
                <span className={`text-[10px] mt-1.5 font-mono font-medium opacity-60 tracking-wide`}>{duration ? formatTime(duration) : 'Ses Kaydı'}</span>
            </div>
            <audio ref={audioRef} src={url} onEnded={() => setPlaying(false)} className="hidden" />
        </div>
    );
};
  
// --- GÜNCELLENMİŞ LIKE BUTTON (Optimistic UI) ---
const LikeButton = ({ item, deviceId, handleLike, isOverlay = false, isDarkMode }: any) => {
    // 1. Sunucudan gelen gerçek veriler
    const serverLiked = item.likes?.includes(deviceId);
    const serverCount = item.likeCount || 0;

    // 2. Anlık gösterim için yerel state (Optimistic State)
    const [liked, setLiked] = useState(serverLiked);
    const [count, setCount] = useState(serverCount);

    // 3. Sunucudan yeni veri gelince (örn: başkası beğenirse) senkronize et
    useEffect(() => {
        setLiked(serverLiked);
        setCount(serverCount);
    }, [serverLiked, serverCount]);

    // 4. Tıklama Fonksiyonu
    const handleClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        
        // ÖNCE GÖRÜNTÜYÜ GÜNCELLE (Hile yapıyoruz, kullanıcı beklemisin)
        const newLiked = !liked;
        setLiked(newLiked);
        setCount((prev: number) => newLiked ? prev + 1 : prev - 1);

        // SONRA SUNUCUYA GÖNDER
        handleLike(e, item);
    };

    return (
        <button 
            onClick={handleClick} 
            className={`flex items-center gap-1.5 transition-all duration-200 active:scale-90 z-20 group
            ${isOverlay 
                ? "bg-black/40 backdrop-blur-md px-3 py-1.5 rounded-full text-white hover:bg-black/60 border border-white/10" 
                : `${isDarkMode ? 'bg-white/10 border-white/10 text-white hover:bg-white/20' : 'bg-white border-gray-100 text-gray-700 hover:bg-gray-50'} px-3 py-1.5 rounded-full border shadow-sm`
            }`}
        >
            <Heart 
                size={isOverlay ? 16 : 18} 
                className={`transition-all duration-300 ${liked ? "fill-red-500 text-red-500 scale-110" : "text-current group-hover:scale-110"}`} 
            />
            <span className={`font-bold ${isOverlay ? "text-xs" : "text-sm"}`}>
                {count}
            </span>
        </button>
    );
}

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
  const [inputValue, setInputValue] = useState<string>("");
  const [kvkkAccepted, setKvkkAccepted] = useState(false);
  const [showKvkkModal, setShowKvkkModal] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const [activeTab, setActiveTab] = useState<"feed" | "mine" | "guestbook" | "curator">("feed");
  const [feedMedia, setFeedMedia] = useState<MediaItem[]>([]);
  const [myMedia, setMyMedia] = useState<MediaItem[]>([]);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [isSendingMessage, setIsSendingMessage] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const [isUploadPublic, setIsUploadPublic] = useState(true);
  const [selectedMedia, setSelectedMedia] = useState<MediaItem | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0); 
  const [currentFileName, setCurrentFileName] = useState(""); 
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [messageToDelete, setMessageToDelete] = useState<string | null>(null);
  const [mediaToDelete, setMediaToDelete] = useState<MediaItem | null>(null); 
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Like Spam Önleyici State
  const [processingLikes, setProcessingLikes] = useState<Set<string>>(new Set());

  // Tema
  const activeTheme = eventData ? (THEMES.find(t => t.id === eventData.theme) || THEMES[0]) : THEMES[0];
  const [bgColor, primaryColor, textColor] = activeTheme.colors;
  const isDarkMode = ['#1A0B2E', '#050505', '#4A0404', '#660000', '#0D1117'].includes(bgColor);
  const dynamicTextColor = isDarkMode ? '#FFFFFF' : textColor;
  const cardClass = isDarkMode ? 'bg-white/5 border border-white/10 text-white backdrop-blur-md shadow-xl' : 'bg-white/80 border border-white/40 text-gray-900 backdrop-blur-md shadow-sm';
  const inputClass = isDarkMode ? 'bg-black/20 border-white/10 text-white placeholder-white/30 focus:bg-black/40 focus:border-white/30' : 'bg-white/50 border-gray-200 text-gray-900 placeholder-gray-400 focus:bg-white focus:border-indigo-300';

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
    const qFeed = query(collection(db, "media"), where("eventId", "==", eventId), where("isPublic", "==", true), orderBy("createdAt", "desc"));
    const qMine = query(collection(db, "media"), where("eventId", "==", eventId), where("deviceId", "==", deviceId), orderBy("createdAt", "desc"));
    const qMessages = query(collection(db, "messages"), where("eventId", "==", eventId), orderBy("createdAt", "desc"));

    const unsubFeed = onSnapshot(qFeed, (snap) => setFeedMedia(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as MediaItem))));
    const unsubMine = onSnapshot(qMine, (snap) => setMyMedia(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as MediaItem))));
    const unsubMessages = onSnapshot(qMessages, (snap) => setMessages(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as MessageItem))));
    return () => { unsubFeed(); unsubMine(); unsubMessages(); };
  }, [eventId, deviceId]);

  // YENİ: Lightbox açıkken veri güncellenirse (ör: like gelirse) anlık senkronize et
  useEffect(() => {
    if (selectedMedia) {
        const updatedItem = feedMedia.find(m => m.id === selectedMedia.id) || myMedia.find(m => m.id === selectedMedia.id);
        if (updatedItem) {
            setSelectedMedia(updatedItem);
        }
    }
  }, [feedMedia, myMedia]);

  // --- ACTIONS ---
 const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || !kvkkAccepted) return;
    
    // 1. Local Storage'a kaydet (Hızlı erişim için)
    localStorage.setItem("guestName", inputValue);
    setGuestName(inputValue);

    // 2. Firebase 'guests' koleksiyonuna kaydet (Analitik ve Yönetim için)
    try {
        // deviceId'yi döküman ID'si yapıyoruz ki aynı kişi tekrar girerse duplicate olmasın.
        await setDoc(doc(db, "guests", deviceId), {
            eventId: eventId,
            guestName: inputValue,
            deviceId: deviceId,
            lastLoginAt: serverTimestamp(),
            status: "active" // İleride banlamak istersen 'banned' yaparsın
        }, { merge: true }); // merge: true -> Varsa sadece tarihi günceller.
    } catch (error) {
        console.error("Misafir kaydedilemedi:", error);
    }
  };

  const handleDeleteRequest = (item: MediaItem) => setMediaToDelete(item);
  const confirmDeleteMessage = (msgId: string) => setMessageToDelete(msgId);

  const executeDeleteMedia = async () => {
    if (!mediaToDelete) return;
    try {
      await deleteDoc(doc(db, "media", mediaToDelete.id));
      if (selectedMedia?.id === mediaToDelete.id) setSelectedMedia(null);
      setMediaToDelete(null); 
    } catch (error) { alert("Silinemedi."); }
  };

  const executeDeleteMessage = async () => {
      if (!messageToDelete) return;
      try {
          await deleteDoc(doc(db, "messages", messageToDelete));
          setMessageToDelete(null); 
      } catch (error) { alert("Silinemedi."); }
  };

  // YENİ: Spam ve Double-Click Önleyici Like Fonksiyonu
  const handleLike = async (e: React.MouseEvent, item: MediaItem) => {
    e.stopPropagation(); 
    if (!deviceId) return;
    
    // Eğer bu item için işlem sürüyorsa durdur
    if (processingLikes.has(item.id)) return;

    // İşlem başlıyor, ID'yi sete ekle
    setProcessingLikes(prev => new Set(prev).add(item.id));

    const mediaRef = doc(db, "media", item.id);
    const isLiked = item.likes?.includes(deviceId);
    
    try {
        if (isLiked) {
            // Beğeniyi Kaldır
            await updateDoc(mediaRef, { likes: arrayRemove(deviceId), likeCount: increment(-1) });
        } else {
            // Beğeni Ekle
            await updateDoc(mediaRef, { likes: arrayUnion(deviceId), likeCount: increment(1) });
        }
    } catch (error) { 
        console.error(error); 
    } finally {
        // İşlem bitti, ID'yi setten çıkar
        setProcessingLikes(prev => {
            const next = new Set(prev);
            next.delete(item.id);
            return next;
        });
    }
  };

  const startRecording = async () => {
    // --- YENİ ---
    if (isEventEnded) {
        setErrorMessage("Etkinlik sonlandırıldığı için ses kaydı yapılamaz.");
        return;
    }
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mediaRecorder = new MediaRecorder(stream);
        mediaRecorderRef.current = mediaRecorder;
        const chunks: BlobPart[] = [];
        mediaRecorder.ondataavailable = (e) => chunks.push(e.data);
        mediaRecorder.onstop = () => { setAudioBlob(new Blob(chunks, { type: 'audio/webm' })); stream.getTracks().forEach(track => track.stop()); };
        mediaRecorder.start();
        setIsRecording(true);
        setRecordingTime(0);
        timerRef.current = setInterval(() => setRecordingTime(prev => prev + 1), 1000);
    } catch (err) { alert("Mikrofona erişilemedi."); }
  };

  const stopRecording = () => {
      if (mediaRecorderRef.current && isRecording) {
          mediaRecorderRef.current.stop();
          setIsRecording(false);
          if (timerRef.current) clearInterval(timerRef.current);
      }
  };

  const cancelRecording = () => { stopRecording(); setAudioBlob(null); setRecordingTime(0); };

  const handleSendMessage = async (e: React.FormEvent) => {
      e.preventDefault();
      // --- YENİ: ETKİNLİK BİTTİ Mİ KONTROLÜ ---
      if (isEventEnded) {
          setErrorMessage("Etkinlik sonlandırıldığı için deftere yazılamaz.");
          return;
      }
      if (!newMessage.trim() && !audioBlob) return;
      setIsSendingMessage(true);
      try {
          let downloadURL = null;
          if (audioBlob) {
              const storageRef = ref(storage, `voice_notes/${eventId}/${Date.now()}.webm`);
              const snapshot = await uploadBytes(storageRef, audioBlob);
              downloadURL = await getDownloadURL(snapshot.ref);
          }
          await addDoc(collection(db, "messages"), {
              eventId, guestName, deviceId, text: newMessage.trim(), audioUrl: downloadURL,
              audioDuration: recordingTime, type: downloadURL ? "audio" : "text", createdAt: serverTimestamp()
          });
          setNewMessage(""); setAudioBlob(null); setRecordingTime(0);
      } catch (error) { alert("Mesaj gönderilemedi."); } finally { setIsSendingMessage(false); }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (isEventEnded) {
        setErrorMessage("Etkinlik sonlandırıldığı için yeni medya yüklenemez.");
        if (fileInputRef.current) fileInputRef.current.value = "";
        return;
    }
    if (!e.target.files || e.target.files.length === 0) return;
    const files = Array.from(e.target.files);
    
    // --- 1. LİMİT KONTROLÜ (ADET) ---
    // Eğer Free plan ise ve toplam sayı + yeni yüklenecekler > 500 ise DUR.
    if (eventData?.tier === 'free' && (feedMedia.length + files.length) > 500) {
        setErrorMessage("Ücretsiz plan limiti (500 adet) doldu!");
        // Inputu temizle ki tekrar aynı dosyayı seçemesin
        if (fileInputRef.current) fileInputRef.current.value = "";
        return;
    }

    // Limitler: Video için 100MB (Free) / 500MB (Essential+), Resim için sınır yok çünkü sıkıştıracağız.
    const maxVideoSize = eventData?.tier === 'free' ? 100 * 1024 * 1024 : 500 * 1024 * 1024;
    
    setIsUploading(true);
    
    for (let i = 0; i < files.length; i++) {
        let file = files[i]; 

        // 1. VİDEO KONTROLÜ
        if (file.type.startsWith('video/')) {
            // A. Boyut Kontrolü
            if (file.size > maxVideoSize) { 
                setErrorMessage(`${file.name} çok büyük! (Max: ${eventData?.tier === 'free' ? '100MB' : '500MB'})`); 
                continue; 
            }

            // B. Süre Kontrolü (SADECE FREE PLAN İÇİN)
            if (eventData?.tier === 'free') {
                try {
                    const duration = await getVideoDuration(file);
                    if (duration > 30) {
                        setErrorMessage(`Video çok uzun: ${file.name} (Max: 30 sn)`);
                        continue; // Bu videoyu atla, diğerlerine geç
                    }
                } catch (err) {
                    console.error("Video süresi okunamadı, risk alıp yükleniyor...", err);
                }
            }
        } 
        // 2. RESİM SIKIŞTIRMA (Sihirli Dokunuş ✨)
        else if (file.type.startsWith('image/')) {
            setCurrentFileName(`Sıkıştırılıyor: ${file.name}...`);
            // Yardımcı fonksiyonu çağırıyoruz
            file = await compressImage(file); 
        }

        setCurrentFileName(`Yükleniyor (${i+1}/${files.length}): ${file.name}`);
        setUploadProgress(0); 
        
        try {
            const storageRef = ref(storage, `uploads/${eventId}/${deviceId}/${Date.now()}-${file.name}`);
            const uploadTask = uploadBytesResumable(storageRef, file);
            
            await new Promise<void>((resolve, reject) => {
                uploadTask.on('state_changed', 
                    (snapshot) => setUploadProgress(Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100)), 
                    (error) => reject(error), 
                    async () => {
                        const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
                        await addDoc(collection(db, "media"), {
                            eventId, guestName, deviceId, 
                            type: file.type.startsWith("video/") ? "video" : "image",
                            url: downloadURL, isPublic: isUploadPublic, createdAt: serverTimestamp(), likeCount: 0, likes: [], storagePath: uploadTask.snapshot.ref.fullPath
                        });
                        resolve();
                    }
                );
            });
        } catch (error) { setErrorMessage("Yükleme hatası."); }
    }
    setIsUploading(false); setUploadProgress(0); setCurrentFileName(""); setActiveTab("feed"); if (fileInputRef.current) fileInputRef.current.value = "";
};

  if (!isLoaded || isEventLoading) return <div className="h-screen flex items-center justify-center bg-gray-50"><Loader2 className="animate-spin text-indigo-600" size={32} /></div>;
// --- YENİ: KAPI BEKÇİSİ (GATEKEEPER) ---
  // Status 'ended' mi VEYA süre (createdAt + 30 gün) dolmuş mu?
 const isEventEnded = eventData?.status === 'ended' || (eventData?.expiresAt && new Date() > new Date(eventData.expiresAt.seconds * 1000));

  const displayList = activeTab === "feed" ? feedMedia : myMedia; 

  return (
    <ThemeLayout themeId={eventData?.theme}>
      <div className={`min-h-screen pb-40 ${activeTheme.fonts.body}`} style={{ color: dynamicTextColor }}>
        
        {/* GİRİŞ EKRANI */}
        {!guestName ? (
            <main className="flex min-h-screen items-center justify-center px-6">
                <div className={`w-full max-w-sm p-8 rounded-[2rem] shadow-2xl border backdrop-blur-xl animate-in zoom-in-95 duration-500 ${cardClass}`}>
                    <div className="w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-8 shadow-xl transform transition-transform hover:scale-105 border-4 border-opacity-20" style={{ backgroundColor: isDarkMode ? 'rgba(255,255,255,0.05)' : primaryColor + '10', borderColor: primaryColor }}>
                        <Camera size={40} style={{ color: primaryColor }} />
                    </div>
                    <div className="text-center mb-10">
                        <h2 className="text-xs font-black tracking-[0.3em] uppercase mb-3 opacity-50" style={{ color: isDarkMode ? 'white' : primaryColor }}>{eventData?.eventType?.toUpperCase()}</h2>
                        <h1 className={`text-4xl font-bold ${activeTheme.fonts.heading} mb-3 leading-tight`}>{eventData?.eventName}</h1>
                        <p className="text-sm opacity-60 font-medium">Hoş geldin! Anılarını paylaşmaya başla.</p>
                    </div>
                 <form onSubmit={handleLogin} className="space-y-6">
                        <div className="relative group">
                            {/* İkon: Dark modda beyaz, light modda gri */}
                            <User className={`absolute left-5 top-1/2 -translate-y-1/2 transition-opacity group-focus-within:opacity-100 ${isDarkMode ? 'text-white/50' : 'text-gray-400'}`} size={20} />
                            
                            <input 
                                type="text" 
                                placeholder="Adınız Soyadınız" 
                                className={`w-full pl-14 pr-6 py-4 rounded-2xl border-2 outline-none transition-all duration-300 font-medium ${inputClass}`}
                                style={{ 
                                    '--tw-ring-color': primaryColor, 
                                    // ÖNEMLİ: Light modda gri bir sınır ekliyoruz ki kutu belli olsun
                                    borderColor: isDarkMode ? 'rgba(255,255,255,0.1)' : '#E2E8F0' 
                                } as any}
                                value={inputValue} 
                                onChange={(e) => setInputValue(e.target.value)} 
                            />
                        </div>

                        <div className="flex items-start gap-3 px-2">
                            <div className="relative flex items-center">
                                <input 
                                    id="kvkk" type="checkbox" 
                                    checked={kvkkAccepted} onChange={(e) => setKvkkAccepted(e.target.checked)} 
                                    // Checkbox sınırları belirginleştirildi
                                    className="peer h-5 w-5 cursor-pointer appearance-none rounded-md border-2 border-gray-300 checked:border-transparent checked:bg-current transition-all"
                                    style={{ color: primaryColor }}
                                />
                                <Sparkles className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 opacity-0 peer-checked:opacity-100 text-white" size={12} />
                            </div>
                            <label htmlFor="kvkk" className={`text-xs cursor-pointer select-none leading-relaxed ${isDarkMode ? 'text-white/70' : 'text-gray-500'}`}>
                                <button type="button" onClick={() => setShowKvkkModal(true)} className="font-bold hover:underline" style={{ color: isDarkMode ? 'white' : primaryColor }}>KVKK Metni</button>'ni okudum, kabul ediyorum.
                            </label>
                        </div>

                        <button 
                            type="submit" 
                            disabled={!inputValue.trim() || !kvkkAccepted} 
                            // Buton artık temiz. Rengi primaryColor neyse o olacak.
                            className="w-full py-4 text-white font-bold text-lg rounded-2xl disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-xl hover:shadow-2xl hover:-translate-y-1 active:translate-y-0 active:scale-95 flex items-center justify-center gap-2"
                            style={{ backgroundColor: primaryColor }}
                        >
                            Giriş Yap
                        </button>
                    </form>
                </div>
            </main>
        ) : (
            <>
        {/* HEADER */}
            <header className={`border-b sticky top-0 z-30 text-center py-4 px-4 shadow-sm backdrop-blur-xl transition-colors duration-300 ${isDarkMode ? 'bg-black/60 border-white/5' : 'bg-white/80 border-gray-200'}`}>
                <div className="flex flex-col items-center justify-center gap-1">
                    <p className="text-[10px] font-extrabold tracking-widest uppercase opacity-60" style={{ color: isDarkMode ? 'white' : primaryColor }}>
                        {eventData?.eventType?.toUpperCase()}
                    </p>
                    
                    {/* --- YENİ: SONLANDI UYARISI --- */}
                    {isEventEnded && (
                        <span className="bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 animate-pulse">
                            <Lock size={10} /> SONLANDI
                        </span>
                    )}
                    {/* ----------------------------- */}
                </div>
                <h1 className={`text-2xl font-bold leading-tight ${activeTheme.fonts.heading} mt-1`}>{eventData?.eventName}</h1>
            </header>

            {/* TABLAR */}
            <div className={`border-b sticky top-[68px] z-20 backdrop-blur-xl transition-colors duration-300 ${isDarkMode ? 'bg-black/60 border-white/5' : 'bg-white/90 border-gray-200'}`}>
                <div className="flex justify-center max-w-md mx-auto px-2">
                    {["feed", "guestbook", "curator", "mine"].map((tab) => (
                        <button key={tab} onClick={() => setActiveTab(tab as any)} className={`flex-1 py-4 text-sm font-bold text-center border-b-2 transition-all flex items-center justify-center gap-2 relative overflow-hidden`} style={{ borderColor: activeTab === tab ? primaryColor : 'transparent', color: activeTab === tab ? primaryColor : (isDarkMode ? 'rgba(255,255,255,0.4)' : '#9CA3AF'), opacity: activeTab === tab ? 1 : 0.7 }}>
                            {tab === "feed" && <Globe size={18} />} {tab === "guestbook" && <MessageSquare size={18} />} {tab === "mine" && <User size={18} />}
                            <span className="relative z-10">{tab === "feed" ? "Anı Akışı" : tab === "guestbook" ? "Defter" : tab === "curator" ? "InstaÇark" : "Benimkiler"}</span>
                        </button>
                    ))}
                </div>
            </div>

            {/* İÇERİK */}
{/* İÇERİK */}
            <div className="px-3 py-6 max-w-7xl mx-auto min-h-[60vh]">
                
                {/* 1. GALERİ VE BENİMKİLER (GRID) */}
                {/* DİKKAT: Burayı activeTab !== 'guestbook' yerine bu hale getirdik */}
               {(activeTab === 'feed' || activeTab === 'mine') && (
                    <>
{/* --- YENİ EKLENEN KISIM: ETKİNLİK KOTA BARI (Sadece Free Paket ve Feed Sekmesi İçin) --- */}
                        {eventData?.tier === 'free' && activeTab === 'feed' && (
                            <div className="mb-6 bg-white/50 backdrop-blur-sm border border-gray-200 p-4 rounded-2xl shadow-sm">
                                <div className="flex justify-between items-end mb-2">
                                    <div>
                                        <h4 className="text-xs font-bold uppercase tracking-wider opacity-70">Etkinlik Kotası</h4>
                                        <p className="text-[10px] opacity-60 font-medium">Toplam yükleme hakkı</p>
                                    </div>
                                    <div className="text-right">
                                        {/* Yazı rengi de duruma göre değişsin */}
                                        <span className={`text-lg font-bold transition-colors duration-500 ${
                                            feedMedia.length > 333 ? 'text-red-600' : 
                                            feedMedia.length > 166 ? 'text-yellow-600' : 
                                            'text-green-600'
                                        }`}>
                                            {feedMedia.length}
                                        </span>
                                        <span className="text-xs font-medium opacity-50"> / 500</span>
                                    </div>
                                </div>
                                
                                {/* Progress Bar */}
                                <div className="h-3 w-full bg-gray-200 rounded-full overflow-hidden relative">
                                    <motion.div 
                                        initial={{ width: 0 }}
                                        animate={{ 
                                            width: `${Math.min((feedMedia.length / 500) * 100, 100)}%`,
                                            // İŞTE BURASI: Doluluk oranına göre arka plan rengini değiştiriyoruz
                                            backgroundColor: feedMedia.length > 333 ? "#ef4444" : feedMedia.length > 166 ? "#eab308" : "#22c55e"
                                        }}
                                        transition={{ duration: 1, ease: "easeOut" }}
                                        className="h-full rounded-full relative"
                                    >
                                        {/* Işıltı Efekti */}
                                        <div className="absolute top-0 left-0 bottom-0 w-full bg-gradient-to-r from-transparent via-white/30 to-transparent -translate-x-full animate-[shimmer_2s_infinite]"></div>
                                    </motion.div>
                                </div>
                                
                                {/* Uyarı Metinleri */}
                                {feedMedia.length >= 450 && feedMedia.length < 500 && (
                                    <p className="text-[10px] text-orange-600 font-bold mt-2 flex items-center gap-1">
                                        <AlertCircle size={10} /> Dikkat! Kota dolmak üzere.
                                    </p>
                                )}
                                {feedMedia.length >= 500 && (
                                    <p className="text-[10px] text-red-600 font-bold mt-2 flex items-center gap-1">
                                        <X size={10} /> Kota doldu! Yeni yükleme yapılamaz.
                                    </p>
                                )}
                            </div>
                        )}
                        {/* -------------------------------------------------------------------------- */}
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
                            {item.type === 'video' ? (
                                <video src={item.url + "#t=0.5"} className="w-full h-auto object-cover" />
                            ) : (
                                <img 
                                    src={getThumbnailUrl(item.url)} // <-- BURASI DEĞİŞTİ: 30KB'lık versiyonu çağırıyoruz
                                    className="w-full h-auto object-cover" 
                                    loading="lazy" 
                                    // İpucu: Resim yüklenemezse (henüz thumbnail oluşmadıysa) orijinali göster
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
                            </motion.div>
                            ))
                        )}
                        </AnimatePresence>
                    </motion.div>
                 </> )}

                {/* 2. INSTACURATOR (YENİ EKLEDİĞİMİZ KISIM) */}
                {activeTab === 'curator' && (
                    <InstaCurator 
                        mediaList={feedMedia} 
                        primaryColor={primaryColor} 
                        isDarkMode={isDarkMode} 
                    />
                )}

                {/* 3. DEFTER (GUESTBOOK) */}
                {activeTab === 'guestbook' && (
                    <div className="max-w-md mx-auto space-y-4 pb-24">
                        {messages.length === 0 ? (
                            <div className="text-center py-20 opacity-50">
                                <MessageSquare size={64} className="mx-auto mb-4 opacity-50" />
                                <p className="text-lg font-bold">Defter henüz boş.</p>
                            </div>
                        ) : (
                            messages.map((msg) => (
                                <motion.div key={msg.id} className={`p-6 rounded-3xl border relative group transition-all hover:shadow-md ${cardClass}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                                    {msg.text && <p className="text-base leading-relaxed mb-4 whitespace-pre-wrap font-medium opacity-90">{msg.text}</p>}
                                    {msg.type === 'audio' && msg.audioUrl && <AudioPlayer url={msg.audioUrl} duration={msg.audioDuration} primaryColor={primaryColor} isDarkMode={isDarkMode} />}
                                    <div className="flex items-center justify-between mt-4 pt-4 border-t border-current border-opacity-10">
                                        <div className="flex items-center gap-2.5">
                                            <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shadow-md" style={{ backgroundColor: primaryColor }}>{msg.guestName.charAt(0)}</div>
                                            <span className="text-sm font-bold opacity-90">{msg.guestName}</span>
                                        </div>
                                        <span className="text-[10px] opacity-50 font-mono font-medium">{msg.createdAt?.seconds ? new Date(msg.createdAt.seconds * 1000).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : ''}</span>
                                    </div>
                                    {msg.deviceId === deviceId && (
                                        <button 
                                            onClick={(e) => { e.stopPropagation(); confirmDeleteMessage(msg.id); }} 
                                            className="absolute top-4 right-4 p-2 bg-red-500/10 rounded-full text-red-500 hover:bg-red-500 hover:text-white transition-all z-50 cursor-pointer"
                                        >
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
            {activeTab !== 'guestbook' && !isUploading && (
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

            {/* ALT BAR (MESSAGE) */}
            {activeTab === 'guestbook' && (
                <div className={`fixed bottom-0 left-0 right-0 border-t p-4 pb-8 z-40 backdrop-blur-xl shadow-xl ${isDarkMode ? 'bg-black/70 border-white/10' : 'bg-white/80 border-white/50'}`}>
                    <div className="max-w-md mx-auto flex gap-3 items-center">
                        {isRecording ? (
                            <div className="flex-1 bg-red-500/10 border border-red-500/20 rounded-2xl px-5 py-4 flex items-center justify-between"><div className="flex items-center gap-3 text-red-500 font-mono font-bold text-lg"><div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>{formatTime(recordingTime)}</div><button onClick={cancelRecording} className="text-red-400 font-bold px-3">İptal</button></div>
                        ) : audioBlob ? (
                            <div className={`flex-1 border rounded-2xl px-5 py-4 flex items-center justify-between ${isDarkMode ? 'bg-white/10 border-white/20' : 'bg-indigo-50 border-indigo-100'}`}><div className="flex items-center gap-3 font-bold text-sm" style={{ color: primaryColor }}><Mic size={20} /> Ses Kaydı Hazır</div><button onClick={() => setAudioBlob(null)}><X size={18} /></button></div>
                        ) : (
                            <input type="text" value={newMessage} onChange={(e) => setNewMessage(e.target.value)} placeholder="Bir not bırak..." className={`flex-1 border rounded-2xl px-5 py-4 outline-none focus:ring-2 transition-all font-medium ${inputClass}`} style={{ '--tw-ring-color': primaryColor } as any} />
                        )}
                        {isRecording ? <button onClick={stopRecording} className="bg-red-500 text-white p-4 rounded-2xl"><Square size={24} fill="currentColor" /></button> : (newMessage.trim() || audioBlob) ? <button onClick={handleSendMessage} disabled={isSendingMessage} className="text-white p-4 rounded-2xl" style={{ backgroundColor: primaryColor }}>{isSendingMessage ? <Loader2 className="animate-spin" /> : <Send />}</button> : <button onClick={startRecording} className={`p-4 rounded-2xl ${isDarkMode ? 'bg-white/10 text-white' : 'bg-gray-100 text-gray-600'}`}><Mic size={24} /></button>}
                    </div>
                </div>
            )}
            </>
        )}

        {/* MODALLAR */}
        {showKvkkModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
                <div className={`rounded-3xl p-8 max-w-md w-full shadow-2xl border ${isDarkMode ? 'bg-gray-900 border-white/10 text-white' : 'bg-white border-white text-gray-900'}`}>
                    <h3 className="text-2xl font-bold mb-6">Aydınlatma Metni</h3>
                    <p className="text-sm opacity-80 mb-8">Verileriniz etkinlik süresince saklanacaktır.</p>
                    <button onClick={() => setShowKvkkModal(false)} className="w-full py-4 font-bold rounded-2xl" style={{ backgroundColor: primaryColor, color: '#fff' }}>Okudum</button>
                </div>
            </div>
        )}

        {isUploading && (
            <div className="fixed inset-0 z-[60] bg-black/90 backdrop-blur-xl flex flex-col items-center justify-center p-6 text-white">
                <Loader2 className="animate-spin mx-auto mb-6" size={64} style={{ color: primaryColor }} />
                <h3 className="text-2xl font-bold mb-2">Yükleniyor...</h3>
                <p className="text-sm text-white/50 mb-8">{currentFileName}</p>
                <div className="w-full max-w-xs bg-white/5 rounded-full h-2 overflow-hidden"><div className="h-full transition-all duration-300" style={{ width: `${uploadProgress}%`, backgroundColor: primaryColor }}/></div>
            </div>
        )}

        {/* ERROR MODAL (YENİ EKLENDİ - HATA MESAJLARI İÇİN) */}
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

        {mediaToDelete && (
            <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
                <div className={`rounded-3xl p-8 max-w-sm w-full text-center shadow-2xl border ${isDarkMode ? 'bg-gray-900 border-white/10 text-white' : 'bg-white border-white text-gray-900'}`}>
                    <h3 className="text-xl font-bold mb-2">Anıyı Sil?</h3>
                    <div className="flex gap-3 mt-6"><button onClick={() => setMediaToDelete(null)} className="flex-1 py-3 font-bold rounded-2xl bg-gray-500/10">Vazgeç</button><button onClick={executeDeleteMedia} className="flex-1 py-3 bg-red-600 text-white font-bold rounded-2xl">Sil</button></div>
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

      </div>
    </ThemeLayout>
  );
}
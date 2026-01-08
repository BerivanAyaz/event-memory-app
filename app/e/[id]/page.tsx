"use client";

import { useState, useEffect, useRef, use } from "react";
import { db, storage } from "@/lib/firebase"; 
import { 
  collection, 
  addDoc, 
  deleteDoc, 
  doc,
  getDoc,
  updateDoc, 
  arrayUnion, 
  arrayRemove, 
  increment,
  serverTimestamp, 
  query, 
  where,
  orderBy, 
  onSnapshot 
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL, uploadBytesResumable } from "firebase/storage";
import { Loader2, Camera, Image as ImageIcon, Video, Lock, Globe, Trash2, User, Heart, X, AlertCircle, MessageSquare, Send, Mic, Square, Play, Pause } from "lucide-react";

// --- TİP TANIMLAMALARI ---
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
  const [activeTab, setActiveTab] = useState<"feed" | "mine" | "guestbook">("feed");
  
  const [feedMedia, setFeedMedia] = useState<MediaItem[]>([]);
  const [myMedia, setMyMedia] = useState<MediaItem[]>([]);
  
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [isSendingMessage, setIsSendingMessage] = useState(false);

  // SES KAYIT STATE'LERİ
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
  
  // SİLME ONAY STATE'LERİ
  const [messageToDelete, setMessageToDelete] = useState<string | null>(null);
  const [mediaToDelete, setMediaToDelete] = useState<MediaItem | null>(null); // YENİ: Medya silme onayı

  const fileInputRef = useRef<HTMLInputElement>(null);

  // --- BAŞLANGIÇ ---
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
            if (eventSnap.exists()) {
                setEventData(eventSnap.data());
            }
        } catch (error) {
            console.error("Etkinlik hatası:", error);
        } finally {
            setIsEventLoading(false);
        }
    };
    fetchEventDetails();

  }, [eventId]);

  // --- VERİTABANI DİNLEYİCİLERİ ---
  useEffect(() => {
    if (!deviceId) return;

    const qFeed = query(
      collection(db, "media"), 
      where("eventId", "==", eventId),
      where("isPublic", "==", true),
      orderBy("createdAt", "desc")
    );

    const qMine = query(
      collection(db, "media"), 
      where("eventId", "==", eventId),
      where("deviceId", "==", deviceId),
      orderBy("createdAt", "desc")
    );

    const qMessages = query(
        collection(db, "messages"),
        where("eventId", "==", eventId),
        orderBy("createdAt", "desc")
    );

    const unsubFeed = onSnapshot(qFeed, (snapshot) => {
      setFeedMedia(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as MediaItem)));
    });

    const unsubMine = onSnapshot(qMine, (snapshot) => {
      setMyMedia(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as MediaItem)));
    });

    const unsubMessages = onSnapshot(qMessages, (snapshot) => {
        setMessages(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as MessageItem)));
    });

    return () => {
      unsubFeed();
      unsubMine();
      unsubMessages();
    };
  }, [eventId, deviceId]);

  // --- İŞLEVLER ---
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || !kvkkAccepted) return;
    localStorage.setItem("guestName", inputValue);
    setGuestName(inputValue);
  };

  // MEDYA SİLME (MODAL AÇAR)
  const handleDeleteRequest = (item: MediaItem) => {
      setMediaToDelete(item);
  };

  // MEDYA SİLME (İŞLEMİ YAPAR)
  const executeDeleteMedia = async () => {
    if (!mediaToDelete) return;
    try {
      await deleteDoc(doc(db, "media", mediaToDelete.id));
      if (selectedMedia?.id === mediaToDelete.id) setSelectedMedia(null);
      setMediaToDelete(null); // Modalı kapat
    } catch (error) {
      console.error("Silme hatası:", error);
      alert("Bir hata oluştu.");
    }
  };

  const confirmDeleteMessage = (msgId: string) => {
      setMessageToDelete(msgId);
  };

  const executeDeleteMessage = async () => {
      if (!messageToDelete) return;
      try {
          await deleteDoc(doc(db, "messages", messageToDelete));
          setMessageToDelete(null); 
      } catch (error) {
          console.error("Silme hatası:", error);
          alert("Silinemedi.");
      }
  };

  const handleLike = async (e: React.MouseEvent, item: MediaItem) => {
    e.stopPropagation(); 
    if (!deviceId) return;
    const mediaRef = doc(db, "media", item.id);
    const isLiked = item.likes?.includes(deviceId);
    try {
        if (isLiked) {
            await updateDoc(mediaRef, { likes: arrayRemove(deviceId), likeCount: increment(-1) });
        } else {
            await updateDoc(mediaRef, { likes: arrayUnion(deviceId), likeCount: increment(1) });
        }
    } catch (error) {
        console.error("Beğeni hatası:", error);
    }
  };

  // --- SES KAYIT İŞLEVLERİ ---
  const startRecording = async () => {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mediaRecorder = new MediaRecorder(stream);
        mediaRecorderRef.current = mediaRecorder;
        
        const chunks: BlobPart[] = [];
        mediaRecorder.ondataavailable = (e) => chunks.push(e.data);
        
        mediaRecorder.onstop = () => {
            const blob = new Blob(chunks, { type: 'audio/webm' });
            setAudioBlob(blob);
            stream.getTracks().forEach(track => track.stop());
        };

        mediaRecorder.start();
        setIsRecording(true);
        setRecordingTime(0);

        timerRef.current = setInterval(() => {
            setRecordingTime(prev => prev + 1);
        }, 1000);

    } catch (err) {
        console.error("Mikrofon hatası:", err);
        alert("Mikrofona erişilemedi.");
    }
  };

  const stopRecording = () => {
      if (mediaRecorderRef.current && isRecording) {
          mediaRecorderRef.current.stop();
          setIsRecording(false);
          if (timerRef.current) clearInterval(timerRef.current);
      }
  };

  const cancelRecording = () => {
      stopRecording();
      setAudioBlob(null);
      setRecordingTime(0);
  };

  // --- MESAJ / SES GÖNDERME ---
  const handleSendMessage = async (e: React.FormEvent) => {
      e.preventDefault();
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
              eventId,
              guestName,
              deviceId,
              text: newMessage.trim(),
              audioUrl: downloadURL,
              audioDuration: recordingTime,
              type: downloadURL ? "audio" : "text",
              createdAt: serverTimestamp()
          });

          setNewMessage(""); 
          setAudioBlob(null);
          setRecordingTime(0);

      } catch (error) {
          console.error("Mesaj hatası:", error);
          alert("Mesaj gönderilemedi.");
      } finally {
          setIsSendingMessage(false);
      }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const files = Array.from(e.target.files);
    
    const maxFileSize = eventData?.tier === 'free' ? 100 * 1024 * 1024 : 500 * 1024 * 1024;
    const maxFileSizeLabel = eventData?.tier === 'free' ? "100MB" : "500MB";

    setIsUploading(true);
    const currentPrivacy = isUploadPublic; 
    
    for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const isVideo = file.type.startsWith("video/");
        const isImage = file.type.startsWith("image/");
        
        if (!isImage && !isVideo) continue;
        
        if (file.size > maxFileSize) {
            setErrorMessage(`${file.name} çok büyük! Bu paket için limit: ${maxFileSizeLabel}.`);
            continue; 
        }

        setCurrentFileName(`Yükleniyor (${i+1}/${files.length}): ${file.name}`);
        setUploadProgress(0); 

        try {
            const storageRef = ref(storage, `uploads/${eventId}/${deviceId}/${Date.now()}-${file.name}`);
            const uploadTask = uploadBytesResumable(storageRef, file);

            await new Promise<void>((resolve, reject) => {
                uploadTask.on('state_changed', 
                    (snapshot) => {
                        const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
                        setUploadProgress(Math.round(progress));
                    }, 
                    (error) => {
                        console.error(error);
                        reject(error);
                    }, 
                    async () => {
                        const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
                        await addDoc(collection(db, "media"), {
                            eventId: eventId,
                            guestName: guestName,
                            deviceId: deviceId,
                            type: isVideo ? "video" : "image",
                            url: downloadURL,
                            isPublic: currentPrivacy,
                            createdAt: serverTimestamp(),
                            likeCount: 0, 
                            likes: []
                        });
                        resolve();
                    }
                );
            });

        } catch (error) {
            console.error("Yükleme hatası:", error);
            setErrorMessage(`${file.name} yüklenirken bir hata oluştu.`);
        }
    }

    setIsUploading(false);
    setUploadProgress(0);
    setCurrentFileName("");
    setActiveTab("feed");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const AudioPlayer = ({ url, duration }: { url: string, duration?: number }) => {
    const [playing, setPlaying] = useState(false);
    const audioRef = useRef<HTMLAudioElement>(null);

    const togglePlay = () => {
        if (!audioRef.current) return;
        if (playing) {
            audioRef.current.pause();
        } else {
            audioRef.current.play();
        }
        setPlaying(!playing);
    };

    return (
        <div className="flex items-center gap-3 bg-gray-50 rounded-lg p-2 pr-4 border border-gray-200 w-fit mt-2">
            <button 
                type="button"
                onClick={togglePlay}
                className="w-10 h-10 flex items-center justify-center bg-indigo-600 rounded-full text-white hover:bg-indigo-700 transition"
            >
                {playing ? <Pause size={18} /> : <Play size={18} className="ml-1" />}
            </button>
            <div className="flex flex-col justify-center">
                <div className="w-32 h-1 bg-gray-300 rounded-full overflow-hidden">
                    <div className={`h-full bg-indigo-400 ${playing ? 'animate-pulse' : ''} w-full`}></div>
                </div>
                <span className="text-[10px] text-gray-500 mt-1 font-mono">
                    {duration ? `${Math.floor(duration / 60)}:${(duration % 60).toString().padStart(2, '0')}` : 'Ses Kaydı'}
                </span>
            </div>
            <audio 
                ref={audioRef} 
                src={url} 
                onEnded={() => setPlaying(false)} 
                className="hidden" 
            />
        </div>
    );
  };

  const LikeButton = ({ item, isOverlay = false }: { item: MediaItem, isOverlay?: boolean }) => {
    const isLiked = item.likes?.includes(deviceId);
    return (
        <button 
            onClick={(e) => handleLike(e, item)}
            className={`flex items-center gap-1.5 transition-all active:scale-90 z-20
            ${isOverlay 
                ? "bg-black/40 backdrop-blur-md px-2 py-1 rounded-full text-white hover:bg-black/60" 
                : "bg-white/10 px-4 py-2 rounded-full text-white border border-white/20 hover:bg-white/20"
            }`}
        >
            <Heart size={isOverlay ? 14 : 20} className={`transition-colors ${isLiked ? "fill-red-500 text-red-500" : "text-white"}`} />
            <span className={`font-bold ${isOverlay ? "text-xs" : "text-base"}`}>{item.likeCount || 0}</span>
        </button>
    );
  }

  const formatTime = (seconds: number) => {
      const mins = Math.floor(seconds / 60);
      const secs = seconds % 60;
      return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (!isLoaded || isEventLoading) return <div className="h-screen flex items-center justify-center bg-gray-50"><Loader2 className="animate-spin text-indigo-600" size={32} /></div>;

  // --- GİRİŞ EKRANI ---
  if (!guestName) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 px-6">
        <div className="w-full max-w-sm bg-white p-8 rounded-3xl shadow-xl border border-gray-100">
            <div className="w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <Camera className="text-indigo-600" size={32} />
            </div>
            <div className="text-center mb-8">
                <h2 className="text-sm font-bold text-indigo-600 tracking-wider uppercase mb-1">{eventData?.eventType?.toUpperCase()}</h2>
                <h1 className="text-2xl font-bold text-gray-900">{eventData?.eventName}</h1>
                <p className="text-sm text-gray-500 mt-2">Hoş geldin! Fotoğraf paylaşmak için ismini gir.</p>
            </div>
          <form onSubmit={handleLogin} className="space-y-6">
            <div className="relative">
                <User className="absolute left-4 top-4 text-gray-400" size={20} />
                <input type="text" placeholder="Adınız Soyadınız" className="w-full pl-12 pr-4 py-4 rounded-xl bg-gray-50 border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none" value={inputValue} onChange={(e) => setInputValue(e.target.value)} />
            </div>
            <div className="flex items-start gap-3">
              <input id="kvkk" type="checkbox" checked={kvkkAccepted} onChange={(e) => setKvkkAccepted(e.target.checked)} className="h-5 w-5 mt-0.5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-600" />
              <label htmlFor="kvkk" className="text-xs text-gray-500">
                 <button type="button" onClick={() => setShowKvkkModal(true)} className="text-indigo-600 font-bold hover:underline">KVKK Metni</button>'ni okudum, kabul ediyorum.
              </label>
            </div>
            <button type="submit" disabled={!inputValue.trim() || !kvkkAccepted} className="w-full py-4 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 disabled:opacity-50 transition-all shadow-lg shadow-indigo-200">Giriş Yap</button>
          </form>
          {showKvkkModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
              <div className="bg-white rounded-2xl p-6 max-w-md w-full max-h-[80vh] overflow-y-auto">
                <h3 className="text-lg font-bold mb-4">Aydınlatma Metni</h3>
                <p className="text-sm text-gray-600 mb-6">Verileriniz {eventData?.eventName} etkinliği süresince saklanacaktır.</p>
                <button onClick={() => setShowKvkkModal(false)} className="w-full py-3 bg-gray-100 text-gray-800 font-bold rounded-xl">Kapat</button>
              </div>
            </div>
          )}
        </div>
      </main>
    );
  }

  // --- ANA EKRAN ---
  const displayList = activeTab === "feed" ? feedMedia : myMedia;

  return (
    <main className="min-h-screen bg-gray-50 pb-40">
      
      {/* HEADER */}
      <header className="bg-white/90 backdrop-blur-md border-b border-gray-200 sticky top-0 z-30 text-center py-3 px-4 shadow-sm">
        <p className="text-[10px] text-indigo-600 font-extrabold tracking-widest uppercase">{eventData?.eventType?.toUpperCase()}</p>
        <h1 className="text-lg font-bold text-gray-900 leading-tight">{eventData?.eventName}</h1>
      </header>

      {/* TABLAR */}
      <div className="bg-white border-b border-gray-200 sticky top-[53px] z-20">
        <div className="flex justify-center max-w-md mx-auto">
          <button onClick={() => setActiveTab("feed")} className={`flex-1 py-3 text-sm font-bold text-center border-b-2 transition-colors flex items-center justify-center gap-2 ${activeTab === "feed" ? "border-indigo-600 text-indigo-600" : "border-transparent text-gray-400"}`}>
            <Globe size={16} /> Anı Akışı
          </button>
          <button onClick={() => setActiveTab("guestbook")} className={`flex-1 py-3 text-sm font-bold text-center border-b-2 transition-colors flex items-center justify-center gap-2 ${activeTab === "guestbook" ? "border-indigo-600 text-indigo-600" : "border-transparent text-gray-400"}`}>
            <MessageSquare size={16} /> Defter
          </button>
          <button onClick={() => setActiveTab("mine")} className={`flex-1 py-3 text-sm font-bold text-center border-b-2 transition-colors flex items-center justify-center gap-2 ${activeTab === "mine" ? "border-indigo-600 text-indigo-600" : "border-transparent text-gray-400"}`}>
            <User size={16} /> Benimkiler
          </button>
        </div>
      </div>

      {/* İÇERİK */}
      <div className="px-2 py-4 max-w-7xl mx-auto">
        
        {/* FOTOĞRAF GALERİSİ */}
        {activeTab !== 'guestbook' && (
            <>
                {displayList.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-center opacity-60">
                    {activeTab === 'feed' ? <ImageIcon size={48} className="text-gray-300 mb-2"/> : <Camera size={48} className="text-gray-300 mb-2"/>}
                    <p className="text-gray-500 font-medium">{activeTab === "feed" ? "Henüz fotoğraf yok." : "Henüz bir yüklemen yok."}</p>
                </div>
                ) : (
                <div className="columns-2 gap-2 space-y-2">
                    {displayList.map((item) => (
                    <div key={item.id} onClick={() => setSelectedMedia(item)} className="break-inside-avoid relative group cursor-pointer rounded-lg overflow-hidden bg-gray-200 shadow-sm hover:shadow-md transition-all">
                        {item.type === 'video' ? (
                        <div className="relative group-hover:scale-105 transition-transform duration-500">
                            <video 
                                src={item.url + "#t=0.5"} 
                                className="w-full h-auto object-cover pointer-events-none opacity-90 group-hover:opacity-100 transition-opacity" 
                                preload="metadata" 
                            />
                            <div className="absolute inset-0 flex items-center justify-center">
                                <div className="bg-black/30 group-hover:bg-black/50 backdrop-blur-sm p-3 md:p-5 rounded-full border border-white/30 shadow-lg transition-all">
                                    <div className="bg-white rounded-full p-1 md:p-2">
                                        <Video className="w-4 h-4 md:w-8 md:h-8 text-black fill-black" />
                                    </div>
                                </div>
                            </div>
                        </div>
                        ) : (
                        <img src={item.url} alt="Memory" className="w-full h-auto object-cover" loading="lazy" />
                        )}
                        
                        <div className="absolute top-2 right-2" onClick={(e) => e.stopPropagation()}>
                            <LikeButton item={item} isOverlay={true} />
                        </div>

                        {!item.isPublic && (
                            <div className="absolute bottom-2 left-2 right-2">
                                <span className="bg-black/60 text-white text-[10px] px-2 py-0.5 rounded inline-flex items-center gap-1 backdrop-blur-md">
                                <Lock size={10} /> Gizli
                                </span>
                            </div>
                        )}
                    </div>
                    ))}
                </div>
                )}
            </>
        )}

        {/* ZİYARETÇİ DEFTERİ */}
        {activeTab === 'guestbook' && (
            <div className="max-w-md mx-auto space-y-4 pb-20">
                {messages.length === 0 ? (
                    <div className="text-center py-10 opacity-50">
                        <MessageSquare size={48} className="mx-auto text-gray-300 mb-2" />
                        <p className="text-gray-500">İlk notu veya sesli mesajı sen bırak!</p>
                    </div>
                ) : (
                    messages.map((msg) => (
                        <div key={msg.id} className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm relative group">
                            
                            {/* Metin */}
                            {msg.text && (
                                <p className="text-gray-800 text-sm leading-relaxed mb-2 whitespace-pre-wrap">{msg.text}</p>
                            )}
                            
                            {/* Ses */}
                            {msg.type === 'audio' && msg.audioUrl && (
                                <AudioPlayer url={msg.audioUrl} duration={msg.audioDuration} />
                            )}

                            <div className="flex items-center justify-between mt-3">
                                <div className="flex items-center gap-2">
                                    <div className="w-6 h-6 bg-indigo-100 rounded-full flex items-center justify-center text-[10px] font-bold text-indigo-600">
                                        {msg.guestName.charAt(0)}
                                    </div>
                                    <span className="text-xs font-bold text-gray-600">{msg.guestName}</span>
                                </div>
                                <span className="text-[10px] text-gray-400">
                                    {msg.createdAt?.seconds ? new Date(msg.createdAt.seconds * 1000).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : ''}
                                </span>
                            </div>
                            
                            {/* Kendi mesajıysa silme butonu */}
                            {msg.deviceId === deviceId && (
                                <button 
                                    onClick={() => confirmDeleteMessage(msg.id)}
                                    className="absolute top-2 right-2 text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                    <Trash2 size={14} />
                                </button>
                            )}
                        </div>
                    ))
                )}
            </div>
        )}

      </div>

      {/* ALT BAR (Fotoğraf Modu) */}
      {activeTab !== 'guestbook' && !isUploading && (
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 p-4 pb-8 z-40 shadow-[0_-5px_30px_rgba(0,0,0,0.05)]">
            <div className="max-w-md mx-auto flex items-center gap-3">
            <div className="flex flex-col items-center gap-1 cursor-pointer" onClick={() => setIsUploadPublic(!isUploadPublic)}>
                <div className={`w-10 h-6 rounded-full p-1 transition-colors ${isUploadPublic ? "bg-indigo-600" : "bg-gray-300"}`}>
                <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${isUploadPublic ? "translate-x-4" : "translate-x-0"}`} />
                </div>
                <span className="text-[10px] font-bold text-gray-500 w-14 text-center leading-tight">{isUploadPublic ? "Herkes" : "Sadece Ben"}</span>
            </div>
            <button onClick={() => fileInputRef.current?.click()} className="flex-1 flex items-center justify-center gap-2 py-4 rounded-2xl text-white font-bold shadow-lg shadow-indigo-200 transition-all active:scale-95 bg-indigo-600 hover:bg-indigo-700">
                <Camera size={22} /><span>Anı Paylaş</span>
            </button>
            <input type="file" multiple ref={fileInputRef} onChange={handleFileUpload} accept="image/*,video/*" className="hidden" />
            </div>
        </div>
      )}

      {/* ALT BAR (Defter Modu) */}
      {activeTab === 'guestbook' && (
          <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 p-3 pb-8 z-40">
              <div className="max-w-md mx-auto flex gap-2 items-center">
                  
                  {isRecording ? (
                      <div className="flex-1 bg-red-50 border border-red-100 rounded-xl px-4 py-3 flex items-center justify-between animate-in slide-in-from-bottom-2">
                           <div className="flex items-center gap-2 text-red-600 font-mono font-bold">
                               <div className="w-2 h-2 bg-red-600 rounded-full animate-pulse"></div>
                               {formatTime(recordingTime)}
                           </div>
                           <button 
                                onClick={cancelRecording}
                                className="text-gray-400 hover:text-gray-600 text-xs font-bold px-2"
                           >
                               İptal
                           </button>
                      </div>
                  ) : (
                       audioBlob ? (
                            <div className="flex-1 bg-indigo-50 border border-indigo-100 rounded-xl px-4 py-3 flex items-center justify-between">
                                <div className="flex items-center gap-2 text-indigo-700 font-bold text-sm">
                                    <Mic size={16} /> Ses Kaydı Hazır ({formatTime(recordingTime)})
                                </div>
                                <button onClick={() => setAudioBlob(null)} className="p-1 hover:bg-white rounded-full"><X size={16} className="text-gray-500"/></button>
                            </div>
                       ) : (
                            <input 
                                type="text" 
                                value={newMessage}
                                onChange={(e) => setNewMessage(e.target.value)}
                                placeholder="Dileklerini yaz..."
                                className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                            />
                       )
                  )}

                  {isRecording ? (
                      <button 
                        onClick={stopRecording} 
                        className="bg-red-600 text-white p-3 rounded-xl hover:bg-red-700 transition-colors shadow-lg shadow-red-200"
                      >
                          <Square size={20} fill="currentColor" />
                      </button>
                  ) : (
                       (newMessage.trim() || audioBlob) ? (
                            <button 
                                onClick={handleSendMessage}
                                disabled={isSendingMessage}
                                className="bg-indigo-600 text-white p-3 rounded-xl hover:bg-indigo-700 disabled:opacity-50 transition-colors shadow-lg shadow-indigo-200"
                            >
                                {isSendingMessage ? <Loader2 className="animate-spin" size={20} /> : <Send size={20} />}
                            </button>
                       ) : (
                            <button 
                                onClick={startRecording}
                                className="bg-gray-100 text-gray-600 hover:bg-indigo-100 hover:text-indigo-600 p-3 rounded-xl transition-colors"
                            >
                                <Mic size={20} />
                            </button>
                       )
                  )}
              </div>
          </div>
      )}

      {/* YÜKLEME MODALI */}
      {isUploading && (
        <div className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-white animate-in fade-in">
             <div className="w-full max-w-xs bg-white/10 p-6 rounded-2xl border border-white/20 text-center">
                 <Loader2 className="animate-spin mx-auto mb-4 text-indigo-400" size={48} />
                 <h3 className="text-xl font-bold mb-2">Yükleniyor...</h3>
                 <p className="text-sm text-white/70 mb-4 truncate">{currentFileName}</p>
                 <div className="w-full bg-white/10 rounded-full h-3 overflow-hidden">
                     <div className="bg-indigo-500 h-full transition-all duration-300 ease-out" style={{ width: `${uploadProgress}%` }}/>
                 </div>
                 <p className="text-xs text-right mt-1 text-white/50">%{uploadProgress}</p>
             </div>
             <p className="mt-8 text-sm text-white/50 animate-pulse">Lütfen sayfayı kapatmayın...</p>
        </div>
      )}

      {/* HATA MODALI */}
      {errorMessage && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in">
            <div className="bg-white rounded-2xl p-6 max-w-sm w-full text-center shadow-2xl scale-100 animate-in zoom-in-95 duration-200">
                <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <AlertCircle className="text-red-600" size={24} />
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">Ops! Bir Sorun Var</h3>
                <p className="text-gray-600 mb-6 text-sm leading-relaxed">{errorMessage}</p>
                <button 
                    onClick={() => setErrorMessage(null)} 
                    className="w-full py-3 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition shadow-lg shadow-red-200"
                >
                    Tamam
                </button>
            </div>
        </div>
      )}

      {/* MESAJ SİLME ONAY MODALI */}
      {messageToDelete && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in">
            <div className="bg-white rounded-2xl p-6 max-w-sm w-full text-center shadow-2xl scale-100 animate-in zoom-in-95 duration-200">
                <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Trash2 className="text-red-600" size={24} />
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">Emin misin?</h3>
                <p className="text-gray-600 mb-6 text-sm leading-relaxed">Bu notu kalıcı olarak silmek istiyor musun?</p>
                <div className="flex gap-3">
                    <button 
                        onClick={() => setMessageToDelete(null)} 
                        className="flex-1 py-3 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 transition"
                    >
                        Vazgeç
                    </button>
                    <button 
                        onClick={executeDeleteMessage} 
                        className="flex-1 py-3 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition shadow-lg shadow-red-200"
                    >
                        Sil
                    </button>
                </div>
            </div>
        </div>
      )}

      {/* YENİ: MEDYA SİLME ONAY MODALI */}
      {mediaToDelete && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in">
            <div className="bg-white rounded-2xl p-6 max-w-sm w-full text-center shadow-2xl scale-100 animate-in zoom-in-95 duration-200">
                <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Trash2 className="text-red-600" size={24} />
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">Anıyı Sil?</h3>
                <p className="text-gray-600 mb-6 text-sm leading-relaxed">Bu anıyı kalıcı olarak silmek istediğine emin misin?</p>
                <div className="flex gap-3">
                    <button 
                        onClick={() => setMediaToDelete(null)} 
                        className="flex-1 py-3 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 transition"
                    >
                        Vazgeç
                    </button>
                    <button 
                        onClick={executeDeleteMedia} 
                        className="flex-1 py-3 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition shadow-lg shadow-red-200"
                    >
                        Sil
                    </button>
                </div>
            </div>
        </div>
      )}

      {/* LIGHTBOX */}
      {selectedMedia && (
        <div className="fixed inset-0 z-[60] bg-black/95 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200" onClick={() => setSelectedMedia(null)}>
          <button className="absolute top-4 right-4 text-white/70 hover:text-white p-2 z-50"><X size={32} /></button>

          {selectedMedia.deviceId === deviceId && (
            <button onClick={(e) => { e.stopPropagation(); handleDeleteRequest(selectedMedia); }} className="absolute top-4 left-4 text-red-100 hover:text-white bg-red-600/20 hover:bg-red-600/40 p-3 rounded-full backdrop-blur-md transition-all z-50">
              <Trash2 size={20} />
            </button>
          )}

          <div className="relative max-w-5xl max-h-[85vh] w-full flex items-center justify-center" onClick={(e) => e.stopPropagation()}>
            {selectedMedia.type === 'video' ? (
                <video src={selectedMedia.url} className="max-w-full max-h-[85vh] rounded shadow-2xl" controls autoPlay />
            ) : (
                <img src={selectedMedia.url} className="max-w-full max-h-[85vh] object-contain rounded shadow-2xl" />
            )}
          </div>

          <div className="absolute bottom-8 left-0 right-0 text-center pointer-events-none flex flex-col items-center gap-3">
             <div className="pointer-events-auto" onClick={(e) => e.stopPropagation()}>
                <LikeButton item={selectedMedia} />
            </div>
            <div>
                <p className="text-white/90 font-bold text-lg">{selectedMedia.guestName}</p>
                <p className="text-white/50 text-xs mt-1">{new Date(selectedMedia.createdAt?.seconds * 1000).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</p>
            </div>
            {!selectedMedia.isPublic && (
                <div className="flex items-center justify-center gap-1 text-red-300 text-xs mt-1 bg-red-900/30 w-fit mx-auto px-2 py-1 rounded">
                    <Lock size={12} /> Sadece sen görüyorsun
                </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
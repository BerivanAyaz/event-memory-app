"use client";

import { useState, useEffect, useRef, use } from "react";
import { db, storage } from "../../../lib/firebase";
import { 
  collection, 
  addDoc, 
  deleteDoc, // Silme fonksiyonu
  doc,
  serverTimestamp, 
  query, 
  where,
  orderBy, 
  onSnapshot 
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL, deleteObject } from "firebase/storage";

// --- TİP TANIMLAMALARI ---
interface MediaItem {
  id: string;
  url: string;
  guestName: string;
  type: "image" | "video";
  createdAt: any;
  deviceId: string; // Cihazı tanımak için
  isPublic: boolean; // Gizlilik ayarı
}

export default function EventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: eventId } = use(params);

  // --- STATE (DURUM) YÖNETİMİ ---
  // Kullanıcı Bilgileri
  const [guestName, setGuestName] = useState<string>("");
  const [deviceId, setDeviceId] = useState<string>(""); // Benzersiz ID
  
  // Form & KVKK
  const [inputValue, setInputValue] = useState<string>("");
  const [kvkkAccepted, setKvkkAccepted] = useState(false);
  const [showKvkkModal, setShowKvkkModal] = useState(false);

  // Uygulama Durumu
  const [isLoaded, setIsLoaded] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [activeTab, setActiveTab] = useState<"feed" | "mine">("feed"); // Sekme Yönetimi
  
  // Medya Listeleri
  const [feedMedia, setFeedMedia] = useState<MediaItem[]>([]); // Herkesin (Public)
  const [myMedia, setMyMedia] = useState<MediaItem[]>([]);     // Sadece Benimkiler

  // Upload Seçenekleri
  const [isUploadPublic, setIsUploadPublic] = useState(true); // Yüklerken soracağımız ayar
  
  // Lightbox
  const [selectedMedia, setSelectedMedia] = useState<MediaItem | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // --- 1. BAŞLANGIÇ AYARLARI ---
  useEffect(() => {
    // A. Kimlik ve Cihaz ID Kontrolü
    const savedName = localStorage.getItem("guestName");
    let savedDeviceId = localStorage.getItem("deviceId");

    // Eğer cihazın bir ID'si yoksa oluştur (Rastgele bir şifre gibi)
    if (!savedDeviceId) {
      savedDeviceId = crypto.randomUUID(); 
      localStorage.setItem("deviceId", savedDeviceId);
    }
    setDeviceId(savedDeviceId);

    if (savedName) setGuestName(savedName);
    setIsLoaded(true);
  }, []);

  // --- 2. VERİTABANI DİNLEYİCİLERİ ---
  useEffect(() => {
    if (!deviceId) return;

    // SORGULAR:
    
    // A. Genel Akış (Sadece 'isPublic' olanlar)
    const qFeed = query(
      collection(db, "media"), 
      where("eventId", "==", eventId),
      where("isPublic", "==", true),
      orderBy("createdAt", "desc")
    );

    // B. Benimkiler (Benim cihazımdan çıkanlar - Gizli veya Açık hepsi)
    const qMine = query(
      collection(db, "media"), 
      where("eventId", "==", eventId),
      where("deviceId", "==", deviceId),
      orderBy("createdAt", "desc")
    );

    // Dinleyicileri Başlat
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
      // 1. Veritabanından sil
      await deleteDoc(doc(db, "media", item.id));
      
      // 2. Depodan (Storage) silmeye çalış (Opsiyonel, backend rule'a takılabilir ama deneyelim)
      // Dosya adını URL'den çıkarmak biraz karmaşık olabilir, şimdilik sadece DB'den silelim.
      // Ekrandan anında kaybolacaktır.
      
      // Eğer lightbox açıksa kapat
      if (selectedMedia?.id === item.id) setSelectedMedia(null);
      
    } catch (error) {
      console.error("Silme hatası:", error);
      alert("Silinirken bir hata oluştu.");
    }
  };

const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    // 1. Dosya var mı kontrolü
    if (!e.target.files || e.target.files.length === 0) return;

    // 2. Dosyaları standart bir diziye (Array) çeviriyoruz
    const files = Array.from(e.target.files);
    
    setIsUploading(true);

    // 3. ÖNEMLİ: Yükleme başladığı andaki gizlilik tercihini sabitliyoruz.
    // Kullanıcı yükleme sırasında butonu değiştirse bile, bu grup için buradaki değer geçerli olur.
    const currentPrivacy = isUploadPublic; 

    try {
      // 4. Her bir dosya için döngü başlatıyoruz
      for (const file of files) {
        
        // --- Validasyonlar (Her dosya için ayrı ayrı yapılır) ---
        const isVideo = file.type.startsWith("video/");
        const isImage = file.type.startsWith("image/");
        
        // Eğer dosya resim veya video değilse, bu dosyayı atla (continue) diğerine geç
        if (!isImage && !isVideo) {
          alert(`${file.name} desteklenmiyor, atlandı.`);
          continue; 
        }
        
        // Boyut kontrolü (100MB)
        if (file.size > 100 * 1024 * 1024) {
          alert(`${file.name} çok büyük, atlandı.`);
          continue;
        }

        // --- Yükleme İşlemi ---
        const storageRef = ref(storage, `uploads/${eventId}/${deviceId}/${Date.now()}-${file.name}`);
        const snapshot = await uploadBytes(storageRef, file);
        const downloadURL = await getDownloadURL(snapshot.ref);

        await addDoc(collection(db, "media"), {
          eventId: eventId,
          guestName: guestName,
          deviceId: deviceId,
          type: isVideo ? "video" : "image",
          url: downloadURL,
          isPublic: currentPrivacy, // Sabitlediğimiz değeri kullanıyoruz
          createdAt: serverTimestamp(),
        });
      }
      
      // İstersen işlem bitince otomatik "Benimkiler" sekmesine atabilirsin:
      // setActiveTab("mine");

    } catch (error) {
      console.error(error);
      alert("Yükleme sırasında bir hata oluştu.");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  if (!isLoaded) return null;

  // --- EKRAN 1: GİRİŞ & KVKK ---
  if (!guestName) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 px-6">
        <div className="w-full max-w-sm bg-white p-8 rounded-3xl shadow-xl border border-gray-100">
          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold text-gray-900">Hoş Geldiniz</h1>
            <p className="text-sm text-gray-500 mt-2">Devam etmek için isminizi girin.</p>
          </div>
          
          <form onSubmit={handleLogin} className="space-y-6">
            <input
              type="text"
              placeholder="Adınız Soyadınız"
              className="w-full px-4 py-4 rounded-xl bg-gray-50 border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
            />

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
              <div className="text-sm leading-6">
                <label htmlFor="kvkk" className="font-medium text-gray-900">
                  <button type="button" onClick={() => setShowKvkkModal(true)} className="text-indigo-600 hover:underline">
                    KVKK Aydınlatma Metni
                  </button>'ni okudum ve onaylıyorum.
                </label>
              </div>
            </div>

            <button 
              type="submit" 
              disabled={!inputValue.trim() || !kvkkAccepted} 
              className="w-full py-4 bg-black text-white font-bold rounded-xl hover:bg-gray-800 disabled:opacity-50 transition-all"
            >
              Giriş Yap
            </button>
          </form>

          {/* KVKK Modal (Basit) */}
          {showKvkkModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
              <div className="bg-white rounded-2xl p-6 max-w-md w-full max-h-[80vh] overflow-y-auto">
                <h3 className="text-lg font-bold mb-4">Aydınlatma Metni</h3>
                <p className="text-sm text-gray-600 mb-6">
                  Bu uygulama etkinlik süresince anı paylaşımı amacıyla fotoğraf ve videolarınızı işler...
                  (Buraya uzun uzun metin gelecek)
                </p>
                <button onClick={() => setShowKvkkModal(false)} className="w-full py-3 bg-indigo-100 text-indigo-700 font-bold rounded-xl">
                  Kapat
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    );
  }

  // --- EKRAN 2: ANA UYGULAMA ---
  
  // Hangi listeyi göstereceğiz?
  const displayList = activeTab === "feed" ? feedMedia : myMedia;

  return (
    <main className="min-h-screen bg-gray-50 pb-40">
      
      {/* 1. ÜST NAVİGASYON (TABLAR) */}
      <div className="sticky top-0 z-30 bg-white border-b border-gray-200">
        <div className="flex">
          <button 
            onClick={() => setActiveTab("feed")}
            className={`flex-1 py-4 text-sm font-bold text-center border-b-2 transition-colors ${
              activeTab === "feed" ? "border-indigo-600 text-indigo-600" : "border-transparent text-gray-500"
            }`}
          >
            🌍 Anı Akışı
          </button>
          <button 
            onClick={() => setActiveTab("mine")}
            className={`flex-1 py-4 text-sm font-bold text-center border-b-2 transition-colors ${
              activeTab === "mine" ? "border-indigo-600 text-indigo-600" : "border-transparent text-gray-500"
            }`}
          >
            👤 Benimkiler
          </button>
        </div>
      </div>

      {/* 2. MEDYA ALANI */}
      <div className="px-4 py-6">
        {displayList.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center opacity-60">
            <p className="text-gray-500">
              {activeTab === "feed" ? "Henüz kimse bir şey paylaşmadı." : "Henüz bir yüklemen yok."}
            </p>
          </div>
        ) : (
          <div className="columns-2 md:columns-3 gap-4 space-y-4">
            {displayList.map((item) => (
              <div 
                key={item.id} 
                onClick={() => setSelectedMedia(item)} 
                className="break-inside-avoid relative group cursor-pointer rounded-xl overflow-hidden bg-gray-200 shadow-sm"
              >
                {item.type === 'video' ? (
                   <div className="relative">
                     <video src={item.url} className="w-full h-auto object-cover pointer-events-none" autoPlay muted loop playsInline />
                     <div className="absolute top-2 right-2 bg-black/50 p-1.5 rounded-full backdrop-blur-sm">
                        <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
                     </div>
                   </div>
                ) : (
                  <img src={item.url} alt="Memory" className="w-full h-auto object-cover" loading="lazy" />
                )}
                
                {/* Etiketler (İsim veya Gizli İkonu) */}
                <div className="absolute bottom-2 left-2 right-2 flex justify-between items-end">
                  {!item.isPublic && (
                    <span className="bg-black/60 text-white text-[10px] px-2 py-1 rounded-full backdrop-blur-md">
                      🔒 Gizli
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    {/* 3. ALT YÜKLEME PANELİ (GELİŞMİŞ) */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4 pb-8 z-40 shadow-[0_-4px_20px_rgba(0,0,0,0.1)]">
        <div className="max-w-md mx-auto flex items-center gap-4">
          
          {/* Gizlilik Anahtarı */}
          {/* Değişiklik: onClick olayına kontrol ekledik ve opacity ayarı yaptık */}
          <div 
            className={`flex items-center gap-2 transition-opacity ${isUploading ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`} 
            onClick={() => !isUploading && setIsUploadPublic(!isUploadPublic)}
          >
            <div className={`w-12 h-7 rounded-full p-1 transition-colors ${isUploadPublic ? "bg-indigo-600" : "bg-gray-300"}`}>
              <div className={`bg-white w-5 h-5 rounded-full shadow-md transform transition-transform ${isUploadPublic ? "translate-x-5" : "translate-x-0"}`} />
            </div>
            <span className="text-xs font-bold text-gray-600 w-16">
              {isUploadPublic ? "Herkese Açık" : "Sadece Ben"}
            </span>
          </div>

          {/* Yükleme Butonu */}
          <button 
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className={`flex-1 flex items-center justify-center gap-2 py-3.5 rounded-xl text-white font-bold shadow-lg transition-all active:scale-95 ${
              isUploading ? "bg-gray-700 cursor-wait" : "bg-black"
            }`}
          >
            {isUploading ? "Yükleniyor..." : "📸 Fotoğraf / Video Ekle"}
          </button>
          
          {/* Değişiklik: 'multiple' özelliği eklendi */}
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

      {/* 4. LIGHTBOX & SİLME */}
      {selectedMedia && (
        <div className="fixed inset-0 z-50 bg-black/95 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setSelectedMedia(null)}>
          <button className="absolute top-6 right-6 text-white/70 hover:text-white p-2 z-50">
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>

          {/* SİLME BUTONU (Sadece kendi fotoğrafıysa görünür) */}
          {selectedMedia.deviceId === deviceId && (
            <button 
              onClick={(e) => {
                e.stopPropagation();
                handleDelete(selectedMedia);
              }}
              className="absolute top-6 left-6 text-red-400 hover:text-red-300 flex items-center gap-2 bg-black/50 px-3 py-2 rounded-full backdrop-blur-md transition-colors z-50"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
              <span className="text-sm font-bold">Sil</span>
            </button>
          )}

          {selectedMedia.type === 'video' ? (
            <video src={selectedMedia.url} className="max-w-full max-h-[85vh] rounded-lg" controls autoPlay playsInline onClick={(e) => e.stopPropagation()} />
          ) : (
            <img src={selectedMedia.url} className="max-w-full max-h-[85vh] object-contain rounded-lg" onClick={(e) => e.stopPropagation()} />
          )}

          <div className="absolute bottom-24 left-0 right-0 text-center pointer-events-none">
            <p className="text-white/80 font-medium">{selectedMedia.guestName}</p>
            {!selectedMedia.isPublic && <p className="text-red-400 text-xs mt-1">🔒 Sadece sen görüyorsun</p>}
          </div>
        </div>
      )}
    </main>
  );
}
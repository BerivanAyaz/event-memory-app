"use client";

import { useState, useEffect, useRef } from "react";
import { db, storage } from "../lib/firebase";
import { 
  collection, 
  addDoc, 
  serverTimestamp, 
  query, 
  orderBy, 
  onSnapshot 
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";

// --- TİP TANIMLAMALARI ---
interface Photo {
  id: string;
  url: string;
  guestName: string;
  createdAt: any;
}

export default function Home() {
  // --- STATE (DURUM) YÖNETİMİ ---
  const [guestName, setGuestName] = useState<string>("");
  const [inputValue, setInputValue] = useState<string>("");
  const [isLoaded, setIsLoaded] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [photos, setPhotos] = useState<Photo[]>([]);
  
  // Lightbox için seçili fotoğraf (Varsa açılır, null ise kapanır)
  const [selectedPhoto, setSelectedPhoto] = useState<Photo | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // --- BAŞLANGIÇ & VERİ BAĞLANTISI ---
  useEffect(() => {
    // 1. İsim Kontrolü
    const savedName = localStorage.getItem("guestName");
    if (savedName) setGuestName(savedName);
    setIsLoaded(true);

    // 2. Canlı Galeri Bağlantısı (Pinterest Modu)
    const q = query(collection(db, "media"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const photoList = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Photo[];
      setPhotos(photoList);
    });

    return () => unsubscribe();
  }, []);

  // --- İŞLEVLER ---
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim()) return;
    localStorage.setItem("guestName", inputValue);
    setGuestName(inputValue);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];
    
    // Basit doğrulama: Sadece resim
    if (!file.type.startsWith("image/")) {
      alert("Lütfen sadece fotoğraf yükleyin 📸");
      return;
    }

    setIsUploading(true);
    try {
      const storageRef = ref(storage, `uploads/demo-event/${Date.now()}-${file.name}`);
      const snapshot = await uploadBytes(storageRef, file);
      const downloadURL = await getDownloadURL(snapshot.ref);

      await addDoc(collection(db, "media"), {
        eventId: "demo-event",
        guestName: guestName,
        type: "image",
        url: downloadURL,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      console.error(error);
      alert("Yükleme başarısız oldu :(");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  // --- HTML İÇERİĞİ ---
  if (!isLoaded) return null; // Yüklenirken beyaz ekran

  // 1. EKRAN: İSİM GİRİŞİ (Temiz ve Modern)
  if (!guestName) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
        <div className="w-full max-w-sm bg-white p-8 rounded-3xl shadow-xl border border-gray-100 text-center">
          <div className="mx-auto w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center mb-6 text-2xl">
            👋
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Hoş Geldiniz</h1>
          <p className="text-gray-500 mb-8 text-sm">
            Etkinlik anılarını paylaşmak için isminizi girerek başlayın.
          </p>
          
          <form onSubmit={handleLogin} className="space-y-4">
            <input
              type="text"
              placeholder="Adınız Soyadınız"
              className="w-full px-5 py-4 rounded-2xl bg-gray-50 border border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all text-gray-900 placeholder-gray-400 font-medium"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              autoFocus
            />
            <button 
              type="submit" 
              disabled={!inputValue.trim()} 
              className="w-full py-4 bg-black text-white font-bold rounded-2xl hover:bg-gray-800 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-gray-200"
            >
              Giriş Yap
            </button>
          </form>
        </div>
      </main>
    );
  }

  // 2. EKRAN: ANA GALERİ & LIGHTBOX
  return (
    <main className="min-h-screen bg-gray-50 pb-32">
      
      {/* --- HEADER (Üst Bar - Glassmorphism) --- */}
      <div className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-gray-200 px-6 py-4 flex justify-between items-center">
        <div>
          <h2 className="text-lg font-bold text-gray-900 tracking-tight">Anı Duvarı</h2>
          <p className="text-xs text-gray-500 font-medium">{photos.length} Fotoğraf</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-3 py-1.5 rounded-full">
            {guestName}
          </span>
        </div>
      </div>

      {/* --- GİZLİ INPUT --- */}
      <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept="image/*" className="hidden" />

      {/* --- GALERİ (Pinterest / Masonry Layout) --- */}
      <div className="px-4 py-6">
        {photos.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center opacity-60">
            <div className="w-20 h-20 bg-gray-200 rounded-full flex items-center justify-center mb-4 text-3xl grayscale">
              📸
            </div>
            <p className="text-gray-500">Henüz anı paylaşılmadı.<br/>İlk yükleyen sen ol!</p>
          </div>
        ) : (
          // Sütünlu Yapı (Masonry)
          <div className="columns-2 md:columns-3 lg:columns-4 gap-4 space-y-4">
            {photos.map((photo) => (
              <div 
                key={photo.id} 
                onClick={() => setSelectedPhoto(photo)}
                className="break-inside-avoid relative group cursor-zoom-in rounded-xl overflow-hidden bg-gray-200 shadow-sm hover:shadow-md transition-shadow"
              >
                <img 
                  src={photo.url} 
                  alt="Memory" 
                  className="w-full h-auto object-cover"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3">
                  <span className="text-white text-xs font-medium truncate">
                    {photo.guestName}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* --- UPLOAD BUTTON (Floating) --- */}
      <div className="fixed bottom-8 left-0 right-0 px-6 z-20 flex justify-center">
        <button 
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading}
          className={`flex items-center gap-3 px-8 py-4 rounded-full shadow-2xl transition-all active:scale-95 ${
            isUploading 
              ? "bg-gray-800 text-gray-300 cursor-wait" 
              : "bg-black text-white hover:bg-gray-900 hover:-translate-y-1"
          }`}
        >
          {isUploading ? (
            <>
              <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              <span className="font-semibold">Yükleniyor...</span>
            </>
          ) : (
            <>
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <span className="font-bold text-lg">Fotoğraf Ekle</span>
            </>
          )}
        </button>
      </div>

      {/* --- LIGHTBOX (TAM EKRAN MODU) --- */}
      {selectedPhoto && (
        <div 
          className="fixed inset-0 z-50 bg-black/95 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setSelectedPhoto(null)}
        >
          {/* Kapat Butonu */}
          <button className="absolute top-6 right-6 text-white/70 hover:text-white p-2">
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          {/* Büyük Resim */}
          <img 
            src={selectedPhoto.url} 
            alt="Full view" 
            className="max-w-full max-h-[85vh] object-contain rounded-lg shadow-2xl"
            onClick={(e) => e.stopPropagation()} // Resme basınca kapanmasın
          />

          {/* Alt Bilgi */}
          <div className="absolute bottom-8 left-0 right-0 text-center">
            <p className="text-white/80 font-medium text-lg">{selectedPhoto.guestName}</p>
            <p className="text-white/40 text-xs mt-1">
              {/* Tarih formatlama (İsteğe bağlı, şimdilik basit tuttum) */}
              Paylaşılan Anı
            </p>
          </div>
        </div>
      )}

    </main>
  );
}
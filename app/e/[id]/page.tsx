"use client";

import { useState, useEffect, useRef, use } from "react";
import { db, storage } from "../../../lib/firebase"; // Dikkat: Klasör derinleştiği için ../../../ yaptık
import { 
  collection, 
  addDoc, 
  serverTimestamp, 
  query, 
  orderBy, 
  onSnapshot 
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";

interface Photo {
  id: string;
  url: string;
  guestName: string;
  createdAt: any;
}

// Next.js App Router'da params prop'u (Dinamik ID'yi yakalamak için)
export default function EventPage({ params }: { params: Promise<{ id: string }> }) {
  // Next.js 15+ uyumluluğu için params'ı unwrap ediyoruz
  const { id: eventId } = use(params);

  // --- STATE YÖNETİMİ ---
  const [guestName, setGuestName] = useState<string>("");
  const [inputValue, setInputValue] = useState<string>("");
  const [isLoaded, setIsLoaded] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [selectedPhoto, setSelectedPhoto] = useState<Photo | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // --- BAŞLANGIÇ ---
  useEffect(() => {
    const savedName = localStorage.getItem("guestName");
    if (savedName) setGuestName(savedName);
    setIsLoaded(true);

    // DİKKAT: Şimdilik veritabanından 'hepsini' çekiyoruz.
    // İleride buraya .where("eventId", "==", eventId) filtresi ekleyeceğiz.
    const q = query(collection(db, "media"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const photoList = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Photo[];
      setPhotos(photoList);
    });

    return () => unsubscribe();
  }, [eventId]); // eventId değişirse tekrar çalış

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
    
    if (!file.type.startsWith("image/")) {
      alert("Lütfen sadece fotoğraf yükleyin 📸");
      return;
    }

    setIsUploading(true);
    try {
      // DİKKAT: Klasör yolunu URL'den gelen ID'ye göre dinamik yaptık!
      const storageRef = ref(storage, `uploads/${eventId}/${Date.now()}-${file.name}`);
      const snapshot = await uploadBytes(storageRef, file);
      const downloadURL = await getDownloadURL(snapshot.ref);

      await addDoc(collection(db, "media"), {
        eventId: eventId, // DİNAMİK ID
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

  if (!isLoaded) return null;

  // --- 1. EKRAN: GİRİŞ ---
  if (!guestName) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
        <div className="w-full max-w-sm bg-white p-8 rounded-3xl shadow-xl border border-gray-100 text-center">
          <div className="mx-auto w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center mb-6 text-2xl">👋</div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Hoş Geldiniz</h1>
          <p className="text-gray-500 mb-8 text-sm">Etkinlik: <span className="font-bold text-indigo-600">{eventId}</span></p>
          <form onSubmit={handleLogin} className="space-y-4">
            <input
              type="text"
              placeholder="Adınız Soyadınız"
              className="w-full px-5 py-4 rounded-2xl bg-gray-50 border border-gray-200 focus:border-indigo-500 outline-none text-gray-900"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
            />
            <button type="submit" disabled={!inputValue.trim()} className="w-full py-4 bg-black text-white font-bold rounded-2xl hover:bg-gray-800 transition-all disabled:opacity-50">
              Giriş Yap
            </button>
          </form>
        </div>
      </main>
    );
  }

  // --- 2. EKRAN: GALERİ ---
  return (
    <main className="min-h-screen bg-gray-50 pb-32">
      {/* Header */}
      <div className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-gray-200 px-6 py-4 flex justify-between items-center">
        <div>
          <h2 className="text-lg font-bold text-gray-900 tracking-tight">Anı Duvarı</h2>
          <p className="text-xs text-gray-500 font-medium">{eventId}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-3 py-1.5 rounded-full">{guestName}</span>
        </div>
      </div>

      <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept="image/*" className="hidden" />

      {/* Masonry Grid */}
      <div className="px-4 py-6">
        {photos.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center opacity-60">
            <p className="text-gray-500">Henüz anı paylaşılmadı.</p>
          </div>
        ) : (
          <div className="columns-2 md:columns-3 lg:columns-4 gap-4 space-y-4">
            {photos.map((photo) => (
              <div key={photo.id} onClick={() => setSelectedPhoto(photo)} className="break-inside-avoid relative group cursor-zoom-in rounded-xl overflow-hidden bg-gray-200">
                <img src={photo.url} alt="Memory" className="w-full h-auto object-cover" loading="lazy"/>
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3">
                  <span className="text-white text-xs font-medium truncate">{photo.guestName}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Upload Button */}
      <div className="fixed bottom-8 left-0 right-0 px-6 z-20 flex justify-center">
        <button 
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading}
          className={`flex items-center gap-3 px-8 py-4 rounded-full shadow-2xl transition-all active:scale-95 ${isUploading ? "bg-gray-800 text-gray-300" : "bg-black text-white hover:bg-gray-900"}`}
        >
          {isUploading ? <span>Yükleniyor...</span> : <span className="font-bold text-lg">📸 Fotoğraf Ekle</span>}
        </button>
      </div>

      {/* Lightbox */}
      {selectedPhoto && (
        <div className="fixed inset-0 z-50 bg-black/95 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setSelectedPhoto(null)}>
          <img src={selectedPhoto.url} className="max-w-full max-h-[85vh] object-contain rounded-lg" />
        </div>
      )}
    </main>
  );
}
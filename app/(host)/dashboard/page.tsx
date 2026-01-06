"use client";
import React, { useState, useEffect } from 'react';
import { 
  Share2, Download, Trash2, MonitorPlay, Settings, 
  Camera, Users, Loader2, Plus, Lock, X, Play, Maximize2 
} from 'lucide-react';
import QRCode from "react-qr-code"; 
import { onAuthStateChanged } from "firebase/auth";
import { 
  collection, query, where, getDocs, 
  addDoc, serverTimestamp, onSnapshot, orderBy, doc, deleteDoc 
} from "firebase/firestore";
import { useRouter } from 'next/navigation';
import { auth, db } from "@/lib/firebase"; 

// --- ZIP İÇİN GEREKLİ KÜTÜPHANELER ---
import JSZip from 'jszip';
import { saveAs } from 'file-saver';

export default function Dashboard() {
  const router = useRouter();
  
  // --- STATE ---
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [eventData, setEventData] = useState<any>(null);
  const [photos, setPhotos] = useState<any[]>([]);
  
  // İndirme Durumu
  const [isDownloading, setIsDownloading] = useState(false);

  // Lightbox State
  const [selectedPhoto, setSelectedPhoto] = useState<any>(null);

  // Form State
  const [newEventName, setNewEventName] = useState("");
  const [newEventType, setNewEventType] = useState("wedding");
  const [isCreating, setIsCreating] = useState(false);

  // 1. KULLANICI VE ETKİNLİK KONTROLÜ
  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        
        const q = query(collection(db, "events"), where("ownerId", "==", currentUser.uid));
        
        try {
            const querySnapshot = await getDocs(q);
            if (!querySnapshot.empty) {
                const docData = querySnapshot.docs[0].data();
                const eventId = querySnapshot.docs[0].id;
                setEventData({ id: eventId, ...docData });

                const mediaQuery = query(
                    collection(db, "media"), 
                    where("eventId", "==", eventId), 
                    orderBy("createdAt", "desc")
                );

                onSnapshot(mediaQuery, (snapshot) => {
                    const fetchedPhotos = snapshot.docs.map(doc => ({
                        id: doc.id,
                        ...doc.data()
                    }));
                    setPhotos(fetchedPhotos);
                });
            }
        } catch (error) {
            console.error("Veri hatası:", error);
        }
      } else {
        router.push("/login");
      }
      setLoading(false);
    });

    return () => unsubscribeAuth();
  }, [router]);

  // YENİ ETKİNLİK OLUŞTURMA
  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEventName) return;
    setIsCreating(true);

    try {
      const newEvent = {
        eventName: newEventName,
        eventType: newEventType,
        ownerId: user.uid,
        tier: "free",
        createdAt: serverTimestamp(),
        slug: newEventName.toLowerCase().replace(/ /g, "-").replace(/[^\w-]+/g, "")
      };

      const docRef = await addDoc(collection(db, "events"), newEvent);
      setEventData({ id: docRef.id, ...newEvent });
    } catch (error) {
      console.error(error);
      alert("Hata oluştu.");
    } finally {
      setIsCreating(false);
    }
  };

  // FOTOĞRAF SİLME
  const handleDeletePhoto = async (photoId: string) => {
      if(!confirm("Bu fotoğrafı silmek istediğine emin misin?")) return;
      
      try {
          await deleteDoc(doc(db, "media", photoId));
          if (selectedPhoto?.id === photoId) setSelectedPhoto(null);
      } catch (error) {
          console.error("Silme hatası:", error);
          alert("Silinemedi.");
      }
  }

  // --- YENİ: ZIP İNDİRME FONKSİYONU ---
  const handleDownloadZip = async () => {
    if (photos.length === 0) return alert("İndirilecek anı yok.");
    
    setIsDownloading(true);
    const zip = new JSZip();
    const folder = zip.folder(`${eventData.eventName.replace(/ /g, "_")}_Ani_Arsivi`); // Klasör adı

    try {
        // Tüm fotoğrafları döngüyle indir ve zip'e ekle
        const promises = photos.map(async (photo) => {
            try {
                // Dosyayı çek (Fetch)
                const response = await fetch(photo.url);
                const blob = await response.blob();
                
                // Dosya uzantısını belirle
                const ext = photo.type === 'video' ? 'mp4' : 'jpg'; 
                // Dosya adı: MisafirAdi_ID.jpg
                const filename = `${photo.guestName.replace(/ /g, "_")}_${photo.id.substring(0,5)}.${ext}`;
                
                if (folder) folder.file(filename, blob);
            } catch (err) {
                console.error("Dosya indirilemedi:", photo.url);
            }
        });

        // Hepsinin bitmesini bekle
        await Promise.all(promises);

        // ZIP oluştur ve kaydet
        const content = await zip.generateAsync({ type: "blob" });
        saveAs(content, `${eventData.eventName}_Arsiv.zip`);

    } catch (error) {
        console.error("Zip Hatası:", error);
        alert("Arşiv oluşturulurken bir hata oluştu.");
    } finally {
        setIsDownloading(false);
    }
  };


  if (loading) return <div className="h-screen flex items-center justify-center"><Loader2 className="animate-spin text-indigo-600"/></div>;

  // DURUM A: ETKİNLİK OLUŞTURMA
  if (!eventData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8">
            <h1 className="text-2xl font-bold mb-6 text-center text-gray-900">Etkinlik Oluştur</h1>
            <form onSubmit={handleCreateEvent} className="space-y-4">
                <input 
                    type="text" placeholder="Etkinlik Adı (Örn: Ayşe & Ali)" 
                    className="w-full p-3 border rounded-xl"
                    value={newEventName} onChange={e => setNewEventName(e.target.value)} required 
                />
                <select 
                    className="w-full p-3 border rounded-xl bg-white"
                    value={newEventType} onChange={e => setNewEventType(e.target.value)}
                >
                    <option value="wedding">💍 Düğün</option>
                    <option value="birthday">🎂 Doğum Günü</option>
                    <option value="corporate">💼 Kurumsal</option>
                </select>
                <button disabled={isCreating} className="w-full bg-indigo-600 text-white py-3 rounded-xl font-bold">
                    {isCreating ? "Oluşturuluyor..." : "Başla"}
                </button>
            </form>
        </div>
      </div>
    );
  }

  // DURUM B: DASHBOARD
  return (
    <div className="min-h-screen bg-gray-50 text-gray-800 pb-20">
      
      {/* HEADER */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-30 px-6 py-4 flex items-center justify-between shadow-sm">
        <div>
          <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider bg-indigo-50 px-2 py-0.5 rounded-full">
            {eventData.eventType === 'wedding' ? 'DÜĞÜN' : eventData.eventType?.toUpperCase()}
          </span>
          <h1 className="text-xl font-bold text-gray-900 mt-1">{eventData.eventName}</h1>
        </div>
        <div className="flex items-center gap-3">
            <span className={`text-xs font-bold px-2 py-0.5 rounded ${eventData.tier === 'ultimate' ? 'bg-orange-100 text-orange-600' : 'bg-gray-100 text-gray-600'}`}>
                {eventData.tier?.toUpperCase()}
            </span>
            <button className="p-2 hover:bg-gray-100 rounded-full text-gray-600"><Settings size={20}/></button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-4 md:p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* SOL BLOK */}
        <section className="space-y-4">
            <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="bg-green-100 p-2.5 rounded-full text-green-600"><Users size={20} /></div>
                    <div><p className="text-sm text-gray-500">Misafir</p><p className="text-2xl font-bold">--</p></div>
                </div>
                <div className="h-10 w-px bg-gray-100"></div>
                <div className="flex items-center gap-3">
                    <div className="bg-indigo-100 p-2.5 rounded-full text-indigo-600"><Camera size={20} /></div>
                    <div><p className="text-sm text-gray-500">Fotoğraf</p><p className="text-2xl font-bold">{photos.length}</p></div>
                </div>
            </div>

            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm text-center">
                <h3 className="font-semibold text-gray-800 mb-4">Davet QR Kodu</h3>
                <div className="bg-white p-3 border-2 border-dashed border-indigo-200 rounded-xl inline-block mb-4">
                    <QRCode value={`https://memoria.app/e/${eventData.id}`} size={140} />
                </div>
                <div className="grid grid-cols-2 gap-2">
                    <button className="flex items-center justify-center gap-2 bg-gray-50 hover:bg-gray-100 py-2.5 rounded-lg text-sm font-medium transition text-gray-700 border border-gray-200">
                        <Share2 size={16} /> Link
                    </button>
                    {/* İNDİR BUTONU (GÜNCELLENDİ) */}
                    <button 
                        onClick={handleDownloadZip}
                        disabled={isDownloading || photos.length === 0}
                        className="flex items-center justify-center gap-2 bg-gray-50 hover:bg-gray-100 py-2.5 rounded-lg text-sm font-medium transition text-gray-700 border border-gray-200 disabled:opacity-50 disabled:cursor-wait"
                    >
                        {isDownloading ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
                        {isDownloading ? "Hazırlanıyor..." : "İndir"}
                    </button>
                </div>
            </div>

             <div className={`p-5 rounded-xl border transition-all ${eventData.tier === 'ultimate' ? 'bg-gradient-to-br from-indigo-600 to-violet-700 text-white shadow-lg shadow-indigo-200' : 'bg-gray-50 border-gray-200'}`}>
                <div className="flex items-start justify-between mb-4">
                    <div>
                        <h3 className="font-bold flex items-center gap-2 text-lg">
                            <MonitorPlay size={22} /> Canlı Duvar
                        </h3>
                        <p className={`text-xs mt-1 leading-relaxed ${eventData.tier === 'ultimate' ? 'text-indigo-100' : 'text-gray-500'}`}>
                           TV modu.
                        </p>
                    </div>
                    {eventData.tier !== 'ultimate' && <Lock className="text-gray-400" size={18} />}
                </div>
                <button 
                    disabled={eventData.tier !== 'ultimate'} 
                    className={`w-full py-3 rounded-lg text-sm font-bold transition-all ${eventData.tier === 'ultimate' ? 'bg-white text-indigo-600 hover:bg-indigo-50' : 'bg-gray-200 text-gray-400 cursor-not-allowed'}`}
                >
                   {eventData.tier === 'ultimate' ? 'Yayını Başlat' : 'Paketi Yükselt'}
                </button>
            </div>
        </section>

        {/* SAĞ BLOK: FOTOĞRAF AKIŞI */}
        <section className="lg:col-span-2">
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm h-full flex flex-col">
                <div className="p-4 border-b border-gray-100 flex items-center justify-between sticky top-0 bg-white z-10 rounded-t-xl">
                    <h3 className="font-semibold text-gray-800 flex items-center gap-2">
                        <Camera size={18} className="text-gray-400"/> Fotoğraf Akışı
                    </h3>
                    <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-md">{photos.length} Medya</span>
                </div>

                <div className="p-4 flex-grow">
                    {photos.length === 0 ? (
                        <div className="h-64 flex flex-col items-center justify-center text-center opacity-50">
                            <Camera size={48} className="text-gray-300 mb-3" />
                            <p className="text-gray-500 font-medium">Henüz fotoğraf yok</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                            {photos.map((photo) => (
                                <div 
                                    key={photo.id} 
                                    onClick={() => setSelectedPhoto(photo)}
                                    className="group relative aspect-square bg-gray-100 rounded-lg overflow-hidden shadow-sm hover:shadow-md transition-all cursor-zoom-in"
                                >
                                    {photo.type === 'video' ? (
                                        <div className="w-full h-full relative">
                                            <video src={photo.url} className="w-full h-full object-cover" />
                                            <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                                                <Play size={24} className="text-white opacity-80" />
                                            </div>
                                        </div>
                                    ) : (
                                        <img src={photo.url} loading="lazy" className="w-full h-full object-cover" />
                                    )}

                                    {/* Gizlilik İkonu */}
                                    <div className="absolute top-2 left-2">
                                        {!photo.isPublic && (
                                            <span className="bg-black/60 backdrop-blur text-white text-[10px] px-1.5 py-0.5 rounded flex items-center gap-1">
                                                <Lock size={10} /> Gizli
                                            </span>
                                        )}
                                    </div>

                                    {/* Silme Butonu */}
                                    <button 
                                        onClick={(e) => {
                                            e.stopPropagation(); 
                                            handleDeletePhoto(photo.id);
                                        }}
                                        className="absolute top-2 right-2 bg-white/90 text-gray-400 hover:text-red-500 p-1.5 rounded-full opacity-0 group-hover:opacity-100 transition-all hover:bg-red-50 hover:scale-105 z-10 shadow-sm"
                                        title="Sil"
                                    >
                                        <Trash2 size={16} />
                                    </button>

                                    {/* İsim Etiketi */}
                                    <div className="absolute bottom-0 left-0 right-0 p-2 bg-gradient-to-t from-black/60 to-transparent pt-6 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <p className="text-white text-xs font-medium truncate">{photo.guestName}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </section>

      </main>

      {/* LIGHTBOX */}
      {selectedPhoto && (
        <div className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200" onClick={() => setSelectedPhoto(null)}>
            <button className="absolute top-4 right-4 text-white/50 hover:text-white p-2 transition-colors z-50">
                <X size={32} />
            </button>
            <button 
                onClick={(e) => {
                    e.stopPropagation();
                    handleDeletePhoto(selectedPhoto.id);
                }}
                className="absolute top-4 left-4 flex items-center gap-2 bg-red-500/10 text-red-400 hover:bg-red-600 hover:text-white px-4 py-2 rounded-full transition-all border border-red-500/20 z-50"
            >
                <Trash2 size={18} /> <span className="text-sm font-medium">Sil</span>
            </button>
            <div className="relative max-w-5xl max-h-[85vh] w-full flex items-center justify-center" onClick={(e) => e.stopPropagation()}>
                {selectedPhoto.type === 'video' ? (
                    <video src={selectedPhoto.url} className="max-w-full max-h-[85vh] rounded shadow-2xl" controls autoPlay />
                ) : (
                    <img src={selectedPhoto.url} className="max-w-full max-h-[85vh] object-contain rounded shadow-2xl" />
                )}
            </div>
            <div className="absolute bottom-8 text-center pointer-events-none">
                <h3 className="text-white text-lg font-bold">{selectedPhoto.guestName}</h3>
                <p className="text-white/40 text-sm mt-1">
                    {selectedPhoto.createdAt?.seconds 
                        ? new Date(selectedPhoto.createdAt.seconds * 1000).toLocaleString('tr-TR') 
                        : "Tarih yok"}
                </p>
            </div>
        </div>
      )}

    </div>
  );
}
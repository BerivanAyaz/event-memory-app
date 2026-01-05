"use client";
import React, { useState, useEffect } from 'react';
import { 
  Share2, Download, Trash2, MonitorPlay, Settings, 
  Camera, MoreVertical, Users, Loader2, Plus 
} from 'lucide-react';
import QRCode from "react-qr-code"; 
import { onAuthStateChanged } from "firebase/auth";
import { 
  collection, query, where, getDocs, 
  addDoc, serverTimestamp 
} from "firebase/firestore";
import { useRouter } from 'next/navigation';

// DÜZELTME BURADA: 
// Firebase'i "getApp" ile çağırmak yerine, senin zaten kurduğun 
// merkezi dosyadan (lib/firebase) import ediyoruz.
import { auth, db } from "@/lib/firebase"; 

export default function Dashboard() {
  const router = useRouter();
  
  // --- STATE YÖNETİMİ ---
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [eventData, setEventData] = useState<any>(null); // Mevcut etkinlik verisi
  const [photos, setPhotos] = useState<any[]>([]); // Fotoğraflar

  // Yeni Etkinlik Formu State'leri
  const [newEventName, setNewEventName] = useState("");
  const [newEventType, setNewEventType] = useState("wedding"); // Varsayılan: Düğün
  const [isCreating, setIsCreating] = useState(false);

  // 1. Kullanıcıyı ve Etkinliğini Kontrol Et
  useEffect(() => {
    // auth nesnesini artık yukarıdan import ettik, direkt kullanabiliriz.
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        // Kullanıcının etkinliği var mı veritabanından sor
        const q = query(collection(db, "events"), where("ownerId", "==", currentUser.uid));
        
        try {
            const querySnapshot = await getDocs(q);
            
            if (!querySnapshot.empty) {
            // Etkinliği varsa state'e at (İlk etkinliği alıyoruz şimdilik)
            const docData = querySnapshot.docs[0].data();
            setEventData({ id: querySnapshot.docs[0].id, ...docData });
            }
        } catch (error) {
            console.error("Veri çekme hatası:", error);
        }
      } else {
        // Giriş yapmamışsa login'e at
        router.push("/login");
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, [router]);

  // 2. Yeni Etkinlik Oluşturma Fonksiyonu
  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEventName) return;
    setIsCreating(true);

    try {
      // Proje dokümanına uygun yeni veri modeli + EventType
      const newEvent = {
        eventName: newEventName,
        eventType: newEventType, // Düğün, Nişan vb. seçimi
        ownerId: user.uid,
        tier: "free", 
        createdAt: serverTimestamp(),
        // URL dostu slug (örn: ali-ve-ayse)
        slug: newEventName.toLowerCase().replace(/ /g, "-").replace(/[^\w-]+/g, "") 
      };

      const docRef = await addDoc(collection(db, "events"), newEvent);
      
      // State'i güncelle ki ekran değişsin
      setEventData({ id: docRef.id, ...newEvent });
      
    } catch (error) {
      console.error("Etkinlik oluşturulurken hata:", error);
      alert("Bir hata oluştu: " + error);
    } finally {
      setIsCreating(false);
    }
  };

  // --- EKRAN 1: YÜKLENİYOR ---
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="animate-spin text-indigo-600" size={48} />
      </div>
    );
  }

  // --- EKRAN 2: ETKİNLİK YOKSA (OLUŞTURMA FORMU) ---
  if (!eventData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8">
          <div className="text-center mb-6">
            <div className="bg-indigo-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <Plus className="text-indigo-600" size={32} />
            </div>
            <h1 className="text-2xl font-bold text-gray-900">İlk Etkinliğini Oluştur</h1>
            <p className="text-gray-500 mt-2">Düğün, nişan veya partin için dijital bir arşiv başlat.</p>
          </div>

          <form onSubmit={handleCreateEvent} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Etkinlik Adı</label>
              <input 
                type="text" 
                placeholder="Örn: Berivan & Ali" 
                value={newEventName}
                onChange={(e) => setNewEventName(e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none text-gray-900"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Etkinlik Türü</label>
              <div className="relative">
                <select 
                    value={newEventType}
                    onChange={(e) => setNewEventType(e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white text-gray-900 appearance-none"
                >
                    <option value="wedding">💍 Düğün</option>
                    <option value="engagement">💍 Nişan</option>
                    <option value="henna">💃 Kına Gecesi</option>
                    <option value="birthday">🎂 Doğum Günü</option>
                    <option value="corporate">💼 Kurumsal</option>
                    <option value="other">🎉 Diğer</option>
                </select>
                {/* Ok ikonu */}
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-700">
                    <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
                </div>
              </div>
            </div>

            <button 
              type="submit" 
              disabled={isCreating}
              className="w-full bg-indigo-600 text-white py-3 rounded-xl font-bold hover:bg-indigo-700 transition disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isCreating ? <Loader2 className="animate-spin" /> : "Başla"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // --- EKRAN 3: ETKİNLİK VARSA (DASHBOARD) ---
  return (
    <div className="min-h-screen bg-gray-50 text-gray-800 pb-20">
      
      {/* HEADER */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-30 px-4 py-3 flex items-center justify-between shadow-sm">
        <div className="flex flex-col">
          <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider bg-indigo-50 px-2 py-0.5 rounded-full w-fit mb-0.5">
            {eventData.eventType === 'wedding' ? 'DÜĞÜN' : eventData.eventType?.toUpperCase()}
          </span>
          <h1 className="text-lg font-bold leading-none text-gray-900 truncate max-w-[200px]">
            {eventData.eventName}
          </h1>
        </div>
        <div className="flex items-center gap-2">
            <span className={`px-2 py-1 rounded text-xs font-bold ${eventData.tier === 'ultimate' ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-white' : 'bg-gray-200 text-gray-600'}`}>
                {eventData.tier?.toUpperCase()}
            </span>
            <button className="p-2 text-gray-500 hover:bg-gray-100 rounded-full">
                <Settings size={20} />
            </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-4 md:p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* SOL BLOK: İSTATİSTİK & QR */}
        <section className="space-y-4">
            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="bg-green-100 p-2 rounded-full text-green-600"><Users size={20} /></div>
                    <div>
                        <p className="text-sm text-gray-500">Misafir</p>
                        <p className="text-xl font-bold">0</p>
                    </div>
                </div>
                <div className="h-8 w-px bg-gray-200"></div>
                <div className="flex items-center gap-3">
                    <div className="bg-indigo-100 p-2 rounded-full text-indigo-600"><Camera size={20} /></div>
                    <div>
                        <p className="text-sm text-gray-500">Fotoğraf</p>
                        <p className="text-xl font-bold">{photos.length}</p>
                    </div>
                </div>
            </div>

            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm text-center">
                <h3 className="font-semibold text-gray-800 mb-4">Davet QR Kodu</h3>
                <div className="bg-white p-2 border-2 border-indigo-100 rounded-lg inline-block mb-4">
                    <div className="h-40 w-40 mx-auto bg-gray-100 flex items-center justify-center relative">
                        {/* QR KODU ARTIK GERÇEK EVENT ID İLE ÇALIŞIYOR */}
                        <QRCode
                            value={`https://memoria.app/e/${eventData.id}`} 
                            size={160}
                            style={{ height: "auto", maxWidth: "100%", width: "100%" }}
                        />
                    </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                    <button className="flex items-center justify-center gap-2 bg-gray-100 hover:bg-gray-200 py-2.5 rounded-lg text-sm font-medium transition">
                        <Share2 size={16} /> Link
                    </button>
                    <button className="flex items-center justify-center gap-2 bg-gray-100 hover:bg-gray-200 py-2.5 rounded-lg text-sm font-medium transition">
                        <Download size={16} /> İndir
                    </button>
                </div>
            </div>

             {/* Canlı Duvar Butonu */}
             <div className={`p-5 rounded-xl border ${eventData.tier === 'ultimate' ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-gray-100 border-gray-200 text-gray-400'}`}>
                <div className="flex items-start justify-between mb-3">
                    <div>
                        <h3 className="font-bold flex items-center gap-2">
                            <MonitorPlay size={20} /> Canlı Duvar
                        </h3>
                        <p className={`text-xs mt-1 ${eventData.tier === 'ultimate' ? 'text-indigo-200' : 'text-gray-500'}`}>
                           TV modu için paket.
                        </p>
                    </div>
                    {eventData.tier !== 'ultimate' && <i className="fa-solid fa-lock text-gray-400"></i>}
                </div>
                <button disabled={eventData.tier !== 'ultimate'} className="w-full py-2 bg-white/20 rounded text-sm font-bold">
                   Yönet
                </button>
            </div>
        </section>

        {/* SAĞ BLOK: FOTOĞRAFLAR */}
        <section className="lg:col-span-2">
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm min-h-[500px] flex items-center justify-center">
                <div className="text-center">
                     <div className="bg-gray-50 p-4 rounded-full mb-3 inline-block">
                        <Camera size={32} className="text-gray-300" />
                    </div>
                    <p className="text-gray-500">Henüz fotoğraf yok.</p>
                </div>
            </div>
        </section>

      </main>
    </div>
  );
}
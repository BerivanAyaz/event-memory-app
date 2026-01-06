"use client";
import React, { useState, useEffect } from 'react';
import { use } from "react";
// Firebase import yolunu senin projene göre ayarladım
import { db } from "@/lib/firebase"; 
import { doc, getDoc, collection, query, where, orderBy, onSnapshot } from "firebase/firestore";
import QRCode from "react-qr-code"; 
import { Loader2, Lock, Sparkles, Camera, Maximize2, Minimize2, Eye, EyeOff } from 'lucide-react';

export default function LivePage({ params }: { params: Promise<{ id: string }> }) {
  const { id: eventId } = use(params);

  // --- STATE ---
  const [eventData, setEventData] = useState<any>(null);
  const [photos, setPhotos] = useState<any[]>([]);
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  
  // YENİ: Görünüm Ayarları (Varsayılan olarak bar açık gelsin)
  const [showInfoBar, setShowInfoBar] = useState(true); 

  // 1. ETKİNLİK BİLGİSİNİ ÇEK
  useEffect(() => {
    const fetchEvent = async () => {
      try {
        const docRef = doc(db, "events", eventId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setEventData(docSnap.data());
        }
      } catch (error) {
        console.error("Hata:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchEvent();
  }, [eventId]);

  // 2. FOTOĞRAFLARI CANLI DİNLE
  useEffect(() => {
    if (!eventData) return;

    const q = query(
      collection(db, "media"), 
      where("eventId", "==", eventId),
      where("isPublic", "==", true), 
      orderBy("createdAt", "desc")
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedPhotos = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setPhotos(fetchedPhotos);
    });

    return () => unsubscribe();
  }, [eventId, eventData]);

  // 3. SLAYT GEÇİŞİ
  useEffect(() => {
    if (photos.length === 0) return;
    const interval = setInterval(() => {
      setCurrentPhotoIndex((prev) => (prev + 1) % photos.length);
    }, 5000); 
    return () => clearInterval(interval);
  }, [photos]);

  // 4. KLAVYE KISAYOLLARI (YENİ)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // 'H' tuşuna basınca alt barı gizle/göster
      if (e.key === 'h' || e.key === 'H') {
        setShowInfoBar(prev => !prev);
      }
      // 'F' tuşuna basınca tam ekran yap
      if (e.key === 'f' || e.key === 'F') {
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen();
        } else {
          document.exitFullscreen();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);


  // --- EKRANLAR ---

  if (loading) return (
    <div className="h-screen flex items-center justify-center bg-black text-white">
        <Loader2 className="animate-spin" size={48} />
    </div>
  );

  if (!eventData) return <div className="text-white bg-black h-screen p-10">Etkinlik bulunamadı.</div>;

  // PAKET KONTROLÜ
  if (eventData.tier !== 'ultimate') {
    return (
      <div className="min-h-screen bg-gray-900 flex flex-col items-center justify-center p-4 text-center">
        <div className="bg-gray-800 p-8 rounded-3xl max-w-lg shadow-2xl border border-gray-700">
            <div className="w-20 h-20 bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-6">
                <Lock className="text-gray-400" size={40} />
            </div>
            <h1 className="text-3xl font-bold text-white mb-2">Canlı Duvar Kilitli</h1>
            <p className="text-gray-400 mb-8">Bu özellik Ultimate paket gerektirir.</p>
        </div>
      </div>
    );
  }

  // 🎬 THE SHOW
  return (
    <div className="fixed inset-0 bg-black overflow-hidden flex flex-col group">
      
      {/* 1. GİZLİ KONTROL PANELİ (Sağ Üst) */}
      {/* Sadece mouse hareket edince görünür (group-hover) */}
      <div className="absolute top-6 right-6 z-50 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-500">
         <button 
            onClick={() => setShowInfoBar(!showInfoBar)}
            className="bg-black/50 text-white p-3 rounded-full hover:bg-white hover:text-black transition backdrop-blur-md"
            title="Alt Bilgiyi Gizle/Göster (Kısayol: H)"
         >
            {showInfoBar ? <EyeOff size={20} /> : <Eye size={20} />}
         </button>
         <button 
            onClick={() => {
                if (!document.fullscreenElement) document.documentElement.requestFullscreen();
                else document.exitFullscreen();
            }}
            className="bg-black/50 text-white p-3 rounded-full hover:bg-white hover:text-black transition backdrop-blur-md"
            title="Tam Ekran (Kısayol: F)"
         >
            <Maximize2 size={20} />
         </button>
      </div>

      {/* 2. ARKA PLAN */}
      <div className="absolute inset-0 opacity-30 blur-3xl scale-110 transition-all duration-1000 ease-in-out">
        {photos.length > 0 && (
             <img src={photos[currentPhotoIndex]?.url} className="w-full h-full object-cover" />
        )}
      </div>

      {/* 3. ANA SAHNE */}
      {/* Alt bar kapalıysa (showInfoBar=false), resim daha çok yer kaplasın diye 'pb-0' yapıyoruz */}
      <div className={`relative z-10 flex-1 flex items-center justify-center p-6 transition-all duration-500 ${showInfoBar ? 'pb-4' : 'pb-0 h-full'}`}>
        
        {photos.length === 0 ? (
            <div className="text-center text-white/50 animate-pulse">
                <Camera size={64} className="mx-auto mb-4"/>
                <h2 className="text-4xl font-light">İlk fotoğraf bekleniyor...</h2>
            </div>
        ) : (
            <div className={`relative transition-all duration-700 ease-in-out bg-black rounded-3xl overflow-hidden shadow-[0_0_50px_rgba(0,0,0,0.5)] border-4 border-white/10
                ${showInfoBar ? 'h-full max-h-[75vh] aspect-video' : 'h-full max-h-[95vh] w-auto aspect-auto'} 
            `}>
                {photos[currentPhotoIndex]?.type === 'video' ? (
                     <video 
                        src={photos[currentPhotoIndex]?.url} 
                        className="w-full h-full object-contain" 
                        autoPlay muted loop 
                    />
                ) : (
                    <img 
                        src={photos[currentPhotoIndex]?.url} 
                        className="w-full h-full object-contain animate-in fade-in zoom-in duration-1000"
                        key={currentPhotoIndex} 
                    />
                )}
                
                {/* Yükleyen Kişi Bilgisi (Resmin Üzerinde) */}
                <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-black/90 via-black/50 to-transparent">
                    <p className="text-white text-2xl font-bold flex items-center gap-3 drop-shadow-md">
                        <span className="w-10 h-10 bg-indigo-600 rounded-full flex items-center justify-center text-sm shadow-lg border border-white/20">
                            {photos[currentPhotoIndex]?.guestName?.charAt(0)}
                        </span>
                        {photos[currentPhotoIndex]?.guestName}
                    </p>
                </div>
            </div>
        )}
      </div>

      {/* 4. ALT BİLGİ & QR KOD (Açılıp Kapanabilir) */}
      <div className={`relative z-20 bg-white/10 backdrop-blur-xl border-t border-white/10 overflow-hidden transition-all duration-700 ease-[cubic-bezier(0.25,0.8,0.25,1)] ${showInfoBar ? 'max-h-40 opacity-100 translate-y-0' : 'max-h-0 opacity-0 translate-y-10'}`}>
        <div className="p-4 px-10 flex items-center justify-between">
            {/* Sol: Etkinlik Adı */}
            <div>
                <div className="flex items-center gap-2 text-indigo-400 mb-1">
                    <Sparkles size={18} className="animate-pulse" />
                    <span className="text-xs font-bold tracking-widest uppercase">CANLI YAYIN</span>
                </div>
                <h1 className="text-3xl font-bold text-white tracking-tight">{eventData.eventName}</h1>
            </div>

            {/* Sağ: QR Kodu */}
            <div className="flex items-center gap-6">
                <div className="text-right hidden md:block">
                    <p className="text-white font-bold text-lg">Anı Paylaş</p>
                    <p className="text-white/60 text-sm">QR kodu okut, ekranda görün!</p>
                </div>
                <div className="bg-white p-2 rounded-xl shadow-xl shadow-black/20 transform hover:scale-105 transition-transform duration-300">
                    <QRCode value={`https://memoria.app/e/${eventData.id}`} size={80} />
                </div>
            </div>
        </div>
      </div>

    </div>
  );
}
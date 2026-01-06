"use client";
import React, { useState, useEffect } from 'react';
import { use } from "react";
import { db } from "@/lib/firebase"; 
import { doc, getDoc, collection, query, where, orderBy, onSnapshot, limit } from "firebase/firestore"; // limit eklendi
import QRCode from "react-qr-code"; 
import { Loader2, Lock, Sparkles, Camera, Maximize2, Minimize2, Eye, EyeOff, Heart } from 'lucide-react';

export default function LivePage({ params }: { params: Promise<{ id: string }> }) {
  const { id: eventId } = use(params);

  // --- STATE ---
  const [eventData, setEventData] = useState<any>(null);
  
  // Algoritma Havuzları
  const [freshPhotos, setFreshPhotos] = useState<any[]>([]); // Son 10
  const [primePhotos, setPrimePhotos] = useState<any[]>([]); // Top 20 Like
  const [displayPhotos, setDisplayPhotos] = useState<any[]>([]); // Ekranda dönen mix liste

  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  const [loading, setLoading] = useState(true);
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

  // 2. SMART MIX ALGORİTMASI (Canlı Dinleme)
  useEffect(() => {
    if (!eventData) return;

    // A. FRESH POOL (Taze İçerik): Son 10 fotoğraf
    const qFresh = query(
      collection(db, "media"), 
      where("eventId", "==", eventId),
      where("isPublic", "==", true), 
      orderBy("createdAt", "desc"),
      limit(10)
    );

    // B. PRIME POOL (Yıldız İçerik): En çok beğenilen 20 fotoğraf
    // DİKKAT: Bu sorgu Firebase Console'da Index oluşturmanı isteyecek!
    const qPrime = query(
      collection(db, "media"), 
      where("eventId", "==", eventId),
      where("isPublic", "==", true), 
      orderBy("likeCount", "desc"),
      limit(20)
    );

    const unsubFresh = onSnapshot(qFresh, (snapshot) => {
      setFreshPhotos(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    const unsubPrime = onSnapshot(qPrime, (snapshot) => {
      setPrimePhotos(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    return () => {
      unsubFresh();
      unsubPrime();
    };
  }, [eventId, eventData]);

  // 3. HAVUZLARI BİRLEŞTİRME (Merge & Dedupe)
  useEffect(() => {
    if (freshPhotos.length === 0 && primePhotos.length === 0) return;

    // İki listeyi birleştir
    const rawList = [...freshPhotos, ...primePhotos];

    // Tekilleştirme (Aynı fotoğraf hem yeni hem popüler olabilir)
    const uniqueMap = new Map();
    rawList.forEach(item => {
        uniqueMap.set(item.id, item);
    });
    
    // Map'ten diziye çevir
    const mixedList = Array.from(uniqueMap.values());

    // Sıralama: Önce en yeniler görünsün
    mixedList.sort((a: any, b: any) => b.createdAt?.seconds - a.createdAt?.seconds);

    setDisplayPhotos(mixedList);

  }, [freshPhotos, primePhotos]);


  // 4. SLAYT GEÇİŞİ
  useEffect(() => {
    if (displayPhotos.length === 0) return;
    const interval = setInterval(() => {
      setCurrentPhotoIndex((prev) => (prev + 1) % displayPhotos.length);
    }, 5000); 
    return () => clearInterval(interval);
  }, [displayPhotos]);

  // 5. KLAVYE KISAYOLLARI
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'h' || e.key === 'H') setShowInfoBar(prev => !prev);
      if (e.key === 'f' || e.key === 'F') {
        if (!document.fullscreenElement) document.documentElement.requestFullscreen();
        else document.exitFullscreen();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);


  if (loading) return <div className="h-screen flex items-center justify-center bg-black text-white"><Loader2 className="animate-spin" size={48} /></div>;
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

  const activePhoto = displayPhotos[currentPhotoIndex];

  return (
    <div className="fixed inset-0 bg-black overflow-hidden flex flex-col group">
      
      {/* GİZLİ KONTROL PANELİ */}
      <div className="absolute top-6 right-6 z-50 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-500">
         <button onClick={() => setShowInfoBar(!showInfoBar)} className="bg-black/50 text-white p-3 rounded-full hover:bg-white hover:text-black transition backdrop-blur-md">
            {showInfoBar ? <EyeOff size={20} /> : <Eye size={20} />}
         </button>
         <button onClick={() => { if (!document.fullscreenElement) document.documentElement.requestFullscreen(); else document.exitFullscreen(); }} className="bg-black/50 text-white p-3 rounded-full hover:bg-white hover:text-black transition backdrop-blur-md">
            <Maximize2 size={20} />
         </button>
      </div>

      {/* ARKA PLAN */}
      <div className="absolute inset-0 opacity-30 blur-3xl scale-110 transition-all duration-1000 ease-in-out">
        {displayPhotos.length > 0 && <img src={activePhoto?.url} className="w-full h-full object-cover" />}
      </div>

      {/* ANA SAHNE */}
      <div className={`relative z-10 flex-1 flex items-center justify-center p-6 transition-all duration-500 ${showInfoBar ? 'pb-4' : 'pb-0 h-full'}`}>
        
        {displayPhotos.length === 0 ? (
            <div className="text-center text-white/50 animate-pulse">
                <Camera size={64} className="mx-auto mb-4"/>
                <h2 className="text-4xl font-light">İlk fotoğraf bekleniyor...</h2>
            </div>
        ) : (
            <div className={`relative transition-all duration-700 ease-in-out bg-black rounded-3xl overflow-hidden shadow-[0_0_50px_rgba(0,0,0,0.5)] border-4 border-white/10
                ${showInfoBar ? 'h-full max-h-[75vh] aspect-video' : 'h-full max-h-[95vh] w-auto aspect-auto'} 
            `}>
                {activePhoto?.type === 'video' ? (
                     <video src={activePhoto?.url} className="w-full h-full object-contain" autoPlay muted loop />
                ) : (
                    <img src={activePhoto?.url} className="w-full h-full object-contain animate-in fade-in zoom-in duration-1000" key={currentPhotoIndex} />
                )}
                
                {/* YÜKLEYEN & BEĞENİ BİLGİSİ */}
                <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-black/90 via-black/50 to-transparent flex justify-between items-end">
                    
                    {/* Yükleyen */}
                    <p className="text-white text-2xl font-bold flex items-center gap-3 drop-shadow-md">
                        <span className="w-10 h-10 bg-indigo-600 rounded-full flex items-center justify-center text-sm shadow-lg border border-white/20">
                            {activePhoto?.guestName?.charAt(0)}
                        </span>
                        {activePhoto?.guestName}
                    </p>

                    {/* Beğeni Sayısı (Ekranda gösterelim) */}
                    {(activePhoto?.likeCount || 0) > 0 && (
                        <div className="flex items-center gap-2 bg-white/20 backdrop-blur-md px-4 py-2 rounded-full border border-white/10 animate-bounce">
                            <Heart className="fill-red-500 text-red-500" size={24} />
                            <span className="text-white font-bold text-xl">{activePhoto?.likeCount}</span>
                        </div>
                    )}
                </div>
            </div>
        )}
      </div>

      {/* ALT BİLGİ */}
      <div className={`relative z-20 bg-white/10 backdrop-blur-xl border-t border-white/10 overflow-hidden transition-all duration-700 ease-[cubic-bezier(0.25,0.8,0.25,1)] ${showInfoBar ? 'max-h-40 opacity-100 translate-y-0' : 'max-h-0 opacity-0 translate-y-10'}`}>
        <div className="p-4 px-10 flex items-center justify-between">
            <div>
                <div className="flex items-center gap-2 text-indigo-400 mb-1">
                    <Sparkles size={18} className="animate-pulse" />
                    <span className="text-xs font-bold tracking-widest uppercase">CANLI YAYIN</span>
                </div>
                <h1 className="text-3xl font-bold text-white tracking-tight">{eventData.eventName}</h1>
            </div>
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
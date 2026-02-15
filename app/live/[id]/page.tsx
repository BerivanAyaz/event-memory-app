"use client";
import React, { useState, useEffect, useRef } from 'react';
import { use } from "react";
import { db } from "@/lib/firebase"; 
import { doc, getDoc, collection, query, where, orderBy, onSnapshot, limit } from "firebase/firestore";
import QRCode from "react-qr-code"; 
import { Loader2, Lock, Sparkles, Camera, Maximize2, Minimize2, Eye, EyeOff, Heart, Quote, Mic } from 'lucide-react';

export default function LivePage({ params }: { params: Promise<{ id: string }> }) {
  const { id: eventId } = use(params);

  // --- STATE ---
  const [eventData, setEventData] = useState<any>(null);
  
  // Algoritma Havuzları
  const [freshPhotos, setFreshPhotos] = useState<any[]>([]); 
  const [primePhotos, setPrimePhotos] = useState<any[]>([]); 
  const [recentMessages, setRecentMessages] = useState<any[]>([]); 
  
  const [displayList, setDisplayList] = useState<any[]>([]); 

  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showInfoBar, setShowInfoBar] = useState(true); 
  
  // Video Durumu
  const [isVideoReady, setIsVideoReady] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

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

  // 2. SMART MIX ALGORİTMASI
  useEffect(() => {
    if (!eventData) return;

    const qFresh = query(
      collection(db, "media"), 
      where("eventId", "==", eventId),
      where("isPublic", "==", true), 
      orderBy("createdAt", "desc"),
      limit(10)
    );

    const qPrime = query(
      collection(db, "media"), 
      where("eventId", "==", eventId),
      where("isPublic", "==", true), 
      orderBy("likeCount", "desc"),
      limit(20)
    );

    const qMessages = query(
        collection(db, "messages"),
        where("eventId", "==", eventId),
        orderBy("createdAt", "desc"),
        limit(10)
    );

    const unsubFresh = onSnapshot(qFresh, (snapshot) => {
      setFreshPhotos(snapshot.docs.map(doc => ({ id: doc.id, type: doc.data().type || 'image', ...doc.data() })));
    });

    const unsubPrime = onSnapshot(qPrime, (snapshot) => {
      setPrimePhotos(snapshot.docs.map(doc => ({ id: doc.id, type: doc.data().type || 'image', ...doc.data() })));
    });

    const unsubMessages = onSnapshot(qMessages, (snapshot) => {
        setRecentMessages(snapshot.docs.map(doc => ({ 
            id: doc.id, 
            type: doc.data().type || 'text', 
            ...doc.data() 
        })));
    });

    return () => {
      unsubFresh();
      unsubPrime();
      unsubMessages();
    };
  }, [eventId, eventData]);

  // 3. HAVUZLARI BİRLEŞTİRME
  useEffect(() => {
    if (freshPhotos.length === 0 && primePhotos.length === 0 && recentMessages.length === 0) return;

    const rawPhotos = [...freshPhotos, ...primePhotos];
    const uniqueMap = new Map();
    rawPhotos.forEach(item => uniqueMap.set(item.id, item));
    let mixedPhotos = Array.from(uniqueMap.values());
    
    mixedPhotos.sort((a: any, b: any) => b.createdAt?.seconds - a.createdAt?.seconds);

    let finalMix: any[] = [];
    let msgIndex = 0;

    if (mixedPhotos.length === 0) {
        finalMix = [...recentMessages];
    } else {
        mixedPhotos.forEach((photo, index) => {
            finalMix.push(photo);
            if ((index + 1) % 3 === 0 && msgIndex < recentMessages.length) {
                finalMix.push(recentMessages[msgIndex]);
                msgIndex++;
            }
        });
    }

    setDisplayList(finalMix);

  }, [freshPhotos, primePhotos, recentMessages]);


  // 4. SLAYT GEÇİŞİ
  useEffect(() => {
    if (displayList.length === 0) return;
    
    // Video durumu resetlemesi burada değil, 'key' prop'u ile yapılacak.
    
    const currentItem = displayList[currentIndex];
    // Süreler: Mesaj/Ses 8sn, Video 15sn, Foto 5sn
    let duration = 5000;
    if (['message', 'text', 'audio'].includes(currentItem?.type)) duration = 8000;
    if (currentItem?.type === 'video') duration = 15000; 

    const interval = setTimeout(() => {
      setCurrentIndex((prev) => (prev + 1) % displayList.length);
    }, duration); 

    return () => clearTimeout(interval);
  }, [displayList, currentIndex]);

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

  const activeItem = displayList[currentIndex];
  
  // --- PRELOAD MANTIĞI (ÖN YÜKLEME) ---
  const nextIndex = (currentIndex + 1) % displayList.length;
  const nextItem = displayList[nextIndex];

  return (
    <div className="fixed inset-0 bg-black overflow-hidden flex flex-col group font-sans">
      
      {/* GİZLİ PRELOADER (SİHİR BURADA)
          Bir sonraki öğe Video veya Resim ise, şimdiden arka planda indir.
          Böylece sıra ona gelince "Tak" diye açılır.
      */}
      {nextItem?.type === 'video' && (
        <video 
            src={nextItem.url} 
            preload="auto" 
            muted 
            className="hidden" 
            style={{ display: 'none', position: 'absolute', width: 0, height: 0 }} 
        />
      )}
      {(nextItem?.type === 'image') && (
        <img 
            src={nextItem.url} 
            className="hidden" 
            style={{ display: 'none', position: 'absolute', width: 0, height: 0 }}
        />
      )}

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
      <div className="absolute inset-0 transition-all duration-1000 ease-in-out">
        {['message', 'text', 'audio'].includes(activeItem?.type) ? (
            <div className="w-full h-full bg-gradient-to-br from-indigo-900 via-purple-900 to-black animate-pulse" />
        ) : (
            <img 
                src={activeItem?.type === 'video' ? activeItem?.url + '#t=0.5' : activeItem?.url} 
                className="w-full h-full object-cover opacity-30 blur-3xl scale-110" 
            />
        )}
      </div>

      {/* ANA SAHNE */}
      <div className={`relative z-10 flex-1 flex items-center justify-center p-6 transition-all duration-500 ${showInfoBar ? 'pb-4' : 'pb-0 h-full'}`}>
        
        {displayList.length === 0 ? (
            <div className="text-center text-white/50 animate-pulse">
                <Camera size={64} className="mx-auto mb-4"/>
                <h2 className="text-4xl font-light">Anılarınızı bekliyoruz...</h2>
            </div>
        ) : (
            <>
                {/* A. METİN KARTI */}
                {(activeItem?.type === 'message' || activeItem?.type === 'text') && (
                    <div className="relative max-w-4xl w-full bg-white/10 backdrop-blur-xl border border-white/20 p-12 rounded-[3rem] shadow-2xl text-center animate-in zoom-in duration-500 slide-in-from-bottom-10">
                        <Quote size={64} className="text-indigo-400 mx-auto mb-6 opacity-80" />
                        <p className="text-4xl md:text-6xl font-bold text-white leading-tight mb-10 drop-shadow-lg font-serif italic">
                            "{activeItem.text}"
                        </p>
                        <div className="flex items-center justify-center gap-4">
                            <div className="w-16 h-16 bg-gradient-to-tr from-indigo-500 to-purple-500 rounded-full flex items-center justify-center text-2xl font-bold text-white shadow-lg">
                                {activeItem.guestName?.charAt(0)}
                            </div>
                            <div className="text-left">
                                <p className="text-2xl font-bold text-white">{activeItem.guestName}</p>
                                <p className="text-indigo-200 text-sm">Misafir Notu</p>
                            </div>
                        </div>
                    </div>
                )}

                {/* B. SES KARTI (AUDIO) */}
                {activeItem?.type === 'audio' && (
                    <div className="relative max-w-3xl w-full bg-white/10 backdrop-blur-xl border border-white/20 p-16 rounded-[3rem] shadow-2xl text-center animate-in zoom-in duration-500 flex flex-col items-center">
                        <div className="relative mb-10">
                            <div className="absolute inset-0 bg-indigo-500 rounded-full blur-xl opacity-50 animate-pulse"></div>
                            <div className="w-32 h-32 bg-gradient-to-tr from-indigo-600 to-purple-600 rounded-full flex items-center justify-center shadow-2xl relative z-10 border-4 border-white/10">
                                <Mic size={64} className="text-white" />
                            </div>
                        </div>
                        <div className="flex items-center gap-2 h-16 mb-10">
                            {[...Array(10)].map((_, i) => (
                                <div key={i} 
                                    className="w-3 bg-white/80 rounded-full animate-[bounce_1s_infinite]" 
                                    style={{ 
                                        height: `${Math.random() * 100}%`, 
                                        animationDelay: `${i * 0.1}s` 
                                    }} 
                                />
                            ))}
                        </div>
                        <div className="text-center">
                            <p className="text-5xl font-bold text-white mb-2">{activeItem.guestName}</p>
                            <div className="inline-block bg-white/20 px-4 py-1 rounded-full border border-white/10">
                                <p className="text-white/80 text-sm font-medium tracking-wider uppercase flex items-center gap-2">
                                    <Mic size={14} /> Sesli Anı Bıraktı
                                </p>
                            </div>
                        </div>
                    </div>
                )}

                {/* C. FOTOĞRAF & VİDEO */}
                {(activeItem?.type === 'image' || activeItem?.type === 'video') && (
                    <div 
                        // KEY ÖNEMLİ: Her yeni medyada bu div'i yeniden oluştur. 
                        // Böylece içindeki Video State'i (isVideoReady) otomatik sıfırlanır.
                        key={activeItem.id} 
                        className={`relative transition-all duration-700 ease-in-out bg-black rounded-3xl overflow-hidden shadow-[0_0_50px_rgba(0,0,0,0.5)] border-4 border-white/10
                        ${showInfoBar ? 'h-full max-h-[75vh] aspect-video' : 'h-full max-h-[95vh] w-auto aspect-auto'} 
                    `}>
                        {activeItem?.type === 'video' ? (
                            <div className="w-full h-full relative flex items-center justify-center bg-black">
                                
                                {/* 1. Video Oynatıcı */}
                                <video 
                                    ref={videoRef}
                                    src={activeItem?.url} 
                                    className={`w-full h-full object-contain transition-opacity duration-500 ${isVideoReady ? 'opacity-100' : 'opacity-0'}`} 
                                    autoPlay 
                                    muted 
                                    loop 
                                    playsInline
                                    preload="auto" 
                                    onPlaying={() => setIsVideoReady(true)} 
                                />

                                {/* 2. POSTER (Siyah ekran önleyici) */}
                                <img 
                                    src={activeItem?.url + '#t=0.5'}
                                    className={`w-full h-full object-contain absolute inset-0 z-10 transition-opacity duration-300 ${isVideoReady ? 'opacity-0' : 'opacity-100'}`}
                                />

                                {/* 3. Yükleniyor İkonu */}
                                {!isVideoReady && (
                                    <div className="absolute inset-0 flex items-center justify-center z-20">
                                        <Loader2 className="animate-spin text-white/80 drop-shadow-md" size={64} />
                                    </div>
                                )}
                            </div>
                        ) : (
                            <img src={activeItem?.url} className="w-full h-full object-contain animate-in fade-in zoom-in duration-1000" />
                        )}
                        
                        {/* Alt Bilgi */}
                        <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-black/90 via-black/50 to-transparent flex justify-between items-end z-30">
                            <p className="text-white text-2xl font-bold flex items-center gap-3 drop-shadow-md">
                                <span className="w-10 h-10 bg-indigo-600 rounded-full flex items-center justify-center text-sm shadow-lg border border-white/20">
                                    {activeItem?.guestName?.charAt(0)}
                                </span>
                                {activeItem?.guestName}
                            </p>
                            {(activeItem?.likeCount || 0) > 0 && (
                                <div className="flex items-center gap-2 bg-white/20 backdrop-blur-md px-4 py-2 rounded-full border border-white/10 animate-bounce">
                                    <Heart className="fill-red-500 text-red-500" size={24} />
                                    <span className="text-white font-bold text-xl">{activeItem?.likeCount}</span>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </>
        )}
      </div>

      {/* FOOTER */}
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
                    <p className="text-white font-bold text-lg">Anı Paylaş & Not Bırak</p>
                    <p className="text-white/60 text-sm">QR kodu okut, ekranda görün!</p>
                </div>
                <div className="bg-white p-2 rounded-xl shadow-xl shadow-black/20 transform hover:scale-105 transition-transform duration-300">
                    <QRCode value={`https://memtropy.app/e/${eventData.id}`} size={80} />
                </div>
            </div>
        </div>
      </div>
    </div>
  );
}
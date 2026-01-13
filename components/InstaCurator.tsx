"use client";

import { useState, useEffect } from "react";
import { motion, useAnimation, useMotionValue, useTransform, PanInfo, AnimatePresence } from "framer-motion";
import { RefreshCw, Check, Download, Wand2, Lock, Hand, CreditCard, X } from "lucide-react";
import confetti from "canvas-confetti";

interface MediaItem {
  id: string;
  url: string;
  guestName: string;
  type: "image" | "video";
  isPublic: boolean;
}

interface InstaCuratorProps {
  mediaList: MediaItem[];
  primaryColor: string;
  isDarkMode: boolean;
}

export default function InstaCurator({ mediaList, primaryColor, isDarkMode }: InstaCuratorProps) {
  // --- STATE ---
  const [curatorPhotos, setCuratorPhotos] = useState<MediaItem[]>([]);
  const [lockedPhotoIds, setLockedPhotoIds] = useState<string[]>([]);
  const [showResult, setShowResult] = useState(false);
  const [isSpinning, setIsSpinning] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  // --- ANIMATION CONTROLS ---
  const controls = useAnimation();
  const rotation = useMotionValue(0);
  
  // --- EFFECT: 10/10 TAMAMLANDIĞINDA ---
  useEffect(() => {
    if (lockedPhotoIds.length === 10) {
        // 1. Konfeti Patlat
        const duration = 3 * 1000;
        const animationEnd = Date.now() + duration;
        const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 100 };

        const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;

        // Havai fişek efekti
        const interval: any = setInterval(function() {
            const timeLeft = animationEnd - Date.now();

            if (timeLeft <= 0) {
                return clearInterval(interval);
            }

            const particleCount = 50 * (timeLeft / duration);
            confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } });
            confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } });
        }, 250);

        // 2. Modalı Aç (Biraz gecikmeli, konfeti izlensin)
        setTimeout(() => {
            setShowPaymentModal(true);
        }, 1500);
    }
  }, [lockedPhotoIds]);

  // --- LOGIC ---
  const selectRandomPhotos = () => {
    const pool = mediaList.filter(m => m.type === 'image');
    
    // Kilitli olanları koru
    const keptPhotos = curatorPhotos.filter(p => lockedPhotoIds.includes(p.id));
    const slotsNeeded = 10 - keptPhotos.length;

    let availablePool = pool.filter(p => !lockedPhotoIds.includes(p.id));
    
    // Shuffle
    for (let i = availablePool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [availablePool[i], availablePool[j]] = [availablePool[j], availablePool[i]];
    }

    const newSelection = [...keptPhotos, ...availablePool.slice(0, slotsNeeded)];
    setCuratorPhotos(newSelection);
    setShowResult(true);
    setIsSpinning(false);
  };

  const handleDragEnd = (event: any, info: PanInfo) => {
    const imageCount = mediaList.filter(m => m.type === 'image').length;
    if (imageCount < 10) {
        alert("Çarkı çevirmek için en az 10 fotoğraf yüklenmiş olmalı! 📸");
        return;
    }

    const velocity = info.velocity.x;
    
    if (Math.abs(velocity) > 100) {
        setIsSpinning(true);
        const direction = velocity > 0 ? 1 : -1;
        const targetRotation = rotation.get() + (direction * (1080 + Math.random() * 720));

        controls.start({
            rotate: targetRotation,
            transition: { 
                duration: 3, 
                ease: [0.1, 0.25, 0.3, 1]
            }
        }).then(() => {
            selectRandomPhotos();
        });
    }
  };

  const toggleLock = (id: string) => {
    if (lockedPhotoIds.includes(id)) {
      setLockedPhotoIds(prev => prev.filter(item => item !== id));
    } else {
      setLockedPhotoIds(prev => [...prev, id]);
    }
  };

  const resetSpin = () => {
      // Sadece 10 tane kilitli DEĞİLSE döndürsün
      if (lockedPhotoIds.length < 10) {
          setShowResult(false);
      }
  };

  const handlePaymentProcess = () => {
      // BURAYA İLERİDE ÖDEME SİSTEMİ GELECEK
      alert("Ödeme sistemine yönlendiriliyor... (Demo: İndirme başladı)");
      downloadCurated();
      setShowPaymentModal(false);
  };

  const downloadCurated = () => {
        curatorPhotos.forEach(photo => {
            const link = document.createElement('a');
            link.href = photo.url;
            link.target = '_blank';
            link.download = `insta-curator-${photo.id}.jpg`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        });
  };

  // --- RENDER ---
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center pb-24 w-full overflow-hidden relative">
        
        {/* ÇARK EKRANI */}
        {!showResult && (
            <motion.div 
                initial={{ scale: 0.9, opacity: 0 }} 
                animate={{ scale: 1, opacity: 1 }} 
                className="max-w-md w-full px-4 flex flex-col items-center"
            >
                <div className="mb-8 relative cursor-grab active:cursor-grabbing touch-none">
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-4 text-red-500 drop-shadow-lg z-20 text-3xl">▼</div>
                    <motion.div 
                        className="w-72 h-72 rounded-full border-8 relative shadow-2xl overflow-hidden"
                        style={{ 
                            borderColor: primaryColor, 
                            backgroundColor: isDarkMode ? '#222' : '#fff',
                            rotate: rotation,
                            touchAction: "none"
                        }}
                        drag="x" dragElastic={0} dragConstraints={{ left: 0, right: 0 }} dragMomentum={false}
                        animate={controls}
                        onDrag={(e, info) => {
                            const current = rotation.get();
                            rotation.set(current + info.delta.x);
                        }}
                        onDragEnd={handleDragEnd}
                        whileTap={{ scale: 0.98 }}
                    >
                        <div className="absolute inset-0 opacity-20" style={{ background: `conic-gradient(${primaryColor} 0deg 30deg, transparent 30deg 60deg, ${primaryColor} 60deg 90deg, transparent 90deg 120deg, ${primaryColor} 120deg 150deg, transparent 150deg 180deg, ${primaryColor} 180deg 210deg, transparent 210deg 240deg, ${primaryColor} 240deg 270deg, transparent 270deg 300deg, ${primaryColor} 300deg 330deg, transparent 330deg 360deg)` }}></div>
                        {[0, 90, 180, 270].map((deg) => (
                            <div key={deg} className="absolute w-4 h-4 rounded-full bg-white shadow-md border-2 z-10" style={{ top: '50%', left: '50%', borderColor: primaryColor, transform: `translate(-50%, -50%) rotate(${deg}deg) translate(120px) rotate(-${deg}deg)` }} />
                        ))}
                        <div className="absolute inset-4 rounded-full flex items-center justify-center border-4 border-dashed opacity-30 pointer-events-none" style={{ borderColor: primaryColor }}></div>
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none"><Wand2 size={48} style={{ color: primaryColor }} /></div>
                    </motion.div>
                </div>
                <h2 className="text-2xl font-bold mb-2">{isSpinning ? "Şansın Dönüyor..." : "InstaCurator"}</h2>
                <p className="opacity-70 mb-8 text-sm px-8 max-w-xs mx-auto flex items-center justify-center gap-2">
                    {isSpinning ? "En iyi kareler seçiliyor 📸" : <><Hand size={18} className="animate-pulse" /> Çarkı tut ve hızlıca çevir!</>}
                </p>
            </motion.div>
        )}

        {/* SONUÇ EKRANI (GRID) */}
        {showResult && !isSpinning && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="w-full">
                <div className="flex items-center justify-between mb-4 px-2">
                    <div className="text-left">
                        <h3 className="font-bold text-lg">Senin Seçkin</h3>
                        <p className="text-xs opacity-60">{lockedPhotoIds.length}/10 Kilitlendi</p>
                    </div>
                    {/* BUTON 10/10 OLUNCA DEVRE DIŞI KALIR */}
                    <button 
                        onClick={resetSpin} 
                        disabled={lockedPhotoIds.length === 10}
                        className={`text-sm font-bold flex items-center gap-1 px-3 py-2 rounded-lg transition-colors ${lockedPhotoIds.length === 10 ? 'bg-green-500 text-white cursor-default' : 'bg-white/10 hover:bg-white/20'}`}
                    >
                        {lockedPhotoIds.length === 10 ? <><Check size={16}/> Albüm Tamam!</> : <><RefreshCw size={16} /> {lockedPhotoIds.length > 0 ? 'Kalanları Çevir' : 'Tekrar Çevir'}</>}
                    </button>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-24 px-1">
                    {curatorPhotos.map((photo) => {
                        const isLocked = lockedPhotoIds.includes(photo.id);
                        return (
                            <motion.div 
                                key={photo.id} layout
                                className={`relative aspect-square rounded-xl overflow-hidden cursor-pointer group border-2 transition-all ${isLocked ? 'ring-4 ring-green-400 border-transparent scale-95' : 'border-transparent'}`}
                                onClick={() => toggleLock(photo.id)}
                            >
                                <img src={photo.url} className="w-full h-full object-cover" />
                                <div className={`absolute inset-0 flex items-center justify-center bg-black/40 transition-opacity ${isLocked ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                                    {isLocked ? <div className="bg-green-500 text-white p-2 rounded-full shadow-lg scale-110"><Check size={24} strokeWidth={4} /></div> : <div className="bg-white/20 backdrop-blur-md text-white p-2 rounded-full"><Lock size={24} /></div>}
                                </div>
                                {isLocked && <div className="absolute top-2 right-2 bg-green-500 text-white p-1 rounded-full text-[10px]"><Lock size={12} /></div>}
                            </motion.div>
                        )
                    })}
                </div>

                <div className={`fixed bottom-0 left-0 right-0 border-t p-4 z-40 backdrop-blur-xl shadow-[0_-10px_40px_rgba(0,0,0,0.1)] ${isDarkMode ? 'bg-black/80 border-white/10' : 'bg-white/90 border-white/50'}`}>
                    <div className="max-w-md mx-auto flex gap-3">
                        <button onClick={() => { setLockedPhotoIds([]); setShowResult(false); }} className={`flex-1 py-4 font-bold rounded-2xl ${isDarkMode ? 'bg-white/10 text-white' : 'bg-gray-200 text-gray-700'}`}>Vazgeç</button>
                        <button onClick={() => setShowPaymentModal(true)} className="flex-[2] py-4 text-white font-bold text-lg rounded-2xl shadow-xl flex items-center justify-center gap-2" style={{ backgroundColor: primaryColor }}>
                            <Download size={22} /> {lockedPhotoIds.length === 10 ? 'Albümü Al' : 'Seçilenleri Al'}
                        </button>
                    </div>
                </div>
            </motion.div>
        )}

        {/* ÖDEME MODALI (PAYMENT MODAL) */}
        <AnimatePresence>
            {showPaymentModal && (
                <motion.div 
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-4"
                >
                    <motion.div 
                        initial={{ y: 100, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 100, opacity: 0 }}
                        className={`w-full max-w-sm rounded-[2rem] p-6 relative overflow-hidden shadow-2xl ${isDarkMode ? 'bg-[#1a1a1a] text-white border border-white/10' : 'bg-white text-gray-900'}`}
                    >
                        {/* Kapat Butonu */}
                        <button onClick={() => setShowPaymentModal(false)} className="absolute top-4 right-4 p-2 bg-gray-100/10 rounded-full hover:bg-gray-100/20"><X size={20} /></button>
                        
                        <div className="text-center mb-6 mt-2">
                            <div className="w-20 h-20 mx-auto bg-gradient-to-tr from-yellow-300 to-yellow-500 rounded-full flex items-center justify-center mb-4 shadow-lg shadow-yellow-500/30">
                                <Lock size={40} className="text-white" />
                            </div>
                            <h3 className="text-2xl font-bold mb-2">Mükemmel Seçim! 🎉</h3>
                            <p className="opacity-70 text-sm">
                                Seçtiğin bu harika 10 fotoğrafı yüksek kalitede, filigransız ve albüm formatında indirmek üzeresin.
                            </p>
                        </div>

                        <div className={`p-4 rounded-2xl mb-6 flex items-center justify-between ${isDarkMode ? 'bg-white/5' : 'bg-gray-50'}`}>
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-blue-100 text-blue-600 rounded-lg"><CreditCard size={20} /></div>
                                <div className="text-left">
                                    <p className="font-bold text-sm">InstaCurator Albümü</p>
                                    <p className="text-xs opacity-50">10 Adet Dijital Fotoğraf</p>
                                </div>
                            </div>
                            <span className="text-xl font-bold">19.90₺</span>
                        </div>

                        <button 
                            onClick={handlePaymentProcess}
                            className="w-full py-4 rounded-2xl font-bold text-lg text-white shadow-xl hover:scale-105 transition-transform flex items-center justify-center gap-2"
                            style={{ backgroundColor: primaryColor }}
                        >
                            Öde ve İndir
                        </button>
                        
                        <p className="text-[10px] text-center mt-4 opacity-40">
                            Güvenli ödeme altyapısı ile korunmaktadır.
                        </p>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    </div>
  );
}
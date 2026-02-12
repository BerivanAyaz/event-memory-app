"use client";

import { useState, useEffect } from "react";
import { motion, useAnimation, useMotionValue, PanInfo, AnimatePresence } from "framer-motion";
import { RefreshCw, Check, Download, Wand2, Lock, Hand, CreditCard, X, Trash2, RotateCcw, AlertTriangle, Camera } from "lucide-react";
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
  const [showResetModal, setShowResetModal] = useState(false); 
  const [showWarningModal, setShowWarningModal] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false); 

  // --- ANIMATION CONTROLS ---
  const controls = useAnimation();
  const rotation = useMotionValue(0);
  
  // --- 1. SESSION STORAGE - YÜKLEME ---
  useEffect(() => {
    const savedPhotos = sessionStorage.getItem("insta_photos");
    const savedLocks = sessionStorage.getItem("insta_locks");
    const savedShow = sessionStorage.getItem("insta_show");

    if (savedPhotos) setCuratorPhotos(JSON.parse(savedPhotos));
    if (savedLocks) setLockedPhotoIds(JSON.parse(savedLocks));
    if (savedShow) setShowResult(JSON.parse(savedShow));
    
    setIsInitialized(true);
  }, []);

  // --- 2. SESSION STORAGE - KAYDETME ---
  useEffect(() => {
    if (!isInitialized) return;
    
    sessionStorage.setItem("insta_photos", JSON.stringify(curatorPhotos));
    sessionStorage.setItem("insta_locks", JSON.stringify(lockedPhotoIds));
    sessionStorage.setItem("insta_show", JSON.stringify(showResult));
  }, [curatorPhotos, lockedPhotoIds, showResult, isInitialized]);

  // --- EFFECT: 10/10 TAMAMLANDIĞINDA ---
  useEffect(() => {
    if (lockedPhotoIds.length === 10 && showResult) {
        const duration = 3 * 1000;
        const animationEnd = Date.now() + duration;
        const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 100 };
        const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;

        const interval: any = setInterval(function() {
            const timeLeft = animationEnd - Date.now();
            if (timeLeft <= 0) return clearInterval(interval);
            const particleCount = 50 * (timeLeft / duration);
            confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } });
            confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } });
        }, 250);

        setTimeout(() => {
            setShowPaymentModal(true);
        }, 1500);
    }
  }, [lockedPhotoIds.length]); 

  // --- LOGIC ---
  const selectRandomPhotos = () => {
    const pool = mediaList.filter(m => m.type === 'image');
    const keptPhotos = curatorPhotos.filter(p => lockedPhotoIds.includes(p.id));
    const slotsNeeded = 10 - keptPhotos.length;
    let availablePool = pool.filter(p => !lockedPhotoIds.includes(p.id));
    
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
    setShowWarningModal(true);
    return;
}

    const velocity = info.velocity.x;
    if (Math.abs(velocity) > 100) {
        setIsSpinning(true);
        const direction = velocity > 0 ? 1 : -1;
        const targetRotation = rotation.get() + (direction * (1080 + Math.random() * 720));

        controls.start({
            rotate: targetRotation,
            transition: { duration: 3, ease: [0.1, 0.25, 0.3, 1] }
        }).then(() => {
            selectRandomPhotos();
        });
    }
  };

  const toggleLock = (id: string) => {
    if (lockedPhotoIds.includes(id)) {
      setLockedPhotoIds(prev => prev.filter(item => item !== id));
    } else {
      if (lockedPhotoIds.length < 10) {
          setLockedPhotoIds(prev => [...prev, id]);
      }
    }
  };

  const resetSpin = () => {
      if (lockedPhotoIds.length < 10) {
          if (lockedPhotoIds.length === 0 && curatorPhotos.length === 0) {
             setShowResult(false);
          } else {
             setShowResult(false);
          }
      }
  };

  // SIFIRLAMA İŞLEMİNİ YAPAN FONKSİYON (Artık confirm sormuyor, direkt yapıyor)
  const executeReset = () => {
      setLockedPhotoIds([]);
      setCuratorPhotos([]);
      setShowResult(false);
      setShowResetModal(false); // Modalı kapat
      sessionStorage.removeItem("insta_photos");
      sessionStorage.removeItem("insta_locks");
      sessionStorage.removeItem("insta_show");
  };

  const handlePaymentProcess = () => {
      //alert("Ödeme sistemine yönlendiriliyor... (Demo: İndirme başladı)");
     // downloadCurated();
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
  if (!isInitialized) return null;

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center pb-32 w-full overflow-hidden relative">
        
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
                {lockedPhotoIds.length > 0 && (
                    <div className="text-xs opacity-50 font-bold mb-4">
                        {lockedPhotoIds.length} fotoğraf kilitli olarak çeviriyorsun.
                    </div>
                )}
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
                    <div className="flex gap-2">
                        <button 
                            onClick={lockedPhotoIds.length === 10 ? () => setShowPaymentModal(true) : resetSpin} 
                            className={`text-sm font-bold flex items-center gap-1 px-3 py-2 rounded-lg transition-colors shadow-sm ${
                                lockedPhotoIds.length === 10 
                                ? 'bg-green-500 text-white animate-bounce' 
                                : 'bg-white/10 hover:bg-white/20 border border-white/10'
                            }`}
                        >
                            {lockedPhotoIds.length === 10 ? <><Check size={16}/> Albüm Tamam!</> : <><RefreshCw size={16} /> {lockedPhotoIds.length > 0 ? 'Kalanları Çevir' : 'Tekrar Çevir'}</>}
                        </button>
                    </div>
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

                {/* --- ALT BUTON BARI --- */}
                <div className={`fixed bottom-0 left-0 right-0 border-t p-4 z-[60] backdrop-blur-xl shadow-[0_-10px_40px_rgba(0,0,0,0.2)] ${isDarkMode ? 'bg-black/90 border-white/10' : 'bg-white/95 border-white/50'}`}>
                    <div className="max-w-md mx-auto flex gap-3">
                        
                        {/* SENARYO 1: ALBÜM TAMAMLANDI (10/10) */}
                        {lockedPhotoIds.length === 10 ? (
                            <>
                                {/* SOL: YENİDEN BAŞLA (Modalı açar) */}
                                <button 
                                    onClick={() => setShowResetModal(true)} // Direkt fonksiyonu çağırmak yerine modalı açıyoruz
                                    className={`flex-1 py-4 font-bold rounded-2xl flex items-center justify-center gap-2 transition-colors ${isDarkMode ? 'bg-red-500/10 text-red-400 hover:bg-red-500/20' : 'bg-red-50 text-red-600 hover:bg-red-100'}`}
                                >
                                    <RotateCcw size={20} /> <span className="text-sm">Baştan Başla</span>
                                </button>

                                {/* SAĞ: ÖDE VE İNDİR */}
                                <button 
                                    onClick={() => setShowPaymentModal(true)} 
                                    className="flex-[2] py-4 text-white font-bold text-lg rounded-2xl shadow-xl flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-95 transition-all" 
                                    style={{ backgroundColor: primaryColor }}
                                >
                                    <CreditCard size={22} /> Öde ve İndir
                                </button>
                            </>
                        ) : (
                            /* SENARYO 2: HENÜZ BİTMEDİ (Seçim Aşaması) */
                            <>
                                <button onClick={() => { setLockedPhotoIds([]); setShowResult(false); }} className={`flex-1 py-4 font-bold rounded-2xl ${isDarkMode ? 'bg-white/10 text-white' : 'bg-gray-200 text-gray-700'}`}>
                                    Vazgeç
                                </button>
                                <button onClick={() => setShowPaymentModal(true)} className="flex-[2] py-4 text-white font-bold text-lg rounded-2xl shadow-xl flex items-center justify-center gap-2 opacity-50 cursor-not-allowed" disabled style={{ backgroundColor: primaryColor }}>
                                    <Download size={22} /> {lockedPhotoIds.length}/10 Seçildi
                                </button>
                            </>
                        )}

                    </div>
                </div>
            </motion.div>
        )}

        {/* --- YENİ: SIFIRLAMA ONAY MODALI (RESET MODAL) --- */}
        <AnimatePresence>
            {showResetModal && (
                <motion.div 
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    className="fixed inset-0 z-[110] flex items-center justify-center bg-black/80 backdrop-blur-sm p-6"
                >
                    <motion.div 
                        initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
                        className={`w-full max-w-xs rounded-[2rem] p-6 shadow-2xl text-center border ${isDarkMode ? 'bg-[#1a1a1a] text-white border-white/10' : 'bg-white text-gray-900 border-gray-100'}`}
                    >
                        <div className="w-16 h-16 mx-auto bg-red-100 text-red-500 rounded-full flex items-center justify-center mb-4">
                            <AlertTriangle size={32} />
                        </div>
                        <h3 className="text-xl font-bold mb-2">Emin misin?</h3>
                        <p className="text-sm opacity-60 mb-6">
                            Mevcut seçimlerin ve oluşturduğun albüm tamamen silinecek. Baştan başlamak istiyor musun?
                        </p>
                        <div className="flex gap-3">
                            <button 
                                onClick={() => setShowResetModal(false)}
                                className={`flex-1 py-3 font-bold rounded-xl ${isDarkMode ? 'bg-white/10 hover:bg-white/20' : 'bg-gray-100 hover:bg-gray-200'}`}
                            >
                                Vazgeç
                            </button>
                            <button 
                                onClick={executeReset}
                                className="flex-1 py-3 font-bold rounded-xl bg-red-500 text-white hover:bg-red-600 shadow-lg shadow-red-500/30"
                            >
                                Evet, Sıfırla
                            </button>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
        
{/* --- YENİ: YETERSİZ FOTOĞRAF UYARI MODALI --- */}
        <AnimatePresence>
            {showWarningModal && (
                <motion.div 
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    className="fixed inset-0 z-[110] flex items-center justify-center bg-black/80 backdrop-blur-sm p-6"
                    onClick={() => setShowWarningModal(false)} // Arka plana basınca kapat
                >
                    <motion.div 
                        initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
                        className={`w-full max-w-xs rounded-[2rem] p-6 shadow-2xl text-center border ${isDarkMode ? 'bg-[#1a1a1a] text-white border-white/10' : 'bg-white text-gray-900 border-gray-100'}`}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="w-16 h-16 mx-auto bg-orange-100 text-orange-500 rounded-full flex items-center justify-center mb-4">
                            <Camera size={32} />
                        </div>
                        <h3 className="text-xl font-bold mb-2">Henüz Hazır Değil</h3>
                        <p className="text-sm opacity-60 mb-6 leading-relaxed">
                            InstaCurator'ın en iyi seçkiyi yapabilmesi için albümde en az <strong>10 fotoğraf</strong> olması gerekiyor. 📸
                        </p>
                        <button 
                            onClick={() => setShowWarningModal(false)}
                            className="w-full py-3.5 font-bold rounded-2xl text-white shadow-lg hover:scale-105 transition-transform active:scale-95"
                            style={{ backgroundColor: primaryColor }}
                        >
                            Tamam, Anladım
                        </button>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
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
                        
                        {/* Burada da Modal açarak sıfırlama yapabiliriz */}
                        <button 
                            onClick={() => { setShowPaymentModal(false); setShowResetModal(true); }}
                            className="w-full mt-4 py-2 text-xs font-bold text-red-500 opacity-60 hover:opacity-100"
                        >
                            Vazgeç ve Yeniden Oluştur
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
"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { RefreshCw, Check, Download, Wand2, Lock } from "lucide-react";

// page.tsx'teki MediaItem tipini buraya da alıyoruz (veya types.ts diye ortak dosya yapabilirsin)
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
  onClose?: () => void; // Opsiyonel: Kapatma butonu gerekirse
}

export default function InstaCurator({ mediaList, primaryColor, isDarkMode }: InstaCuratorProps) {
  // --- STATE ---
  const [curatorPhotos, setCuratorPhotos] = useState<MediaItem[]>([]);
  const [lockedPhotoIds, setLockedPhotoIds] = useState<string[]>([]);
  const [isSpinning, setIsSpinning] = useState(false);
  const [showResult, setShowResult] = useState(false);

  // --- LOGIC ---
  const spinTheWheel = () => {
    // Sadece görselleri al
    const pool = mediaList.filter(m => m.type === 'image'); 

    if (pool.length < 10) {
      alert("Çarkı çevirmek için etkinlikte en az 10 fotoğraf olması lazım! 📸");
      return;
    }

    setIsSpinning(true);
    
    // Çark dönme efekti (2 saniye bekle)
    setTimeout(() => {
      // 1. Kilitli olanları koru
      const keptPhotos = curatorPhotos.filter(p => lockedPhotoIds.includes(p.id));
      const slotsNeeded = 10 - keptPhotos.length;

      // 2. Havuzdan kilitli olanları çıkar (aynısı gelmesin)
      // İLERİDE ML MODELİ BURADA DEVREYE GİRECEK:
      // const availablePool = await fetchBestPhotosFromML(pool); gibi...
      let availablePool = pool.filter(p => !lockedPhotoIds.includes(p.id));
      
      // 3. Rastgele karıştır (Fisher-Yates Shuffle)
      for (let i = availablePool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [availablePool[i], availablePool[j]] = [availablePool[j], availablePool[i]];
      }

      // 4. Yeni listeyi oluştur
      const newSelection = [...keptPhotos, ...availablePool.slice(0, slotsNeeded)];
      
      setCuratorPhotos(newSelection);
      setIsSpinning(false);
      setShowResult(true);
    }, 2000);
  };

  const toggleLock = (id: string) => {
    if (lockedPhotoIds.includes(id)) {
      setLockedPhotoIds(prev => prev.filter(item => item !== id));
    } else {
      setLockedPhotoIds(prev => [...prev, id]);
    }
  };

  const downloadCurated = () => {
    if(confirm("Seçtiğin 10 fotoğraf indirilsin mi?")) {
        curatorPhotos.forEach(photo => {
            const link = document.createElement('a');
            link.href = photo.url;
            link.target = '_blank';
            link.download = `insta-curator-${photo.id}.jpg`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        });
    }
  };

  // --- RENDER ---
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center pb-24 w-full">
        
        {!showResult && !isSpinning && (
            <motion.div 
                initial={{ scale: 0.9, opacity: 0 }} 
                animate={{ scale: 1, opacity: 1 }} 
                className="max-w-md w-full px-4"
            >
                <div className="mb-8 relative">
                    {/* Çark Görseli */}
                    <div className="w-64 h-64 rounded-full border-8 mx-auto relative shadow-2xl overflow-hidden" 
                         style={{ borderColor: primaryColor, backgroundColor: isDarkMode ? '#222' : '#fff' }}>
                        <div className="absolute inset-0 opacity-20" style={{ background: `conic-gradient(${primaryColor} 0deg 30deg, transparent 30deg 60deg, ${primaryColor} 60deg 90deg, transparent 90deg 120deg, ${primaryColor} 120deg 150deg, transparent 150deg 180deg, ${primaryColor} 180deg 210deg, transparent 210deg 240deg, ${primaryColor} 240deg 270deg, transparent 270deg 300deg, ${primaryColor} 300deg 330deg, transparent 330deg 360deg)` }}></div>
                        <div className="absolute inset-4 rounded-full flex items-center justify-center border-4 border-dashed opacity-30" style={{ borderColor: primaryColor }}></div>
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                            <Wand2 size={48} style={{ color: primaryColor }} />
                        </div>
                    </div>
                    {/* Ok */}
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-2 text-red-500 drop-shadow-lg">▼</div>
                </div>

                <h2 className="text-2xl font-bold mb-3">InstaCurator</h2>
                <p className="opacity-70 mb-8 text-sm px-4">
                    Binlerce fotoğraf arasında kaybolma! Çarkı çevir, en iyi 10 kareyi senin için seçelim.
                </p>

                <button 
                    onClick={spinTheWheel}
                    className="w-full py-4 rounded-2xl font-bold text-lg text-white shadow-xl hover:scale-105 transition-transform flex items-center justify-center gap-2"
                    style={{ backgroundColor: primaryColor }}
                >
                    <RefreshCw size={24} /> Çarkı Çevir
                </button>
            </motion.div>
        )}

        {isSpinning && (
            <div className="flex flex-col items-center">
                <motion.div 
                    animate={{ rotate: 360 }}
                    transition={{ duration: 0.5, repeat: Infinity, ease: "linear" }}
                    className="w-40 h-40 rounded-full border-8 border-dashed mb-6"
                    style={{ borderColor: primaryColor }}
                />
                <h3 className="text-xl font-bold animate-pulse">Fotoğraflar Seçiliyor...</h3>
                <p className="text-sm opacity-60">En güzel anlar taranıyor</p>
            </div>
        )}

        {showResult && !isSpinning && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="w-full">
                <div className="flex items-center justify-between mb-4 px-2">
                    <div className="text-left">
                        <h3 className="font-bold text-lg">Senin Seçkin</h3>
                        <p className="text-xs opacity-60">{lockedPhotoIds.length}/10 Kilitlendi</p>
                    </div>
                    <button onClick={spinTheWheel} className="text-sm font-bold flex items-center gap-1 bg-white/10 px-3 py-2 rounded-lg hover:bg-white/20 transition-colors">
                        <RefreshCw size={16} /> {lockedPhotoIds.length > 0 ? 'Kalanları Değiştir' : 'Hepsini Değiştir'}
                    </button>
                </div>

                {/* Grid */}
                <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-24 px-1">
                    {curatorPhotos.map((photo) => {
                        const isLocked = lockedPhotoIds.includes(photo.id);
                        return (
                            <motion.div 
                                key={photo.id} 
                                layout
                                className={`relative aspect-square rounded-xl overflow-hidden cursor-pointer group border-2 transition-all ${isLocked ? 'ring-4 ring-green-400 border-transparent scale-95' : 'border-transparent'}`}
                                onClick={() => toggleLock(photo.id)}
                            >
                                <img src={photo.url} className="w-full h-full object-cover" />
                                <div className={`absolute inset-0 flex items-center justify-center bg-black/40 transition-opacity ${isLocked ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                                    {isLocked ? (
                                        <div className="bg-green-500 text-white p-2 rounded-full shadow-lg scale-110"><Check size={24} strokeWidth={4} /></div>
                                    ) : (
                                        <div className="bg-white/20 backdrop-blur-md text-white p-2 rounded-full"><Lock size={24} /></div>
                                    )}
                                </div>
                                {isLocked && <div className="absolute top-2 right-2 bg-green-500 text-white p-1 rounded-full text-[10px]"><Lock size={12} /></div>}
                            </motion.div>
                        )
                    })}
                </div>

                {/* Alt Bar */}
                <div className={`fixed bottom-0 left-0 right-0 border-t p-4 z-40 backdrop-blur-xl shadow-[0_-10px_40px_rgba(0,0,0,0.1)] ${isDarkMode ? 'bg-black/80 border-white/10' : 'bg-white/90 border-white/50'}`}>
                    <div className="max-w-md mx-auto flex gap-3">
                        <button 
                            onClick={() => { setLockedPhotoIds([]); setShowResult(false); }}
                            className={`flex-1 py-4 font-bold rounded-2xl ${isDarkMode ? 'bg-white/10 text-white' : 'bg-gray-200 text-gray-700'}`}
                        >
                            Vazgeç
                        </button>
                        <button 
                            onClick={downloadCurated}
                            className="flex-[2] py-4 text-white font-bold text-lg rounded-2xl shadow-xl flex items-center justify-center gap-2"
                            style={{ backgroundColor: primaryColor }}
                        >
                            <Download size={22} /> {lockedPhotoIds.length === 10 ? 'Albümü İndir' : 'Seçilenleri İndir'}
                        </button>
                    </div>
                </div>

            </motion.div>
        )}
    </div>
  );
}
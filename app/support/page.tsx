"use client";

import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
// Lucide ikonları
import { Heart, Star, Zap, Gem, Crown, Rocket, CheckCircle, Share2, Download, X } from "lucide-react";
// YENİ: React Icons'dan Melek Kanadı
import { GiAngelWings } from "react-icons/gi"; 

import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import confetti from "canvas-confetti";

// Destek Seçenekleri
const SUPPORT_TIERS = [
  { 
    amount: 50, 
    icon: Heart, 
    label: "Gönüllü", 
    // Rose rengi kalabilir, sıcaklık katar.
    color: "bg-rose-50 text-rose-500 border-rose-100" 
  },
  { 
    amount: 100, 
    icon: Star, 
    label: "Destekçi", 
    color: "bg-orange-50 text-orange-500 border-orange-100" 
  },
  { 
    amount: 250, 
    icon: Zap, 
    label: "Hızlandırıcı", 
    color: "bg-amber-50 text-amber-500 border-amber-100" 
  },
  { 
    amount: 500, 
    icon: Gem, 
    label: "Vizyoner", 
    color: "bg-sky-50 text-sky-600 border-sky-100" 
  },
  { 
    amount: 1000, 
    icon: Crown, 
    label: "Efsane", 
    // Mor yerine Marka Mavisi (Royal)
    color: "bg-blue-50 text-[#2167E5] border-blue-100" 
  },
  { 
    amount: 5000, 
    icon: GiAngelWings, 
    label: "Melek Yatırımcı", 
    // GÜNCELLENDİ: Markanın Ana Gradient'i (Royal Blue -> Navy)
    color: "bg-gradient-to-br from-[#2167E5] to-[#12397F] text-white border-transparent shadow-xl shadow-blue-200 ring-offset-2 ring-offset-blue-50" 
  },
];

export default function SupportPage() {
  const [selectedAmount, setSelectedAmount] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [showCertificate, setShowCertificate] = useState(false);
  const certificateRef = useRef<HTMLDivElement>(null);

  const handleSupport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAmount || !name.trim() || !email.trim()) return;

    setIsProcessing(true);

    try {
      await addDoc(collection(db, "supporters"), {
        name,
        email: email, 
        amount: selectedAmount,
        createdAt: serverTimestamp(),
        tierLabel: SUPPORT_TIERS.find(t => t.amount === selectedAmount)?.label
      });

      setTimeout(() => {
        setIsProcessing(false);
        setShowCertificate(true);
        triggerConfetti();
      }, 1500);

    } catch (error) {
      console.error("Destek kaydedilemedi:", error);
      setIsProcessing(false);
      alert("Bir hata oluştu, lütfen tekrar deneyin.");
    }
  };

  const triggerConfetti = () => {
    const duration = 3 * 1000;
    const animationEnd = Date.now() + duration;
    const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };
    const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;

    const interval: any = setInterval(function() {
      const timeLeft = animationEnd - Date.now();
      if (timeLeft <= 0) return clearInterval(interval);
      const particleCount = 50 * (timeLeft / duration);
      confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } });
      confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } });
    }, 250);
  };

  return (
    // Zemin Rengi: Gray-50 yerine Slate-50 (Maviye çalan gri)
    // Selection Rengi: Brand Blue
    <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 lg:px-8 font-sans selection:bg-blue-100 selection:text-[#12397F]">
      
      {/* HEADER */}
      <div className="max-w-3xl mx-auto text-center mb-12">
        <motion.div 
          initial={{ opacity: 0, y: -20 }} 
          animate={{ opacity: 1, y: 0 }}
          // Rozet: Indigo yerine Marka Mavisi
          className="inline-flex items-center gap-2 bg-blue-50 border border-blue-100 text-[#12397F] px-4 py-1.5 rounded-full text-sm font-bold mb-6"
        >
          <Rocket size={16} /> <span>Geleceği İnşa Ediyoruz</span>
        </motion.div>
        
        {/* Başlık: Slate-900 ve Marka Mavisi */}
        <h1 className="text-4xl md:text-5xl font-extrabold text-slate-900 mb-6 tracking-tight">
          Bu Hikayenin <span className="text-[#2167E5]">Kahramanı Ol</span>
        </h1>
        
        <p className="text-lg text-slate-600 leading-relaxed">
          MemTropy, anıları ölümsüzleştirmek için yola çıktı. 
          Sıradaki hedefimiz: <strong>Yapay Zeka Destekli Video Klipler ve Yüz Tanıma. </strong> 
          Bu teknolojileri geliştirmemize katkıda bulunarak projenin bir parçası olabilirsiniz.
        </p>
      </div>

      {/* FORM & SELECTION */}
      {!showCertificate ? (
        <motion.div 
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className="max-w-2xl mx-auto bg-white rounded-3xl shadow-xl p-8 border border-slate-100"
        >
          <form onSubmit={handleSupport} className="space-y-8">
            
            {/* Tutar Seçimi */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-4">Destek Miktarı</label>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {SUPPORT_TIERS.map((tier) => {
                  const Icon = tier.icon;
                  const isSelected = selectedAmount === tier.amount;
                  return (
                    <div 
                      key={tier.amount}
                      onClick={() => setSelectedAmount(tier.amount)}
                      // Seçim Rengi: Ring-Indigo yerine Ring-[#2167E5]
                      className={`cursor-pointer relative p-4 rounded-xl border-2 transition-all duration-200 flex flex-col items-center text-center gap-2
                        ${isSelected ? `${tier.color} ring-2 ring-offset-2 ring-[#2167E5] scale-105` : 'bg-white border-slate-100 text-slate-500 hover:border-blue-200 hover:bg-slate-50'}
                      `}
                    >
                      <Icon size={24} className={isSelected ? "animate-bounce" : ""} />
                      <div>
                        <span className="block font-bold text-lg">{tier.amount}₺</span>
                        <span className="text-xs font-medium opacity-80">{tier.label}</span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Kişisel Bilgiler */}
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Adınız Soyadınız</label>
                <input 
                  type="text" required 
                  value={name} onChange={(e) => setName(e.target.value)}
                  placeholder="Ad Soyad"
                  // Input Focus: Marka Mavisi
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-[#2167E5] focus:ring-2 focus:ring-blue-100 outline-none transition-all text-slate-900"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">E-posta</label>
                <input 
                  type="email" required 
                  value={email} onChange={(e) => setEmail(e.target.value)}
                  placeholder="E-posta"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-[#2167E5] focus:ring-2 focus:ring-blue-100 outline-none transition-all text-slate-900"
                />
              </div>
            </div>

            <button 
              type="submit" 
              disabled={!selectedAmount || !name || !email || isProcessing}
              // Buton: Indigo yerine Royal Blue (#2167E5) ve Navy Hover (#12397F)
              className="w-full py-4 bg-[#2167E5] text-white rounded-2xl font-bold text-lg shadow-lg hover:bg-[#12397F] hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isProcessing ? "İşleniyor..." : `🚀 ${selectedAmount ? selectedAmount + '₺ ile ' : ''}Destek Ol`}
            </button>
            
            <p className="text-center text-xs text-slate-400">
              Bu bir bağış değil, teknolojiye yapılan sembolik bir katkıdır. Ödemeler güvenli altyapı ile korunmaktadır.
            </p>
          </form>
        </motion.div>
      ) : (
        /* SERTİFİKA EKRANI */
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
          className="max-w-2xl mx-auto"
        >
          {/* Sertifika Çerçevesi: Indigo yerine Marka Mavisi */}
          <div className="bg-white rounded-3xl shadow-2xl overflow-hidden border-4 border-[#2167E5] p-1 relative" ref={certificateRef}>
            {/* Arka Plan Deseni */}
            <div className="absolute inset-0 opacity-5 bg-[radial-gradient(#2167E5_1px,transparent_1px)] [background-size:16px_16px]"></div>
            
            <div className="border-2 border-dashed border-slate-200 rounded-[1.2rem] p-8 md:p-12 text-center relative z-10 flex flex-col items-center justify-center min-h-[400px]">
                
                {/* Sertifika İkonu */}
                <div className={`w-24 h-24 rounded-full flex items-center justify-center mb-6 text-white shadow-xl ${selectedAmount === 5000 ? 'bg-gradient-to-br from-[#2167E5] to-[#12397F]' : 'bg-blue-50 text-[#2167E5]'}`}>
                    {selectedAmount === 5000 ? <GiAngelWings size={48} /> : <Crown size={40} />}
                </div>

                <h2 className="text-3xl font-serif font-bold text-slate-900 mb-2">Teşekkür Sertifikası</h2>
                <p className="text-slate-500 mb-8 font-medium tracking-wide uppercase text-sm">Geleceğin İnovasyon Partneri</p>

                <div className="text-xl text-slate-600 mb-2">Sayın</div>
                {/* İsim Rengi: Marka Mavisi */}
                <div className="text-4xl md:text-5xl font-black text-[#2167E5] mb-6 font-serif italic">
                    {name}
                </div>

                <p className="text-slate-600 max-w-md mx-auto leading-relaxed">
                    MemTropy projesinin geliştirilmesine ve yapay zeka teknolojilerinin entegrasyonuna sunduğunuz <strong className="text-slate-900">{selectedAmount}₺</strong> değerindeki katkıdan dolayı minnettarız.
                </p>

                <div className="mt-12 pt-8 border-t w-full flex justify-between items-end">
                    <div className="text-left">
                        {/* Logo Alanı */}
                        <div className="flex items-center gap-2 opacity-50">
                           {/* Kutu Rengi: Navy Blue */}
                           <div className="w-8 h-8 bg-[#12397F] rounded-lg"></div>
                           <span className="font-bold text-slate-400">MemTropy</span>
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono mt-1 block">ID: {Math.random().toString(36).substr(2, 9).toUpperCase()}</span>
                    </div>
                    <div className="text-right">
                        <div className="font-dancing text-2xl text-slate-800" style={{ fontFamily: 'cursive' }}>MemTropy Team</div>
                        <div className="text-xs text-slate-400">{new Date().toLocaleDateString('tr-TR')}</div>
                    </div>
                </div>
            </div>
          </div>

          <div className="flex gap-4 mt-8 justify-center">
             {/* İndir Butonu: Dark Navy (Marka Zemin Rengi) */}
             <button onClick={() => window.print()} className="flex items-center gap-2 bg-[#0F172A] text-white px-6 py-3 rounded-xl font-bold hover:bg-[#12397F] transition-colors">
                <Download size={20} /> İndir / Yazdır
             </button>
             <button onClick={() => setShowCertificate(false)} className="flex items-center gap-2 bg-white text-slate-700 px-6 py-3 rounded-xl font-bold hover:bg-slate-50 transition-colors border">
                Yeni Destek
             </button>
          </div>
        </motion.div>
      )}
    </div>
  );
}
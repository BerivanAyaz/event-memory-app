"use client";

import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
// Lucide ikonları
import { Heart, Star, Zap, Gem, Crown, Rocket, CheckCircle, Share2, Download, X } from "lucide-react";
// YENİ: React Icons'dan Melek Kanadı (Game Icons seti)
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
    color: "bg-cyan-50 text-cyan-600 border-cyan-100" 
  },
  { 
    amount: 1000, 
    icon: Crown, 
    label: "Efsane", 
    color: "bg-purple-50 text-purple-600 border-purple-100" 
  },
  { 
    amount: 5000, 
    icon: GiAngelWings, // R E A L   W I N G S ! 🪽
    label: "Melek Yatırımcı", 
    // Özel Gradient Arka Plan
    color: "bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 text-white border-transparent shadow-xl shadow-indigo-200 ring-offset-2 ring-offset-indigo-50" 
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
    // E-posta kontrolü eklendi
    if (!selectedAmount || !name.trim() || !email.trim()) return;

    setIsProcessing(true);

    try {
      await addDoc(collection(db, "supporters"), {
        name,
        email: email, // Artık zorunlu olduğu için direkt kaydediyoruz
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
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8 font-sans">
      
      {/* HEADER */}
      <div className="max-w-3xl mx-auto text-center mb-12">
        <motion.div 
          initial={{ opacity: 0, y: -20 }} 
          animate={{ opacity: 1, y: 0 }}
          className="inline-flex items-center gap-2 bg-indigo-100 text-indigo-700 px-4 py-1.5 rounded-full text-sm font-bold mb-6"
        >
          <Rocket size={16} /> <span>Geleceği İnşa Ediyoruz</span>
        </motion.div>
        
        <h1 className="text-4xl md:text-5xl font-extrabold text-gray-900 mb-6 tracking-tight">
          Bu Hikayenin <span className="text-indigo-600">Kahramanı Ol</span>
        </h1>
        
        <p className="text-lg text-gray-600 leading-relaxed">
          Event Memory App, anıları ölümsüzleştirmek için yola çıktı. 
          Sıradaki hedefimiz: <strong>Yapay Zeka Destekli Video Klipler ve Yüz Tanıma. </strong> 
          Bu teknolojileri geliştirmemize katkıda bulunarak projenin bir parçası olabilirsiniz.
        </p>
      </div>

      {/* FORM & SELECTION */}
      {!showCertificate ? (
        <motion.div 
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className="max-w-2xl mx-auto bg-white rounded-3xl shadow-xl p-8 border border-gray-100"
        >
          <form onSubmit={handleSupport} className="space-y-8">
            
            {/* Tutar Seçimi */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-4">Destek Miktarı</label>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {SUPPORT_TIERS.map((tier) => {
                  const Icon = tier.icon;
                  const isSelected = selectedAmount === tier.amount;
                  return (
                    <div 
                      key={tier.amount}
                      onClick={() => setSelectedAmount(tier.amount)}
                      className={`cursor-pointer relative p-4 rounded-xl border-2 transition-all duration-200 flex flex-col items-center text-center gap-2
                        ${isSelected ? `${tier.color} ring-2 ring-offset-2 ring-indigo-500 scale-105` : 'bg-white border-gray-100 text-gray-500 hover:border-indigo-100 hover:bg-gray-50'}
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
                <label className="block text-sm font-medium text-gray-700 mb-1">Adınız Soyadınız</label>
                <input 
                  type="text" required 
                  value={name} onChange={(e) => setName(e.target.value)}
                  placeholder="Ad Soyad"
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all text-gray-700"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">E-posta</label>
                <input 
                  type="email" required // ZORUNLU YAPILDI
                  value={email} onChange={(e) => setEmail(e.target.value)}
                  placeholder="E-posta"
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all text-gray-700"
                />
              </div>
            </div>

            <button 
              type="submit" 
              // Email kontrolü eklendi
              disabled={!selectedAmount || !name || !email || isProcessing}
              className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold text-lg shadow-lg hover:bg-indigo-700 hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isProcessing ? "İşleniyor..." : `🚀 ${selectedAmount ? selectedAmount + '₺ ile ' : ''}Destek Ol`}
            </button>
            
            <p className="text-center text-xs text-gray-400">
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
          <div className="bg-white rounded-3xl shadow-2xl overflow-hidden border-4 border-indigo-600 p-1 relative" ref={certificateRef}>
            {/* Sertifika Arka Plan Deseni */}
            <div className="absolute inset-0 opacity-5 bg-[radial-gradient(#4f46e5_1px,transparent_1px)] [background-size:16px_16px]"></div>
            
            <div className="border-2 border-dashed border-gray-200 rounded-[1.2rem] p-8 md:p-12 text-center relative z-10 flex flex-col items-center justify-center min-h-[400px]">
                
                {/* Sertifika İkonu */}
                <div className={`w-24 h-24 rounded-full flex items-center justify-center mb-6 text-white shadow-xl ${selectedAmount === 5000 ? 'bg-gradient-to-tr from-indigo-500 to-pink-500' : 'bg-indigo-100 text-indigo-600'}`}>
                    {selectedAmount === 5000 ? <GiAngelWings size={48} /> : <Crown size={40} />}
                </div>

                <h2 className="text-3xl font-serif font-bold text-gray-900 mb-2">Teşekkür Sertifikası</h2>
                <p className="text-gray-500 mb-8 font-medium tracking-wide uppercase text-sm">Geleceğin İnovasyon Partneri</p>

                <div className="text-xl text-gray-600 mb-2">Sayın</div>
                <div className="text-4xl md:text-5xl font-black text-indigo-600 mb-6 font-serif italic">
                    {name}
                </div>

                <p className="text-gray-600 max-w-md mx-auto leading-relaxed">
                    Event Memory App projesinin geliştirilmesine ve yapay zeka teknolojilerinin entegrasyonuna sunduğunuz <strong className="text-gray-900">{selectedAmount}₺</strong> değerindeki katkıdan dolayı minnettarız.
                </p>

                <div className="mt-12 pt-8 border-t w-full flex justify-between items-end">
                    <div className="text-left">
                        {/* Logo Alanı */}
                        <div className="flex items-center gap-2 opacity-50">
                           <div className="w-8 h-8 bg-indigo-900 rounded-lg"></div>
                           <span className="font-bold text-gray-400">EventMemory</span>
                        </div>
                        <span className="text-[10px] text-gray-400 font-mono mt-1 block">ID: {Math.random().toString(36).substr(2, 9).toUpperCase()}</span>
                    </div>
                    <div className="text-right">
                        <div className="font-dancing text-2xl text-gray-800" style={{ fontFamily: 'cursive' }}>Event Memory Team</div>
                        <div className="text-xs text-gray-400">{new Date().toLocaleDateString('tr-TR')}</div>
                    </div>
                </div>
            </div>
          </div>

          <div className="flex gap-4 mt-8 justify-center">
             <button onClick={() => window.print()} className="flex items-center gap-2 bg-gray-900 text-white px-6 py-3 rounded-xl font-bold hover:bg-gray-800 transition-colors">
                <Download size={20} /> İndir / Yazdır
             </button>
             <button onClick={() => setShowCertificate(false)} className="flex items-center gap-2 bg-white text-gray-700 px-6 py-3 rounded-xl font-bold hover:bg-gray-50 transition-colors border">
                Yeni Destek
             </button>
          </div>
        </motion.div>
      )}
    </div>
  );
}
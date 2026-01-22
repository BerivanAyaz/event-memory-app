"use client";

import { useState } from "react";
import { User, Camera, Sparkles } from "lucide-react";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";

interface GuestLoginProps {
  eventId: string;
  eventName: string;
  eventType: string;
  deviceId: string;
  primaryColor: string;
  isDarkMode: boolean;
  cardClass: string;
  inputClass: string;
  fontHeading: string;
  onLogin: (name: string) => void;
}

export default function GuestLogin({
  eventId,
  eventName,
  eventType,
  deviceId,
  primaryColor,
  isDarkMode,
  cardClass,
  inputClass,
  fontHeading,
  onLogin
}: GuestLoginProps) {
  // Local State'ler (Artık page.tsx'i yormayacak)
  const [inputValue, setInputValue] = useState("");
  const [kvkkAccepted, setKvkkAccepted] = useState(false);
  const [showKvkkModal, setShowKvkkModal] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || !kvkkAccepted) return;

    // 1. Tarayıcıya Kaydet
    localStorage.setItem("guestName", inputValue);
    
    // 2. Üst bileşene (page.tsx) haber ver -> Ekran değişsin
    onLogin(inputValue);

    // 3. Arka planda veritabanına yaz
    try {
      await setDoc(doc(db, "guests", deviceId), {
        eventId: eventId,
        guestName: inputValue,
        deviceId: deviceId,
        lastLoginAt: serverTimestamp(),
        status: "active"
      }, { merge: true });
    } catch (error) {
      console.error("Misafir kaydedilemedi:", error);
    }
  };

  return (
    <>
      <main className="flex min-h-screen items-center justify-center px-6 relative z-20">
        <div className={`w-full max-w-sm p-8 rounded-[2rem] shadow-2xl border backdrop-blur-xl animate-in zoom-in-95 duration-500 ${cardClass}`}>
          
          {/* Logo / Icon Alanı */}
          <div className="w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-8 shadow-xl transform transition-transform hover:scale-105 border-4 border-opacity-20" style={{ backgroundColor: isDarkMode ? 'rgba(255,255,255,0.05)' : primaryColor + '10', borderColor: primaryColor }}>
            <Camera size={40} style={{ color: primaryColor }} />
          </div>

          {/* Başlık Alanı */}
          <div className="text-center mb-10">
            <h2 className="text-xs font-black tracking-[0.3em] uppercase mb-3 opacity-50" style={{ color: isDarkMode ? 'white' : primaryColor }}>
              {eventType?.toUpperCase()}
            </h2>
            <h1 className={`text-4xl font-bold ${fontHeading} mb-3 leading-tight`}>
              {eventName}
            </h1>
            <p className="text-sm opacity-60 font-medium">Hoş geldin! Anılarını paylaşmaya başla.</p>
          </div>

          {/* Form Alanı */}
          <form onSubmit={handleLogin} className="space-y-6">
            <div className="relative group">
              <User className={`absolute left-5 top-1/2 -translate-y-1/2 transition-opacity group-focus-within:opacity-100 ${isDarkMode ? 'text-white/50' : 'text-gray-400'}`} size={20} />
              <input 
                type="text" 
                placeholder="Adınız Soyadınız" 
                className={`w-full pl-14 pr-6 py-4 rounded-2xl border-2 outline-none transition-all duration-300 font-medium ${inputClass}`}
                style={{ 
                  '--tw-ring-color': primaryColor, 
                  borderColor: isDarkMode ? 'rgba(255,255,255,0.1)' : '#E2E8F0' 
                } as any}
                value={inputValue} 
                onChange={(e) => setInputValue(e.target.value)} 
              />
            </div>

            <div className="flex items-start gap-3 px-2">
              <div className="relative flex items-center">
                <input 
                  id="kvkk" type="checkbox" 
                  checked={kvkkAccepted} onChange={(e) => setKvkkAccepted(e.target.checked)} 
                  className="peer h-5 w-5 cursor-pointer appearance-none rounded-md border-2 border-gray-300 checked:border-transparent checked:bg-current transition-all"
                  style={{ color: primaryColor }}
                />
                <Sparkles className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 opacity-0 peer-checked:opacity-100 text-white" size={12} />
              </div>
              <label htmlFor="kvkk" className={`text-xs cursor-pointer select-none leading-relaxed ${isDarkMode ? 'text-white/70' : 'text-gray-500'}`}>
                <button type="button" onClick={() => setShowKvkkModal(true)} className="font-bold hover:underline" style={{ color: isDarkMode ? 'white' : primaryColor }}>KVKK Metni</button>'ni okudum, kabul ediyorum.
              </label>
            </div>

            <button 
              type="submit" 
              disabled={!inputValue.trim() || !kvkkAccepted} 
              className="w-full py-4 text-white font-bold text-lg rounded-2xl disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-xl hover:shadow-2xl hover:-translate-y-1 active:translate-y-0 active:scale-95 flex items-center justify-center gap-2"
              style={{ backgroundColor: primaryColor }}
            >
              Giriş Yap
            </button>
          </form>
        </div>
      </main>

      {/* KVKK Modalı */}
      {showKvkkModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
            <div className={`rounded-3xl p-8 max-w-md w-full shadow-2xl border ${isDarkMode ? 'bg-gray-900 border-white/10 text-white' : 'bg-white border-white text-gray-900'}`}>
                <h3 className="text-2xl font-bold mb-6">Aydınlatma Metni</h3>
                <p className="text-sm opacity-80 mb-8">Verileriniz etkinlik süresince saklanacaktır.</p>
                <button onClick={() => setShowKvkkModal(false)} className="w-full py-4 font-bold rounded-2xl" style={{ backgroundColor: primaryColor, color: '#fff' }}>Okudum</button>
            </div>
        </div>
      )}
    </>
  );
}
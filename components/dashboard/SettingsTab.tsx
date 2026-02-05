"use client";
import React, {useState} from 'react';
// Gerekli tüm ikonlar eklendi
import { 
  Palette, MonitorPlay, Zap, Crown, Check, Sparkles, ShieldCheck, 
  Download, Copy, ExternalLink, AlertTriangle, Power, Lock, Type, 
  Image as ImageIcon, Loader2, Users 
} from 'lucide-react';
import QRCode from "react-qr-code";
import { THEMES } from "@/lib/themes";

interface SettingsTabProps {
  eventData: any;
  isUpdatingTheme: boolean;
  handleThemeSelect: (theme: any, useFreePremiumChoice?: boolean) => void;
  handleCopyLink: () => void;
  linkCopied: boolean;
  setShowUpgradeModal: (show: boolean) => void;
  setShowEndEventModal: (show: boolean) => void;
  activeTabUpdater: (tab: any) => void;
  router: any;
}

export default function SettingsTab({ 
  eventData, 
  isUpdatingTheme, 
  handleThemeSelect, 
  handleCopyLink, 
  linkCopied, 
  setShowUpgradeModal, 
  setShowEndEventModal, 
  activeTabUpdater, 
  router 
}: SettingsTabProps) {

    // Confirmation Modal State
  const [themeToUnlock, setThemeToUnlock] = useState<any>(null);

  // Tema Tıklama Mantığı
  const onThemeClick = (theme: any) => {
      // 1. Zaten seçiliyse işlem yapma
      if (eventData.theme === theme.id) return;

      // 2. Ultimate Kullanıcı veya Ücretsiz Tema veya Default Tema -> Direkt Değiştir
      if (eventData.tier === 'ultimate' || !theme.isUltimate || theme.id === 'modern-indigo') {
          handleThemeSelect(theme);
          return;
      }

      // 3. Premium Tema Kontrolü (Free/Essential Kullanıcılar için)
      
      // Durum A: Hakkı zaten bu temada kullanılmış -> İzin Ver
      if (eventData.unlockedPremiumThemeId === theme.id) {
          handleThemeSelect(theme);
          return;
      }

      // Durum B: Hakkı henüz HİÇ kullanılmamış -> Onay Modalı Aç
      if (!eventData.unlockedPremiumThemeId) {
          setThemeToUnlock(theme); // Modalı tetikler
          return;
      }

      // Durum C: Hakkı BAŞKA bir temada kullanılmış -> Engelle ve Upgrade İste
      setShowUpgradeModal(true);
  };

  const confirmUnlockTheme = () => {
      if (themeToUnlock) {
          handleThemeSelect(themeToUnlock, true); // true = hakkını kullan
          setThemeToUnlock(null);
      }
  };

    return (
    <div className="max-w-6xl mx-auto space-y-12 animate-in slide-in-from-bottom-4 duration-500">
      
      {/* 1. TASARIM STÜDYOSU */}
      <section>
        <div className="flex items-center gap-2 mb-6">
            <Palette className="text-indigo-600" />
            <h2 className="text-xl font-bold text-gray-900">Tasarım Stüdyosu</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
       {THEMES.map((theme) => {
            const isSelected = eventData.theme === theme.id;
            
            // Kilit Mantığı:
            // Ultimate değilse VE Premium ise VE (Hakkı başka temada kullanılmışsa) -> KİLİTLİ
            const isLocked = eventData.tier !== 'ultimate' && theme.isUltimate && 
                             (eventData.unlockedPremiumThemeId && eventData.unlockedPremiumThemeId !== theme.id);

            // "Tek Seferlik Hak" Etiketi Gösterimi:
            // Ultimate değilse VE Premium ise VE (Hakkı hiç kullanılmamışsa) -> FIRSAT
            const isFreeChoice = eventData.tier !== 'ultimate' && theme.isUltimate && !eventData.unlockedPremiumThemeId;

            return (
                <div 
                    key={theme.id} 
                    onClick={() => onThemeClick(theme)} 
                    className={`relative bg-white rounded-2xl border-2 transition-all cursor-pointer overflow-hidden group 
                    ${isSelected ? 'border-indigo-600 ring-4 ring-indigo-50 shadow-xl scale-[1.02]' : 'border-gray-100 hover:border-indigo-200'} 
                    ${isLocked ? 'opacity-80' : 'hover:shadow-xl'}`}
                >
                    {theme.isUltimate && (
                        <div className="absolute top-3 left-3 z-20 bg-gradient-to-r from-amber-400 to-orange-500 text-white text-[10px] font-bold px-2 py-0.5 rounded shadow-sm flex items-center gap-1">
                            <Crown size={12} fill="currentColor" /> ULTIMATE
                        </div>
                    )}
                    
                    {/* Tek Seferlik Hak Rozeti */}
                    {isFreeChoice && (
                        <div className="absolute top-3 right-3 z-20 bg-green-500 text-white text-[10px] font-bold px-2 py-0.5 rounded shadow-sm flex items-center gap-1 animate-pulse">
                            <Sparkles size={12} fill="currentColor" /> 1 Ücretsiz Hak
                        </div>
                    )}

                    <div className="h-40 relative overflow-hidden">
                        <img src={theme.previewImage} alt={theme.name} className={`w-full h-full object-cover transition-transform duration-700 group-hover:scale-110 ${isLocked ? 'grayscale-[0.5]' : ''}`} />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent"></div>
                        {isSelected && <div className="absolute top-4 right-4 bg-white text-indigo-600 rounded-full p-2 shadow-lg animate-bounce z-20"><Check size={20} strokeWidth={4} /></div>}
                        <div className="absolute bottom-4 left-4 z-20"><span className="bg-white/20 backdrop-blur-md text-white text-[10px] font-bold px-2 py-1 rounded border border-white/30 flex items-center gap-1">{theme.icon ? <theme.icon size={12} /> : <ImageIcon size={12} />} {theme.category}</span></div>
                        {isLocked && <div className="absolute inset-0 bg-black/40 flex items-center justify-center backdrop-blur-[1px] z-30 transition-opacity group-hover:bg-black/50"><Lock className="text-white drop-shadow-md" size={32} /></div>}
                    </div>
                    <div className="p-6">
                        <div className="flex items-center gap-3 mb-3">
                            <div className="flex -space-x-2">
                                {theme.colors.map((color, i) => (<div key={i} className="w-8 h-8 rounded-full border-2 border-white shadow-sm ring-1 ring-black/5" style={{ backgroundColor: color }}></div>))}
                            </div>
                            <div className="text-xs text-gray-400 font-medium flex items-center gap-1 ml-auto"><Type size={14}/> <span className={theme.fonts.heading}>Aa</span></div>
                        </div>
                        <h3 className={`text-xl font-bold mb-1 ${isSelected ? 'text-indigo-700' : 'text-gray-900'}`}>{theme.name}</h3>
                        <p className="text-sm text-gray-500 leading-relaxed mb-4 min-h-[40px]">{theme.description}</p>
                        <button className={`w-full py-2.5 rounded-lg text-sm font-bold transition-colors flex items-center justify-center gap-2 ${isLocked ? 'bg-amber-50 text-amber-600 border border-amber-100 hover:bg-amber-100' : isSelected ? 'bg-indigo-50 text-indigo-700' : 'bg-gray-50 text-gray-600 group-hover:bg-indigo-600 group-hover:text-white'}`}>
                            {isLocked ? <><Lock size={14}/> Paketi Yükselt</> : (isSelected ? 'Aktif Tema' : (isFreeChoice ? 'Hakkını Kullan' : 'Bunu Seç'))}
                        </button>
                    </div>
                    {isUpdatingTheme && isSelected && <div className="absolute inset-0 bg-white/50 backdrop-blur-sm flex items-center justify-center z-40"><Loader2 className="animate-spin text-indigo-600" size={32} /></div>}
                </div>
            )
        })}
        </div>
      </section>
{/* CONFIRMATION MODAL (TEK SEFERLİK HAK İÇİN) */}
      {themeToUnlock && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 animate-in fade-in duration-200">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setThemeToUnlock(null)}></div>
            <div className="relative bg-white w-full max-w-sm rounded-2xl shadow-2xl p-6 text-center animate-in zoom-in-95 duration-300">
                <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Sparkles size={32} />
                </div>
                <h2 className="text-xl font-bold text-gray-900 mb-2">Emin misiniz?</h2>
                <p className="text-sm text-gray-500 mb-6">
                    <strong>{themeToUnlock.name}</strong> temasını seçerek 
                    <span className="text-green-600 font-bold"> Tek Seferlik Ücretsiz Premium Hakkınızı </span> 
                    kullanmak üzeresiniz. Bu hakkı kullandıktan sonra diğer premium temalar kilitlenecektir.
                </p>
                <div className="flex gap-3">
                    <button onClick={() => setThemeToUnlock(null)} className="flex-1 py-3 font-bold rounded-xl bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors">Vazgeç</button>
                    <button onClick={confirmUnlockTheme} className="flex-1 py-3 font-bold rounded-xl bg-green-600 text-white hover:bg-green-700 transition-colors shadow-lg shadow-green-200">Onayla ve Seç</button>
                </div>
            </div>
        </div>
      )}
      <hr className="border-gray-200" />

      {/* 2. QR KOD & PAYLAŞIM */}
      <section>
         <div className="bg-white p-8 rounded-xl border border-gray-200 shadow-sm">
            <h3 className="font-bold text-gray-800 mb-6 text-lg">QR Kod ve Bağlantı</h3>
            <div className="flex flex-col md:flex-row items-center gap-8">
                <div className="bg-gray-50 p-4 rounded-xl border border-dashed border-gray-300 shrink-0">
                        <QRCode value={`https://memoria.app/e/${eventData.id}`} size={140} />
                </div>
                <div className="flex-1 w-full space-y-6">
                    <div>
                        <label className="text-xs text-gray-500 font-bold uppercase tracking-wider mb-2 block">Etkinlik Linki</label>
                        <div className="flex gap-2">
                            <div className="flex-1 bg-gray-50 border border-gray-200 rounded-lg px-4 py-3 text-sm text-gray-600 truncate font-mono">
                                {`${typeof window !== 'undefined' ? window.location.origin : ''}/e/${eventData.id}`}
                            </div>
                            <button onClick={handleCopyLink} className="bg-indigo-600 text-white px-6 py-2 rounded-lg font-bold text-sm hover:bg-indigo-700 transition-colors flex items-center gap-2">
                                {linkCopied ? <Check size={16} /> : <Copy size={16} />}
                                {linkCopied ? "Kopyalandı" : "Kopyala"}
                            </button>
                        </div>
                    </div>
                    <div className="flex gap-3">
                        <button className="text-sm font-medium text-gray-600 bg-white border border-gray-200 px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors flex items-center gap-2"><Download size={16}/> PNG İndir</button>
                        <button className="text-sm font-medium text-gray-600 bg-white border border-gray-200 px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors flex items-center gap-2"><Download size={16}/> SVG İndir</button>
                        <button onClick={() => window.open(`/e/${eventData.id}`, '_blank')} className="text-sm font-medium text-gray-600 bg-white border border-gray-200 px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors flex items-center gap-2 ml-auto"><ExternalLink size={16}/> Sayfayı Aç</button>
                    </div>
                </div>
            </div>
        </div>
      </section>

      <hr className="border-gray-200" />

      {/* 3. PLANLAR (TAM LİSTE GERİ EKLENDİ) */}
      <section>
        <div className="text-center space-y-2 mb-8">
            <h2 className="text-2xl font-bold text-gray-900">Üyelik Planı</h2>
            <p className="text-gray-500">İhtiyacınıza uygun özellikleri belirleyin ve anılarınızı ölümsüzleştirin.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* PLAN 1: FREE */}
            <div className={`bg-white rounded-2xl p-6 border-2 flex flex-col relative transition-all duration-300 hover:shadow-xl ${eventData.tier === 'free' ? 'border-indigo-600 ring-1 ring-indigo-600 shadow-lg' : 'border-gray-100'}`}>
                <div className="mb-4">
                    <h3 className="text-lg font-bold text-gray-900">Free</h3>
                    <p className="text-sm text-gray-500 mt-1">Küçük etkinlikler ve deneme için.</p>
                </div>
                <div className="mb-6">
                    <span className="text-4xl font-bold text-gray-900">0₺</span>
                    <span className="text-gray-400 text-sm">/etkinlik</span>
                </div>
                <button 
                    disabled={eventData.tier === 'free'} 
                    className={`w-full py-3 rounded-xl font-bold text-sm mb-6 transition-colors ${eventData.tier === 'free' ? 'bg-gray-100 text-gray-400 cursor-default' : 'bg-indigo-50 text-indigo-600 hover:bg-indigo-100'}`}
                >
                    {eventData.tier === 'free' ? 'Mevcut Plan' : 'Buna Geç'}
                </button>

                <div className="space-y-4 text-sm text-gray-600 flex-1">
                    <div className="flex items-start gap-3 text-indigo-700 bg-indigo-50 p-2 rounded-lg -mx-2 mb-2">
                        <Users size={18} className="shrink-0" /> 
                        <span className="text-xs font-bold">50 Misafir Sınırlı (Beta)</span>
                    </div>
                    <div className="flex items-start gap-3"><Check size={18} className="text-green-500 shrink-0" /> <span>QR ile Hızlı Misafir Girişi</span></div>
                    <div className="flex items-start gap-3"><Check size={18} className="text-green-500 shrink-0" /> <span>Ortak Canlı Galeri</span></div>
                    <div className="flex items-start gap-3"><Check size={18} className="text-green-500 shrink-0" /> <span>Toplam <strong className="text-gray-900">500</strong> Fotoğraf/Video Hakkı</span></div>
                    <div className="flex items-start gap-3"><Check size={18} className="text-green-500 shrink-0" /> <span>Fotoğraflar & max <strong>30 </strong>saniyelik videolar yükleme</span></div>
                    <div className="flex items-start gap-3"><Check size={18} className="text-green-500 shrink-0" /> <span>Sesli & Yazılı Anı Defteri</span></div>
                    <div className="flex items-start gap-3"><Check size={18} className="text-green-500 shrink-0" /> <span><strong>InstaCurator</strong> (Sosyal Medya Seçkisi)</span></div>
                    
                    <div className="flex items-start gap-3 bg-green-50 p-2 rounded-lg -mx-2">
                        <Check size={18} className="text-green-500 shrink-0" /> 
                        <span className="text-xs leading-tight">
                            <strong className="text-gray-900 block mb-1">Misafir İndirme (Ekstra):</strong>
                            Misafirler sabit ücretle (49₺) kendi arşivlerini indirebilir.
                        </span>
                    </div>
                </div>
            </div>

            {/* PLAN 2: ESSENTIAL */}
            <div className={`bg-white rounded-2xl p-6 border-2 flex flex-col relative transition-all duration-300 hover:shadow-xl ${eventData.tier === 'essential' ? 'border-indigo-600 ring-1 ring-indigo-600 shadow-lg' : 'border-gray-100'}`}>
                {eventData.tier === 'essential' && <div className="absolute top-0 right-0 bg-indigo-600 text-white text-[10px] font-bold px-2 py-1 rounded-bl-lg rounded-tr-lg">AKTİF</div>}
                <div className="mb-4">
                    <h3 className="text-lg font-bold text-gray-900">Essential</h3>
                    <p className="text-sm text-gray-500 mt-1">Geniş arşiv ve video desteği.</p>
                </div>
                <div className="mb-6">
                    <span className="text-4xl font-bold text-gray-900">Yakında!</span>
                    <span className="text-gray-400 text-sm">/ay</span>
                </div>
                <button 
                    disabled={eventData.tier === 'essential'} 
                    onClick={() => eventData.tier !== 'essential' && router.push('/support')} 
                    className={`w-full py-3 rounded-xl font-bold text-sm mb-6 transition-colors ${eventData.tier === 'essential' ? 'bg-gray-100 text-gray-400 cursor-default' : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-lg shadow-indigo-200'}`}
                >
                    {eventData.tier === 'essential' ? 'Mevcut Plan' : 'Daha Fazla Bilgi'}
                </button>

                <div className="space-y-4 text-sm text-gray-600 flex-1">
                    <div className="flex items-start gap-3"><Check size={18} className="text-green-600 shrink-0 mt-0.5" /> <span>QR ile Hızlı Misafir Girişi</span></div>
                    <div className="flex items-start gap-3"><Check size={18} className="text-green-600 shrink-0 mt-0.5" /> <span>Ortak Canlı Galeri</span></div>
                    <div className="flex items-start gap-3"><Check size={18} className="text-indigo-600 shrink-0" /> <span><strong className="text-gray-900">20 GB</strong> Depolama Alanı</span></div>
                    <div className="flex items-start gap-3"><Check size={18} className="text-indigo-600 shrink-0" /> <span>Fotoğraflar & max <strong>500 MB</strong>'lık videolar yükleme</span></div>
                    <div className="flex items-start gap-3"><Check size={18} className="text-green-600 shrink-0 mt-0.5" /> <span>Sesli & Yazılı Anı Defteri</span></div>
                    <div className="flex items-start gap-3"><Check size={18} className="text-green-600 shrink-0 mt-0.5" /> <span><strong>InstaCurator</strong> (Sosyal Medya Seçkisi)</span></div>
                    
                    <div className="flex items-start gap-3 bg-indigo-50 p-2 rounded-lg -mx-2">
                        <Check size={18} className="text-indigo-600 shrink-0 mt-0.5" /> 
                        <span className="text-xs leading-tight">
                            <strong className="text-gray-900 block mb-1">Yönetici İndirme Hakkı:</strong>
                            Ayda 2 Kez Ücretsiz Tam ZIP
                        </span>
                    </div>
                    
                    <div className="flex items-start gap-3 bg-green-50 p-2 rounded-lg -mx-2">
                        <Check size={18} className="text-indigo-600 shrink-0 mt-0.5" /> 
                        <span className="text-xs leading-tight">
                            <strong className="text-gray-900 block mb-1">Misafir İndirme (Ekstra):</strong>
                            Misafirler sabit ücretle (49₺) kendi arşivlerini indirebilir.
                        </span>
                    </div>
                </div>
            </div>

            {/* PLAN 3: ULTIMATE */}
            <div className={`bg-white rounded-2xl p-6 border-2 flex flex-col relative transition-all duration-300 hover:shadow-xl scale-105 z-10 ${eventData.tier === 'ultimate' ? 'border-orange-500 ring-1 ring-orange-500 shadow-xl' : 'border-orange-200'}`}>
                <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-amber-400 to-orange-500 rounded-t-2xl"></div>
                <div className="absolute top-4 right-4 text-orange-500 animate-pulse"><Crown size={24} fill="currentColor" /></div>
                
                <div className="mb-4">
                    <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">Ultimate</h3>
                    <p className="text-sm text-gray-500 mt-1">Sınırsız deneyim ve VIP destek.</p>
                </div>
                <div className="mb-6">
                    <span className="text-4xl font-bold text-gray-900">Yakında!</span>
                    <span className="text-gray-400 text-sm">/yıl</span>
                </div>

                <button 
                    disabled={eventData.tier === 'ultimate'} 
                    onClick={() => eventData.tier !== 'ultimate' && router.push('/support')} 
                    className={`w-full py-3 rounded-xl font-bold text-sm mb-6 transition-transform hover:scale-105 active:scale-95 ${eventData.tier === 'ultimate' ? 'bg-gray-100 text-gray-400 cursor-default' : 'bg-gradient-to-r from-amber-400 to-orange-500 text-white shadow-lg shadow-orange-200'}`}
                >
                    {eventData.tier === 'ultimate' ? 'Mevcut Plan' : 'Daha Fazla Bilgi'}
                </button>

                <div className="space-y-4 text-sm text-gray-600 flex-1">
                    <div className="flex items-start gap-3"><Check size={18} className="text-orange-500 shrink-0" /> <span><strong>50 GB</strong> Devasa Depolama</span></div>
                    <div className="flex items-start gap-3"><Check size={18} className="text-orange-500 shrink-0" /> <span>500 MB Video Yükleme</span></div>
                    <div className="flex items-start gap-3"><Check size={18} className="text-orange-500 shrink-0" /> <span className="font-bold text-gray-900">Canlı Duvar (Live Wall)</span></div>
                    
                    <div className="flex items-start gap-3"><Sparkles size={18} className="text-orange-500 shrink-0" /> <span><strong>AI Paketi:</strong> Yüz Tanıma, Özet & NFT</span></div>
                    <div className="flex items-start gap-3"><Check size={18} className="text-orange-500 shrink-0" /> <span>InstaCurator (Tam Erişim)</span></div>
                    <div className="flex items-start gap-3"><Check size={18} className="text-orange-500 shrink-0" /> <span>Arşiv Kurtarma (Cold Storage)</span></div>
                    <div className="flex items-start gap-3"><Check size={18} className="text-orange-500 shrink-0" /> <span>Özel Telefon Desteği</span></div>

                    <div className="flex items-start gap-3 bg-orange-50 p-2 rounded-lg -mx-2">
                        <ShieldCheck size={18} className="text-orange-600 shrink-0 mt-0.5" /> 
                        <span className="text-xs leading-tight text-orange-900">
                            <strong className="block mb-1">Geniş İndirme Hakkı:</strong>
                            Yılda 5 Kez Ücretsiz Tam ZIP İndirme
                        </span>
                    </div>

                    <div className="flex items-start gap-3 bg-green-50 p-2 rounded-lg -mx-2">
                        <Check size={18} className="text-green-600 shrink-0 mt-0.5" /> 
                        <span className="text-xs leading-tight">
                            <strong className="text-gray-900 block mb-1">Misafir İndirme (VIP):</strong>
                            Misafirleriniz sadece <strong>19₺</strong> (İndirimli) öder.
                        </span>
                    </div>
                </div>
            </div>
        </div>
      </section>

      {/* 4. TEHLİKELİ BÖLGE */}
      <div className="border border-red-200 rounded-xl overflow-hidden mt-12 bg-white">
        <div className="bg-red-50 px-6 py-4 border-b border-red-100 flex items-center gap-3">
            <AlertTriangle className="text-red-600" size={20} />
            <h3 className="text-red-900 font-bold">Tehlikeli Bölge</h3>
        </div>
        <div className="p-6 flex flex-col md:flex-row items-center justify-between gap-6">
            <div>
                <h4 className="font-bold text-gray-900 mb-1">Etkinliği Sonlandır</h4>
                <p className="text-sm text-gray-500 max-w-lg">
                    Etkinliği sonlandırdığınızda misafirler artık medya yükleyemez ve galeriye erişemez. 
                    Sadece yönetici olarak siz arşivinize erişebilirsiniz.
                </p>
            </div>
            <button 
                onClick={() => setShowEndEventModal(true)} 
                disabled={eventData.status === 'ended'} 
                className={`px-6 py-3 rounded-xl font-bold text-sm flex items-center gap-2 transition-colors ${
                    eventData.status === 'ended' 
                    ? 'bg-gray-100 text-gray-400 cursor-not-allowed' 
                    : 'bg-white border-2 border-red-100 text-red-600 hover:bg-red-50 hover:border-red-200'
                }`}
            >
                <Power size={18} /> 
                {eventData.status === 'ended' ? 'Etkinlik Sonlandı' : 'Etkinliği Sonlandır'}
            </button>
        </div>
      </div>
    </div>
  );
}
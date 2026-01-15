"use client";
import React, { useState, useEffect } from 'react';
import { 
  Share2, Download, Trash2, MonitorPlay, Settings, 
  Camera, Users, Loader2, Lock, X, Play, Maximize2,
  LayoutDashboard, Palette, CreditCard, Check, Sliders, Type, Crown, Star, Sparkles, Image as ImageIcon,
  Zap, Copy, ExternalLink, ShieldCheck,
  HelpCircle, AlertTriangle, Power
} from 'lucide-react';
import QRCode from "react-qr-code"; 
import { onAuthStateChanged } from "firebase/auth";
import { 
  collection, query, where, getDocs, 
  addDoc, serverTimestamp, onSnapshot, orderBy, doc, deleteDoc, updateDoc 
} from "firebase/firestore";
import { useRouter } from 'next/navigation';
import { auth, db } from "@/lib/firebase"; 
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { THEMES } from "@/lib/themes";


export default function Dashboard() {
  const router = useRouter();
  
  // --- STATE ---
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [eventData, setEventData] = useState<any>(null);
  const [photos, setPhotos] = useState<any[]>([]);
  const [guestCount, setGuestCount] = useState<number | null>(null);
  
  // Dashboard Navigasyon
  const [activeTab, setActiveTab] = useState<'overview' | 'design' | 'settings'>('overview');
  const [isUpdatingTheme, setIsUpdatingTheme] = useState(false);

  // İndirme & Lightbox
  const [isDownloading, setIsDownloading] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<any>(null);

  // UI States (Modal & Copy)
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [showEndEventModal, setShowEndEventModal] = useState(false); 
  const [photoToDelete, setPhotoToDelete] = useState<string | null>(null); // YENİ: Silme Modalı İçin
  const [successMessage, setSuccessMessage] = useState<string | null>(null); 
  const [linkCopied, setLinkCopied] = useState(false); 

  // Form State
  const [newEventName, setNewEventName] = useState("");
  const [newEventType, setNewEventType] = useState("wedding");
  const [isCreating, setIsCreating] = useState(false);

  // 1. KULLANICI VE ETKİNLİK KONTROLÜ
  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        
        const q = query(collection(db, "events"), where("ownerId", "==", currentUser.uid));
        
        try {
            const querySnapshot = await getDocs(q);
            if (!querySnapshot.empty) {
                const docData = querySnapshot.docs[0].data();
                const eventId = querySnapshot.docs[0].id;
                setEventData({ id: eventId, ...docData });

                const mediaQuery = query(
                    collection(db, "media"), 
                    where("eventId", "==", eventId), 
                    orderBy("createdAt", "desc")
                );

                onSnapshot(mediaQuery, (snapshot) => {
                    const fetchedPhotos = snapshot.docs.map(doc => ({
                        id: doc.id,
                        ...doc.data()
                    }));
                    setPhotos(fetchedPhotos);
                });
                // MİSAFİR SAYISI SORGUSU
                    const guestsQuery = query(
                        collection(db, "guests"),
                        where("eventId", "==", eventId)
                    );

                    onSnapshot(guestsQuery, (snapshot) => {
                        setGuestCount(snapshot.size); 
                    });
            }
        } catch (error) {
            console.error("Veri hatası:", error);
        }
      } else {
        router.push("/login");
      }
      setLoading(false);
    });

    return () => unsubscribeAuth();
  }, [router]);

  // YENİ ETKİNLİK OLUŞTURMA
  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEventName) return;
    setIsCreating(true);

    try {
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 30); // Bugüne 30 gün ekle
      const newEvent = {
        eventName: newEventName,
        eventType: newEventType,
        ownerId: user.uid,
        tier: "free",
        theme: "modern-indigo", 
        createdAt: serverTimestamp(),
        expiresAt: expiresAt, 
        status: 'active',
        slug: newEventName.toLowerCase().replace(/ /g, "-").replace(/[^\w-]+/g, "")
      };

      const docRef = await addDoc(collection(db, "events"), newEvent);
      setEventData({ id: docRef.id, ...newEvent });
    } catch (error) {
      console.error(error);
      alert("Hata oluştu.");
    } finally {
      setIsCreating(false);
    }
  };

  // ETKİNLİĞİ MANUEL BİTİRME
  const handleEndEvent = async () => {
    if (!eventData?.id) return;
    
    try {
        await updateDoc(doc(db, "events", eventData.id), {
            status: 'ended'
        });
        setEventData((prev: any) => ({ ...prev, status: 'ended' }));
        setShowEndEventModal(false);
        setSuccessMessage("Etkinlik başarıyla sonlandırıldı. Artık salt okunur modda.");
    } catch (error) {
        console.error("Hata:", error);
        alert("Bir hata oluştu.");
    }
  };

  // TEMA SEÇİM MANTIĞI
  const handleThemeSelect = (theme: any) => {
    if(!eventData) return;
      
    // Eğer ultimate ise ve kullanıcı ultimate değilse MODAL aç
    if (theme.isUltimate && eventData.tier !== 'ultimate') {
        setShowUpgradeModal(true);
        return;
    }

    // Sorun yoksa güncelle
    handleUpdateTheme(theme);
  };

  const handleUpdateTheme = async (theme: any) => {
      setIsUpdatingTheme(true);
      try {
          await updateDoc(doc(db, "events", eventData.id), { theme: theme.id });
          setEventData({ ...eventData, theme: theme.id });
      } catch (error) {
          console.error("Tema güncellenemedi:", error);
          alert("Tema değiştirilirken hata oluştu.");
      } finally {
          setIsUpdatingTheme(false);
      }
  };

  // FOTOĞRAF SİLME İSTEĞİ (Sadece State'i günceller)
  const handleDeleteRequest = (photoId: string) => {
      setPhotoToDelete(photoId);
  }

  // FOTOĞRAF SİLME İŞLEMİ (Onaylanınca çalışır)
  const executeDeletePhoto = async () => {
      if (!photoToDelete) return;
      try {
          await deleteDoc(doc(db, "media", photoToDelete));
          
          // Eğer silinen fotoğraf o an açık olan ise Lightbox'ı kapat
          if (selectedPhoto?.id === photoToDelete) {
              setSelectedPhoto(null);
          }
          
          setPhotoToDelete(null); // Modalı kapat
      } catch (error) {
          console.error("Silme hatası:", error);
          alert("Silinemedi.");
      }
  }

  // ZIP İNDİRME
  const handleDownloadZip = async () => {
    if (photos.length === 0) return alert("İndirilecek anı yok.");
    
    if (eventData.tier === 'free') {
        alert("Free pakette toplu indirme (ZIP) özelliği yoktur. Lütfen paketinizi yükseltin.");
        setActiveTab('settings'); 
        return;
    }

    setIsDownloading(true);
    const zip = new JSZip();
    const folder = zip.folder(`${eventData.eventName.replace(/ /g, "_")}_Ani_Arsivi`);

    try {
        const promises = photos.map(async (photo) => {
            try {
                const response = await fetch(photo.url);
                const blob = await response.blob();
                const ext = photo.type === 'video' ? 'mp4' : 'jpg'; 
                const filename = `${photo.guestName.replace(/ /g, "_")}_${photo.id.substring(0,5)}.${ext}`;
                if (folder) folder.file(filename, blob);
            } catch (err) {
                console.error("Dosya indirilemedi:", photo.url);
            }
        });

        await Promise.all(promises);
        const content = await zip.generateAsync({ type: "blob" });
        saveAs(content, `${eventData.eventName}_Arsiv.zip`);

    } catch (error) {
        console.error("Zip Hatası:", error);
        alert("Arşiv oluşturulurken bir hata oluştu.");
    } finally {
        setIsDownloading(false);
    }
  };

  // LINK KOPYALAMA
  const handleCopyLink = () => {
    const url = `${window.location.origin}/e/${eventData.id}`;
    navigator.clipboard.writeText(url);
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 2000);
  };

  if (loading) return <div className="h-screen flex items-center justify-center"><Loader2 className="animate-spin text-indigo-600"/></div>;

  // DURUM A: ETKİNLİK OLUŞTURMA
  if (!eventData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8">
            <h1 className="text-2xl font-bold mb-6 text-center text-gray-900">Etkinlik Oluştur</h1>
            <form onSubmit={handleCreateEvent} className="space-y-4">
                <input 
                    type="text" placeholder="Etkinlik Adı (Örn: Ayşe & Ali )" 
                    className="w-full p-3 border rounded-xl text-gray-700"
                    value={newEventName} onChange={e => setNewEventName(e.target.value)} required 
                />
                <select 
                    className="w-full p-3 border rounded-xl bg-white text-gray-700"
                    value={newEventType} onChange={e => setNewEventType(e.target.value)}
                >
                    <option value="wedding">💍 Düğün</option>
                    <option value="birthday">🎂 Doğum Günü</option>
                    <option value="corporate">💼 Kurumsal</option>
                    <option value="party">🎉 Parti / Kulüp</option>
                    <option value="other">🎈 Diğer</option>
                </select>
                <button disabled={isCreating} className="w-full bg-indigo-600 text-white py-3 rounded-xl font-bold">
                    {isCreating ? "Oluşturuluyor..." : "Başla"}
                </button>
            </form>
        </div>
      </div>
    );
  }

  // DURUM B: DASHBOARD
  return (
    <div className="min-h-screen bg-gray-50 text-gray-800 pb-20 font-sans relative">
      
      {/* HEADER */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50 px-4 md:px-6 py-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-bold text-lg shadow-lg shadow-indigo-200">
                M
            </div>
            <div>
                <h1 className="text-lg font-bold text-gray-900 leading-tight">{eventData.eventName}</h1>
                <div className="flex items-center gap-2">
                    <p className="text-xs text-gray-500 uppercase tracking-wider font-semibold">{eventData.eventType}</p>
                    {eventData.status === 'ended' && (
                        <span className="text-[10px] bg-red-100 text-red-600 px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
                            <Lock size={10} /> SONLANDI
                        </span>
                    )}
                </div>
            </div>
        </div>
        <div className="flex items-center gap-3">
            <span className={`text-xs font-bold px-3 py-1 rounded-full border flex items-center gap-1 ${eventData.tier === 'ultimate' ? 'bg-orange-50 text-orange-600 border-orange-200' : 'bg-gray-50 text-gray-600 border-gray-200'}`}>
                {eventData.tier === 'ultimate' ? <><Crown size={14} fill="currentColor"/> ULTIMATE</> : eventData.tier === 'essential' ? <><Zap size={14} fill="currentColor"/> ESSENTIAL</> : 'FREE'}
            </span>
        </div>
      </header>

      {/* NAVİGASYON (TABS) */}
      <div className="bg-white border-b border-gray-200 sticky top-[73px] z-40 overflow-x-auto no-scrollbar">
          <div className="max-w-7xl mx-auto px-4 md:px-6 flex gap-6">
              <button onClick={() => setActiveTab('overview')} className={`py-4 text-sm font-bold flex items-center gap-2 border-b-2 transition-colors ${activeTab === 'overview' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-800'}`}>
                  <LayoutDashboard size={18} /> Genel Bakış
              </button>
              <button onClick={() => setActiveTab('design')} className={`py-4 text-sm font-bold flex items-center gap-2 border-b-2 transition-colors ${activeTab === 'design' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-800'}`}>
                  <Palette size={18} /> Tasarım Stüdyosu 
              </button>
              <button onClick={() => setActiveTab('settings')} className={`py-4 text-sm font-bold flex items-center gap-2 border-b-2 transition-colors ${activeTab === 'settings' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-800'}`}>
                  <Sliders size={18} /> Ayarlar & Planlar
              </button>
          </div>
      </div>

      <main className="max-w-7xl mx-auto p-4 md:p-6">

        {/* --- TAB 1: GENEL BAKIŞ --- */}
        {activeTab === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in duration-300">
                {/* SOL: İSTATİSTİK & KONTROL */}
                <section className="space-y-4">
                    <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="bg-indigo-50 p-2.5 rounded-lg text-indigo-600"><Camera size={20} /></div>
                            <div><p className="text-sm text-gray-500">Toplam Anı</p><p className="text-2xl font-bold">{photos.length}</p></div>
                        </div>
                        <div className="h-8 w-px bg-gray-100"></div>
                        <div className="flex items-center gap-3">
                            <div className="bg-green-50 p-2.5 rounded-lg text-green-600"><Users size={20} /></div>
                          <div><p className="text-sm text-gray-500">Misafir</p>
                          <p className="text-2xl font-bold">
                          {guestCount === null ? (
                            <Loader2 className="animate-spin h-5 w-5 text-gray-400" /> 
                        ) : (
                            guestCount
                        )}
                       </p>
                          </div>
                        </div>
                    </div>

                    <div className="bg-gradient-to-br from-gray-900 to-gray-800 text-white p-6 rounded-xl shadow-lg relative overflow-hidden group">
                        <div className="relative z-10">
                            <h3 className="font-bold text-lg mb-1 flex items-center gap-2"><MonitorPlay size={20}/> Canlı Duvar</h3>
                            <p className="text-gray-400 text-xs mb-4">Etkinlik ekranında fotoğrafları yansıt.</p>
                            <button 
                                onClick={() => window.open(`/live/${eventData.id}`, '_blank')}
                                disabled={eventData.tier !== 'ultimate'} 
                                className={`w-full py-2.5 rounded-lg text-sm font-bold transition-all flex items-center justify-center gap-2 ${eventData.tier === 'ultimate' ? 'bg-white text-gray-900 hover:bg-gray-100' : 'bg-gray-700 text-gray-500 cursor-not-allowed'}`}
                            >
                                {eventData.tier === 'ultimate' ? <><Play size={16} fill="currentColor"/> Yayını Aç</> : <><Lock size={16}/> Yükselt</>}
                            </button>
                        </div>
                        <div className="absolute right-0 top-0 w-32 h-32 bg-indigo-500 rounded-full blur-[60px] opacity-20 group-hover:opacity-40 transition-opacity"></div>
                    </div>

                    <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
                        <h3 className="font-bold text-gray-800 mb-4 text-sm">Arşivi İndir</h3>
                         <button 
                            onClick={handleDownloadZip}
                            disabled={isDownloading || photos.length === 0}
                            className="w-full flex items-center justify-center gap-2 bg-gray-50 hover:bg-gray-100 py-3 rounded-xl text-sm font-medium transition text-gray-700 border border-gray-200 disabled:opacity-50"
                        >
                            {isDownloading ? <Loader2 size={18} className="animate-spin" /> : <Download size={18} />}
                            {isDownloading ? "Paketleniyor..." : "Tümünü ZIP İndir"}
                        </button>
                        {eventData.tier === 'free' && <p className="text-[10px] text-red-500 mt-2 text-center">*Free pakette indirilemez.</p>}
                    </div>
                </section>

                {/* SAĞ: GALERİ (GÜNCELLENMİŞ VİDEO THUMBNAIL) */}
                <section className="lg:col-span-2">
                    <div className="bg-white rounded-xl border border-gray-200 shadow-sm min-h-[500px] flex flex-col">
                        <div className="p-4 border-b border-gray-100 flex items-center justify-between">
                            <h3 className="font-bold text-gray-800">Son Yüklenenler</h3>
                            <div className="bg-green-100 text-green-700 text-xs font-bold px-2 py-1 rounded-md flex items-center gap-1">
                                <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></span> Canlı
                            </div>
                        </div>
                        <div className="p-4 flex-grow">
                             {photos.length === 0 ? (
                                <div className="h-full flex flex-col items-center justify-center text-center opacity-40">
                                    <div className="bg-gray-100 p-4 rounded-full mb-3"><Camera size={32} className="text-gray-400"/></div>
                                    <p className="text-gray-500 font-medium">Henüz anı paylaşılmadı.</p>
                                    <p className="text-xs text-gray-400 mt-1">Misafirler QR kodu okutunca burada görünecek.</p>
                                </div>
                            ) : (
                           <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {photos.map((photo) => (
                        <div key={photo.id} onClick={() => setSelectedPhoto(photo)} className="group relative aspect-square bg-gray-100 rounded-lg overflow-hidden cursor-pointer">
                            
                            {/* 1. Medya (Video Kapağı veya Resim) */}
                            {photo.type === 'video' ? (
                                <video 
                                    src={photo.url + "#t=0.5"} // Kapak hilesi
                                    className="w-full h-full object-cover" 
                                    preload="metadata" // Performans için
                                />
                            ) : (
                                <img src={photo.url} loading="lazy" className="w-full h-full object-cover" />
                            )}
                            
                            {/* 2. YENİ: Ortalanmış Büyük Video İkonu */}
                            {photo.type === 'video' && (
                                <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
                                    <div className="bg-black/30 backdrop-blur-md p-3 rounded-full border border-white/30 shadow-lg group-hover:scale-110 transition-transform duration-300">
                                        {/* translate-x-0.5: Üçgen ikonlar görsel olarak sola kayık durur, bunu merkeze iter */}
                                        <Play size={28} fill="currentColor" className="text-white translate-x-0.5" />
                                    </div>
                                </div>
                            )}

                        {/* 3. Hover Durumu (İsim ve Silme butonu için zemin) */}
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center z-20">
                            <p className="text-white text-xs font-bold">{photo.guestName}</p>
                        </div>
                    </div>
                        ))}
                    </div>
                            )}
                        </div>
                    </div>
                </section>
            </div>
        )}

        {/* --- TAB 2: TASARIM STÜDYOSU (ULTIMATE & FOTOĞRAFLI) --- */}
        {activeTab === 'design' && (
             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in slide-in-from-bottom-4 duration-500">
                {THEMES.map((theme) => {
                    const isSelected = eventData.theme === theme.id || (!eventData.theme && theme.id === 'modern-indigo');
                    const isLocked = theme.isUltimate && eventData.tier !== 'ultimate';

                    return (
                        <div 
                            key={theme.id} 
                            onClick={() => handleThemeSelect(theme)}
                            className={`relative bg-white rounded-2xl border-2 transition-all cursor-pointer overflow-hidden group 
                            ${isSelected ? 'border-indigo-600 ring-4 ring-indigo-50 shadow-xl scale-[1.02]' : 'border-gray-100 hover:border-indigo-200'}
                            ${isLocked ? 'opacity-80' : 'hover:shadow-xl'}
                            `}
                        >
                            {/* ULTIMATE ETİKETİ */}
                            {theme.isUltimate && (
                                <div className="absolute top-3 left-3 z-20 bg-gradient-to-r from-amber-400 to-orange-500 text-white text-[10px] font-bold px-2 py-0.5 rounded shadow-sm flex items-center gap-1">
                                    <Crown size={12} fill="currentColor" /> ULTIMATE
                                </div>
                            )}

                            {/* FOTOĞRAF ÖNİZLEME */}
                            <div className="h-40 relative overflow-hidden">
                                <img 
                                    src={theme.previewImage} 
                                    alt={theme.name} 
                                    className={`w-full h-full object-cover transition-transform duration-700 group-hover:scale-110 ${isLocked ? 'grayscale-[0.5]' : ''}`}
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent"></div>

                                {isSelected && (
                                    <div className="absolute top-4 right-4 bg-white text-indigo-600 rounded-full p-2 shadow-lg animate-bounce z-20">
                                        <Check size={20} strokeWidth={4} />
                                    </div>
                                )}
                                <div className="absolute bottom-4 left-4 z-20">
                                     <span className="bg-white/20 backdrop-blur-md text-white text-[10px] font-bold px-2 py-1 rounded border border-white/30 flex items-center gap-1">
                                        {theme.icon ? <theme.icon size={12} /> : <ImageIcon size={12} />} {theme.category}
                                     </span>
                                </div>
                                {isLocked && (
                                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center backdrop-blur-[1px] z-30 transition-opacity group-hover:bg-black/50">
                                        <Lock className="text-white drop-shadow-md" size={32} />
                                    </div>
                                )}
                            </div>
                            
                            <div className="p-6">
                                <div className="flex items-center gap-3 mb-3">
                                    <div className="flex -space-x-2">
                                        {theme.colors.map((color, i) => (
                                            <div 
                                                key={i} 
                                                className="w-8 h-8 rounded-full border-2 border-white shadow-sm ring-1 ring-black/5" 
                                                style={{ backgroundColor: color }}
                                                title={i === 0 ? 'Zemin' : i === 1 ? 'Ana Renk' : 'Vurgu'}
                                            ></div>
                                        ))}
                                    </div>
                                    <div className="text-xs text-gray-400 font-medium flex items-center gap-1 ml-auto">
                                        <Type size={14}/> 
                                        <span className={theme.fonts.heading}>
                                            Aa
                                        </span>
                                    </div>
                                </div>
                                <h3 className={`text-xl font-bold mb-1 ${isSelected ? 'text-indigo-700' : 'text-gray-900'}`}>{theme.name}</h3>
                                <p className="text-sm text-gray-500 leading-relaxed mb-4 min-h-[40px]">{theme.description}</p>
                                
                                <button className={`w-full py-2.5 rounded-lg text-sm font-bold transition-colors flex items-center justify-center gap-2
                                    ${isLocked 
                                        ? 'bg-amber-50 text-amber-600 border border-amber-100 hover:bg-amber-100' 
                                        : isSelected 
                                            ? 'bg-indigo-50 text-indigo-700' 
                                            : 'bg-gray-50 text-gray-600 group-hover:bg-indigo-600 group-hover:text-white'
                                    }`}>
                                    {isLocked ? <><Lock size={14}/> Paketi Yükselt</> : (isSelected ? 'Aktif Tema' : 'Bunu Seç')}
                                </button>
                            </div>
                            
                            {isUpdatingTheme && isSelected && (
                                <div className="absolute inset-0 bg-white/50 backdrop-blur-sm flex items-center justify-center z-40">
                                    <Loader2 className="animate-spin text-indigo-600" size={32} />
                                </div>
                            )}
                        </div>
                    )
                })}
             </div>
        )}

       {/* --- TAB 3: AYARLAR (GÜNCELLENMİŞ PLAN TASARIMI) --- */}
        {activeTab === 'settings' && (
            <div className="max-w-6xl mx-auto space-y-8 animate-in slide-in-from-bottom-4 duration-500">
                
                <div className="text-center space-y-2 mb-8">
                    <h2 className="text-3xl font-bold text-gray-900">Etkinliğiniz için en iyi planı seçin</h2>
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

                {/* QR KOD ALANI */}
                <div className="bg-white p-8 rounded-xl border border-gray-200 shadow-sm mt-8">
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
                                    <button 
                                        onClick={handleCopyLink}
                                        className="bg-indigo-600 text-white px-6 py-2 rounded-lg font-bold text-sm hover:bg-indigo-700 transition-colors flex items-center gap-2"
                                    >
                                        {linkCopied ? <Check size={16} /> : <Copy size={16} />}
                                        {linkCopied ? "Kopyalandı" : "Kopyala"}
                                    </button>
                                </div>
                            </div>
                            <div className="flex gap-3">
                                <button className="text-sm font-medium text-gray-600 bg-white border border-gray-200 px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors flex items-center gap-2">
                                    <Download size={16}/> PNG İndir
                                </button>
                                <button className="text-sm font-medium text-gray-600 bg-white border border-gray-200 px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors flex items-center gap-2">
                                    <Download size={16}/> SVG İndir
                                </button>
                                <button onClick={() => window.open(`/e/${eventData.id}`, '_blank')} className="text-sm font-medium text-gray-600 bg-white border border-gray-200 px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors flex items-center gap-2 ml-auto">
                                    <ExternalLink size={16}/> Sayfayı Aç
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
                {/* --- DANGER ZONE --- */}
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
                            {eventData.status === 'ended' ? 'Etkinlik Sonlandı' : 'Etkinliği Bitir'}
                        </button>
                    </div>
                </div>
            </div>
        )}
      </main>

      {/* --- END EVENT MODAL --- */}
      {showEndEventModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setShowEndEventModal(false)}></div>
            <div className="relative bg-white w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
                <div className="p-6 text-center">
                    <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Power size={32} />
                    </div>
                    <h2 className="text-xl font-bold text-gray-900 mb-2">Emin misiniz?</h2>
                    <p className="text-sm text-gray-500 mb-6">
                        Etkinliği sonlandırmak üzeresiniz. Bu işlem geri alınamaz ve misafir erişimi kapatılacaktır.
                    </p>
                    <div className="flex gap-3">
                        <button 
                            onClick={() => setShowEndEventModal(false)}
                            className="flex-1 py-3 font-bold rounded-xl bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors"
                        >
                            Vazgeç
                        </button>
                        <button 
                            onClick={handleEndEvent}
                            className="flex-1 py-3 font-bold rounded-xl bg-red-600 text-white hover:bg-red-700 transition-colors shadow-lg shadow-red-200"
                        >
                            Evet, Bitir
                        </button>
                    </div>
                </div>
            </div>
        </div>
      )}

      {/* --- UPGRADE MODAL --- */}
      {showUpgradeModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setShowUpgradeModal(false)}></div>
            <div className="relative bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
                <div className="bg-gradient-to-br from-amber-400 to-orange-500 p-6 text-white text-center relative overflow-hidden">
                    <div className="relative z-10">
                        <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4 backdrop-blur-sm border border-white/30">
                            <Crown size={32} fill="currentColor" />
                        </div>
                        <h2 className="text-2xl font-bold">Ultimate Pakete Geç</h2>
                        <p className="text-white/90 text-sm mt-2">Bu özel tasarımı kullanmak için Ultimate pakete yükseltin.</p>
                    </div>
                    <div className="absolute top-0 right-0 -mr-8 -mt-8 w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>
                    <div className="absolute bottom-0 left-0 -ml-8 -mb-8 w-32 h-32 bg-black/10 rounded-full blur-2xl"></div>
                </div>
                
                <div className="p-6 space-y-4">
                    <div className="space-y-3">
                        <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                            <Palette className="text-indigo-500" size={20} />
                            <div className="text-sm">
                                <span className="font-bold text-gray-900">7+ Özel Tasarım</span>
                                <p className="text-gray-500 text-xs">Royal Luxury, Boho Sage ve daha fazlası.</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                            <MonitorPlay className="text-indigo-500" size={20} />
                            <div className="text-sm">
                                <span className="font-bold text-gray-900">Canlı Slayt Gösterisi</span>
                                <p className="text-gray-500 text-xs">Etkinlik anında büyük ekrana yansıtın.</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                            <Zap className="text-indigo-500" size={20} />
                            <div className="text-sm">
                                <span className="font-bold text-gray-900">Sınırsız Depolama</span>
                                <p className="text-gray-500 text-xs">Hiçbir anı kaybolmasın.</p>
                            </div>
                        </div>
                    </div>

                    <button 
                        onClick={() => { setShowUpgradeModal(false); setActiveTab('settings'); }}
                        className="w-full bg-slate-900 text-white py-3.5 rounded-xl font-bold text-sm hover:bg-slate-800 transition-colors shadow-lg shadow-slate-200"
                    >
                        Planları İncele
                    </button>
                    <button 
                        onClick={() => setShowUpgradeModal(false)}
                        className="w-full py-2 text-gray-500 text-xs font-medium hover:text-gray-800"
                    >
                        Belki Daha Sonra
                    </button>
                </div>
            </div>
        </div>
      )}
      
      {/* --- SUCCESS MODAL --- */}
      {successMessage && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setSuccessMessage(null)}></div>
            <div className="relative bg-white w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
                <div className="p-6 text-center">
                    <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Check size={32} strokeWidth={3} />
                    </div>
                    <h2 className="text-xl font-bold text-gray-900 mb-2">İşlem Başarılı</h2>
                    <p className="text-sm text-gray-500 mb-6">{successMessage}</p>
                    <button 
                        onClick={() => setSuccessMessage(null)}
                        className="w-full py-3 font-bold rounded-xl bg-gray-900 text-white hover:bg-gray-800 transition-colors"
                    >
                        Tamam
                    </button>
                </div>
            </div>
        </div>
      )}

      {/* --- DELETE CONFIRMATION MODAL (YENİ) --- */}
      {photoToDelete && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setPhotoToDelete(null)}></div>
            <div className="relative bg-white w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
                <div className="p-6 text-center">
                    <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Trash2 size={32} />
                    </div>
                    <h2 className="text-xl font-bold text-gray-900 mb-2">Emin misin?</h2>
                    <p className="text-sm text-gray-500 mb-6">
                        Bu fotoğrafı kalıcı olarak silmek üzeresiniz. Bu işlem geri alınamaz.
                    </p>
                    <div className="flex gap-3">
                        <button 
                            onClick={() => setPhotoToDelete(null)}
                            className="flex-1 py-3 font-bold rounded-xl bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors"
                        >
                            Vazgeç
                        </button>
                        <button 
                            onClick={executeDeletePhoto}
                            className="flex-1 py-3 font-bold rounded-xl bg-red-600 text-white hover:bg-red-700 transition-colors shadow-lg shadow-red-200"
                        >
                            Evet, Sil
                        </button>
                    </div>
                </div>
            </div>
        </div>
      )}

      {/* LIGHTBOX (GÜNCELLENMİŞ VİDEO OYNATMA) */}
      {selectedPhoto && (
        <div className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200" onClick={() => setSelectedPhoto(null)}>
            <button className="absolute top-4 right-4 text-white/50 hover:text-white p-2 transition-colors z-50">
                <X size={32} />
            </button>
            <button 
                onClick={(e) => {
                    e.stopPropagation();
                    // Eskiden direkt siliyordu, şimdi modal açıyor
                    handleDeleteRequest(selectedPhoto.id);
                }}
                className="absolute top-4 left-4 flex items-center gap-2 bg-red-500/10 text-red-400 hover:bg-red-600 hover:text-white px-4 py-2 rounded-full transition-all border border-red-500/20 z-50"
            >
                <Trash2 size={18} /> <span className="text-sm font-medium">Sil</span>
            </button>
            <div className="relative max-w-5xl max-h-[85vh] w-full flex items-center justify-center" onClick={(e) => e.stopPropagation()}>
                {selectedPhoto.type === 'video' ? (
                    <video 
                        src={selectedPhoto.url} 
                        className="max-w-full max-h-[85vh] rounded shadow-2xl" 
                        controls 
                        autoPlay 
                        // NOT: Burada t=0.5 yok, çünkü tıklayınca videonun tamamını izlemek isteriz.
                        // Sadece listede (thumbnail) t=0.5 var.
                    />
                ) : (
                    <img src={selectedPhoto.url} className="max-w-full max-h-[85vh] object-contain rounded shadow-2xl" />
                )}
            </div>
        </div>
      )}

    </div>
  );
}
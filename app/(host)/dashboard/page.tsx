"use client";
import React, { useState, useEffect } from 'react';
import { 
  Share2, Download, Trash2, MonitorPlay, Settings, 
  Camera, Users, Loader2, Lock, X, Play, Maximize2,
  LayoutDashboard, Palette, CreditCard, Check, Sliders, Type, Crown, Star, Sparkles, Image as ImageIcon,
  Zap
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

// --- GELİŞMİŞ TEMA KOLEKSİYONU ---
const THEMES = [
  { 
    id: 'modern-indigo', 
    name: 'Modern Indigo', 
    category: 'Varsayılan',
    description: 'Indigo mavisinin güven veren tonlarıyla profesyonel ve modern bir başlangıç.',
    colors: ['#4F46E5', '#FFFFFF', '#F8FAFC'],
    previewImage: 'https://images.unsplash.com/photo-1557683316-973673baf926?w=800&auto=format&fit=crop&q=60&ixlib=rb-4.0.3',
    fonts: { heading: 'font-sans', body: 'font-sans' },
    isUltimate: false 
  },
  { 
    id: 'boho-sage', 
    name: 'Boho Sage', 
    category: 'Doğa & Kır',
    description: 'Sıcak krem zemin üzerinde mat adaçayı yeşili ve koyu yosun dokunuşları.',
    colors: ['#F5F2EA', '#7C9A92', '#4A5D56'], 
    previewImage: '/themes/boho-sage.png',
    fonts: { heading: 'font-playfair', body: 'font-lato' },
    isUltimate: true
  },
  { 
    id: 'royal-luxury', 
    name: 'Royal Luxury', 
    category: 'Düğün & Gala',
    description: 'Derin imparatorluk morunun asaleti, antik altının ağırlığıyla buluşuyor.',
    colors: ['#1A0B2E', '#D4AF37', '#F3E5AB'],
    previewImage: 'themes/royal-luxury.png',
    fonts: { heading: 'font-cinzel', body: 'font-montserrat' },
    isUltimate: true
  },
  { 
    id: 'summit-blue', 
    name: 'Summit Blue', 
    category: 'İş & Eğitim',
    description: 'Soğuk buz mavisi ve güven veren lacivert tonlarıyla inşa edilmiş profesyonel atmosfer.',
    colors: ['#F8FAFC', '#0F172A', '#3B82F6'],
    previewImage: 'themes/summit-blue.png',
    fonts: { heading: 'font-sans', body: 'font-sans' },
    isUltimate: true
  },
  { 
    id: 'neon-nights', 
    name: 'Neon Nights', 
    category: 'Eğlence & Kulüp',
    description: 'Simsiyah OLED zemin üzerinde yüksek voltajlı bir enerji.',
    colors: ['#050505', '#FF00FF', '#00FFFF'],
    previewImage: 'themes/neon-nights.png',
    fonts: { heading: 'font-orbitron', body: 'font-exo2' },
    isUltimate: true
  },
  { 
    id: 'blush-bloom', 
    name: 'Blush & Bloom', 
    category: 'Nişan & Baby Shower',
    description: 'Lavanta esintili bir zemin ve gül kurusu tonlarının yumuşak kucaklaşması.',
    colors: ['#FFF0F5', '#E6AAC4', '#8E7CC3'],
    previewImage: 'themes/blush-bloom.png',
    fonts: { heading: 'font-dancing', body: 'font-quicksand' },
    isUltimate: true
  },
  { 
    id: 'crimson-gala', 
    name: 'Crimson Gala', 
    category: 'Kına & Yılbaşı',
    description: 'Tutkulu kan kırmızısı ve geleneksel parlak altın detayların ateşli uyumu.',
    // GÜNCELLENDİ: Daha canlı bir kan kırmızısı/bordo
    colors: ['#660000', '#FFD700', '#FFFDD0'],
    previewImage: 'themes/crimson-gala.png',
    fonts: { heading: 'font-abhaya', body: 'font-source' },
    isUltimate: true
  },
  { 
    id: 'tech-terminal', 
    name: 'Tech Terminal', 
    category: 'Teknoloji',
    description: 'GitHub dark modu üzerinde Matrix yeşili kodlar.',
    colors: ['#0D1117', '#00FF41', '#C9D1D9'],
    previewImage: 'themes/tech-terminal.png',
    fonts: { heading: 'font-mono', body: 'font-mono' },
    isUltimate: true
  },
];

export default function Dashboard() {
  const router = useRouter();
  
  // --- STATE ---
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [eventData, setEventData] = useState<any>(null);
  const [photos, setPhotos] = useState<any[]>([]);
  
  // Dashboard Navigasyon
  const [activeTab, setActiveTab] = useState<'overview' | 'design' | 'settings'>('overview');
  const [isUpdatingTheme, setIsUpdatingTheme] = useState(false);

  // İndirme & Lightbox
  const [isDownloading, setIsDownloading] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<any>(null);

  // UI States (Modal)
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);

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
      const newEvent = {
        eventName: newEventName,
        eventType: newEventType,
        ownerId: user.uid,
        tier: "free",
        theme: "modern-indigo", 
        createdAt: serverTimestamp(),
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

  // FOTOĞRAF SİLME
  const handleDeletePhoto = async (photoId: string) => {
      if(!confirm("Bu fotoğrafı silmek istediğine emin misin?")) return;
      try {
          await deleteDoc(doc(db, "media", photoId));
          if (selectedPhoto?.id === photoId) setSelectedPhoto(null);
      } catch (error) {
          console.error("Silme hatası:", error);
          alert("Silinemedi.");
      }
  }

  // ZIP İNDİRME
  const handleDownloadZip = async () => {
    if (photos.length === 0) return alert("İndirilecek anı yok.");
    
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

  if (loading) return <div className="h-screen flex items-center justify-center"><Loader2 className="animate-spin text-indigo-600"/></div>;

  // DURUM A: ETKİNLİK OLUŞTURMA
  if (!eventData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8">
            <h1 className="text-2xl font-bold mb-6 text-center text-gray-900">Etkinlik Oluştur</h1>
            <form onSubmit={handleCreateEvent} className="space-y-4">
                <input 
                    type="text" placeholder="Etkinlik Adı (Örn: Ayşe & Ali)" 
                    className="w-full p-3 border rounded-xl"
                    value={newEventName} onChange={e => setNewEventName(e.target.value)} required 
                />
                <select 
                    className="w-full p-3 border rounded-xl bg-white"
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
      
      {/* HEADER - Z-INDEX 50 OLARAK GÜNCELLENDİ (En üstte kalsın) */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50 px-4 md:px-6 py-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-bold text-lg shadow-lg shadow-indigo-200">
                M
            </div>
            <div>
                <h1 className="text-lg font-bold text-gray-900 leading-tight">{eventData.eventName}</h1>
                <p className="text-xs text-gray-500 uppercase tracking-wider font-semibold">{eventData.eventType}</p>
            </div>
        </div>
        <div className="flex items-center gap-3">
            <span className={`text-xs font-bold px-3 py-1 rounded-full border flex items-center gap-1 ${eventData.tier === 'ultimate' ? 'bg-orange-50 text-orange-600 border-orange-200' : 'bg-gray-50 text-gray-600 border-gray-200'}`}>
                {eventData.tier === 'ultimate' ? <><Crown size={14} fill="currentColor"/> ULTIMATE</> : 'STARTER'}
            </span>
        </div>
      </header>

      {/* NAVİGASYON (TABS) - Z-INDEX 40 OLARAK GÜNCELLENDİ (Header'ın altında ama içeriğin üstünde) */}
      <div className="bg-white border-b border-gray-200 sticky top-[73px] z-40 overflow-x-auto no-scrollbar">
          <div className="max-w-7xl mx-auto px-4 md:px-6 flex gap-6">
              <button onClick={() => setActiveTab('overview')} className={`py-4 text-sm font-bold flex items-center gap-2 border-b-2 transition-colors ${activeTab === 'overview' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-800'}`}>
                  <LayoutDashboard size={18} /> Genel Bakış
              </button>
              <button onClick={() => setActiveTab('design')} className={`py-4 text-sm font-bold flex items-center gap-2 border-b-2 transition-colors ${activeTab === 'design' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-800'}`}>
                  <Palette size={18} /> Tasarım Stüdyosu 
              </button>
              <button onClick={() => setActiveTab('settings')} className={`py-4 text-sm font-bold flex items-center gap-2 border-b-2 transition-colors ${activeTab === 'settings' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-800'}`}>
                  <Sliders size={18} /> Ayarlar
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
                            <div><p className="text-sm text-gray-500">Misafir</p><p className="text-2xl font-bold">-</p></div>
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
                    </div>
                </section>

                {/* SAĞ: GALERİ */}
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
                                            {photo.type === 'video' ? (
                                                <video src={photo.url} className="w-full h-full object-cover" />
                                            ) : (
                                                <img src={photo.url} loading="lazy" className="w-full h-full object-cover" />
                                            )}
                                            {photo.type === 'video' && <div className="absolute top-1 right-1 bg-black/50 p-1 rounded-full text-white"><Play size={10} fill="currentColor"/></div>}
                                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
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
                            {/* ULTIMATE ETİKETİ - Z-index'i düşürüldü */}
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
                                        <ImageIcon size={12} /> {theme.category}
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
                                        {/* Font adı gösterimi */}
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

        {/* --- TAB 3: AYARLAR --- */}
        {activeTab === 'settings' && (
            <div className="max-w-2xl mx-auto space-y-6 animate-in slide-in-from-bottom-4 duration-500">
                <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                    <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2"><CreditCard size={20}/> Üyelik Paketi</h3>
                    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl border border-gray-200">
                        <div>
                            <p className="font-bold text-gray-900 uppercase tracking-wide flex items-center gap-2">
                                {eventData.tier === 'ultimate' && <Crown size={18} className="text-orange-500" fill="currentColor" />}
                                {eventData.tier}
                            </p>
                            <p className="text-sm text-gray-500 mt-1">
                                {eventData.tier === 'free' ? 'Standart özellikler.' : 'Tüm ultimate temalar ve özellikler aktif.'}
                            </p>
                        </div>
                        {eventData.tier !== 'ultimate' && (
                            <button className="bg-gradient-to-r from-orange-500 to-red-500 text-white px-6 py-2 rounded-lg font-bold shadow-lg shadow-orange-200 hover:scale-105 transition-transform flex items-center gap-2">
                                <Sparkles size={16} /> Ultimate'a Geç
                            </button>
                        )}
                    </div>
                </div>

                <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                    <h3 className="font-bold text-gray-800 mb-4">QR Kod Ayarları</h3>
                    <div className="flex flex-col items-center justify-center p-6 bg-gray-50 rounded-xl border border-dashed border-gray-300">
                         <QRCode value={`https://memoria.app/e/${eventData.id}`} size={160} />
                         <p className="mt-4 text-sm text-gray-500">Misafirlerinizin girmesi için bu kodu masalara koyun.</p>
                         <div className="flex gap-2 mt-4">
                            <button className="text-xs bg-white border border-gray-300 px-3 py-1.5 rounded-lg hover:bg-gray-50">PNG İndir</button>
                            <button className="text-xs bg-white border border-gray-300 px-3 py-1.5 rounded-lg hover:bg-gray-50">SVG İndir</button>
                         </div>
                    </div>
                </div>
            </div>
        )}

      </main>

      {/* --- UPGRADE MODAL (DAHA ŞIK UYARI) --- */}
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
                    {/* Arkaplan Süslemeleri */}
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

      {/* LIGHTBOX (AYNI) */}
      {selectedPhoto && (
        <div className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200" onClick={() => setSelectedPhoto(null)}>
            <button className="absolute top-4 right-4 text-white/50 hover:text-white p-2 transition-colors z-50">
                <X size={32} />
            </button>
            <button 
                onClick={(e) => {
                    e.stopPropagation();
                    handleDeletePhoto(selectedPhoto.id);
                }}
                className="absolute top-4 left-4 flex items-center gap-2 bg-red-500/10 text-red-400 hover:bg-red-600 hover:text-white px-4 py-2 rounded-full transition-all border border-red-500/20 z-50"
            >
                <Trash2 size={18} /> <span className="text-sm font-medium">Sil</span>
            </button>
            <div className="relative max-w-5xl max-h-[85vh] w-full flex items-center justify-center" onClick={(e) => e.stopPropagation()}>
                {selectedPhoto.type === 'video' ? (
                    <video src={selectedPhoto.url} className="max-w-full max-h-[85vh] rounded shadow-2xl" controls autoPlay />
                ) : (
                    <img src={selectedPhoto.url} className="max-w-full max-h-[85vh] object-contain rounded shadow-2xl" />
                )}
            </div>
        </div>
      )}

    </div>
  );
}
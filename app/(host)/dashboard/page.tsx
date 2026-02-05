"use client";
import React, { useState } from 'react';
// DÜZELTİLDİ: Eksik tüm ikonlar eklendi (MonitorPlay, Sparkles, ShieldCheck vs.)
import { 
  LayoutDashboard, Palette, Sliders, Crown, UserCheck, Power, Trash2, Check, Loader2, X, 
  MonitorPlay, Ban, Zap, ShieldCheck, Sparkles 
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { db } from "@/lib/firebase"; 
import { doc, deleteDoc } from "firebase/firestore"; 
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { THEMES } from "@/lib/themes";

// --- CUSTOM HOOKS ---
import { useEventData } from '@/hooks/useEventData';
import { useGuestManager } from '@/hooks/useGuestManager';

// Bileşenleri İçe Aktar
import OverviewTab from '@/components/dashboard/OverviewTab';
import GuestsTab from '@/components/dashboard/GuestsTab';
import SettingsTab from '@/components/dashboard/SettingsTab';

export default function Dashboard() {
  const router = useRouter();
  
  // 1. HOOKS: Tüm veri ve mantığı buradan çekiyoruz
  const { user, eventData, photos, messages, deleteMessage, loading, createEvent, endEvent, updateTheme } = useEventData();
  const [inspectingGuest, setInspectingGuest] = useState<any>(null); // Hangi misafir inceleniyor?
const [guestHistory, setGuestHistory] = useState<any[]>([]); // O misafirin geçmişi
const { fetchGuestHistory } = useGuestManager(eventData?.id); // Hook'tan fonksiyonu al

  // DÜZELTİLDİ: Sadece fonksiyonları değil, listeleri de çekiyoruz (pendingGuests, approvedGuests vb.)
  // Ve manuel state tanımlamalarını siliyoruz çünkü hook zaten veriyor.
  const { 
      pendingGuests, 
      approvedGuests, 
      bannedGuests,
      unbanGuest,
      guestCount, 
      guestMedias, 
      approveGuest, 
      banGuest,
      approveAllGuests, 
      rejectAllGuests
  } = useGuestManager(eventData?.id);

  // --- UI STATE ---
  const [activeTab, setActiveTab] = useState<'overview' | 'guests' | 'settings'>('overview');
  const [guestToBan, setGuestToBan] = useState<any>(null);  // UI & Actions State
  const [isUpdatingTheme, setIsUpdatingTheme] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<any>(null);
  
  // Modals State
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [showEndEventModal, setShowEndEventModal] = useState(false); 
  const [photoToDelete, setPhotoToDelete] = useState<string | null>(null); 
  const [successMessage, setSuccessMessage] = useState<string | null>(null); 
  const [linkCopied, setLinkCopied] = useState(false); 

  // Create Event Form State
  const [newEventName, setNewEventName] = useState("");
  const [newEventType, setNewEventType] = useState("wedding");
  const [isCreating, setIsCreating] = useState(false);

  // --- UI ACTIONS ---

  const onHandleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEventName) return;
    setIsCreating(true);
    try {
      await createEvent(newEventName, newEventType);
    } catch (error) {
      alert("Oluşturulamadı");
    } finally {
      setIsCreating(false);
    }
  };

  const onHandleEndEvent = async () => {
    try {
      await endEvent();
      setShowEndEventModal(false);
      setSuccessMessage("Etkinlik başarıyla sonlandırıldı.");
    } catch (error) {
      alert("Hata oluştu");
    }
  };

// dashboard/page.tsx içinde...

  const onHandleThemeSelect = async (theme: any, useFreePremiumChoice: boolean = false) => {
    if (theme.isUltimate && eventData.tier !== 'ultimate' && !useFreePremiumChoice && eventData.unlockedPremiumThemeId && eventData.unlockedPremiumThemeId !== theme.id) { 
        setShowUpgradeModal(true); return; 
    }
    
    setIsUpdatingTheme(true);
    try {
        await updateTheme(theme.id, useFreePremiumChoice); 
    } catch (error) {
        alert("Tema değişemedi");
    } finally {
        setIsUpdatingTheme(false);
    }
  }; 

// 2. FONKSİYON EKLE
const handleInspect = async (guest: any) => {
    setInspectingGuest(guest);
    const history = await fetchGuestHistory(guest.id, guest.deviceId);
    setGuestHistory(history);
};
  // Misafir İşlemleri
const onHandleApproveGuest = async (guest: any) => {
      await approveGuest(guest);
  };

const onHandleBanGuest = (guest: any) => {
    setGuestToBan(guest); 
};

  // executeBanGuest fonksiyonunda sadece ID'yi değil, tüm objeyi gönderiyoruz
const executeBanGuest = async () => {
    if (!guestToBan) return;
    await banGuest(guestToBan); // <--- DEĞİŞİKLİK BURADA (tüm objeyi gönderdik)
    setGuestToBan(null);
};

  // Medya Silme İşlemi
  const handleDeleteRequest = (photoId: string) => setPhotoToDelete(photoId);
  const executeDeletePhoto = async () => {
      if (!photoToDelete) return;
      try { 
          await deleteDoc(doc(db, "media", photoToDelete)); 
          if (selectedPhoto?.id === photoToDelete) setSelectedPhoto(null); 
          setPhotoToDelete(null); 
      } catch (error) { console.error(error); }
  }

  // ZIP İndirme
  const handleDownloadZip = async () => {
    if (photos.length === 0) return alert("Medya yok.");
    if (eventData.tier === 'free') { alert("Free pakette yok."); setActiveTab('settings'); return; }
    setIsDownloading(true);
    const zip = new JSZip();
    const folder = zip.folder(`${eventData.eventName}_Ani_Arsivi`);
    try {
        const promises = photos.map(async (photo: any) => {
            try { 
                const response = await fetch(photo.url); 
                const blob = await response.blob(); 
                const ext = photo.type === 'video' ? 'mp4' : 'jpg'; 
                folder?.file(`${photo.guestName}_${photo.id.substring(0,5)}.${ext}`, blob); 
            } catch (err) {}
        });
        await Promise.all(promises);
        const content = await zip.generateAsync({ type: "blob" });
        saveAs(content, `${eventData.eventName}_Arsiv.zip`);
    } catch (error) {} finally { setIsDownloading(false); }
  };

  const handleCopyLink = () => {
    if(typeof window !== "undefined") {
        navigator.clipboard.writeText(`${window.location.origin}/e/${eventData.id}`);
        setLinkCopied(true); setTimeout(() => setLinkCopied(false), 2000);
    }
  };

  // --- RENDER ---

  if (loading) return <div className="h-screen flex items-center justify-center"><Loader2 className="animate-spin text-indigo-600"/></div>;
  if (!user) { router.push("/login"); return null; } // Auth check

  // Event Creation View
  if (!eventData && !loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8">
            <h1 className="text-2xl font-bold mb-6 text-center text-gray-900">Etkinlik Oluştur</h1>
            <form onSubmit={onHandleCreateEvent} className="space-y-4">
                <input type="text" placeholder="Etkinlik Adı" className="w-full p-3 border rounded-xl text-gray-900" value={newEventName} onChange={e => setNewEventName(e.target.value)} required />
                <select className="w-full p-3 border rounded-xl bg-white text-gray-900" value={newEventType} onChange={e => setNewEventType(e.target.value)}><option value="wedding">💍 Düğün</option><option value="birthday">🎂 Doğum Günü</option><option value="corporate">💼 Kurumsal</option><option value="party">🎉 Parti</option><option value="other">🎈 Diğer</option></select>
                <button disabled={isCreating} className="w-full bg-indigo-600 text-white py-3 rounded-xl font-bold text-gray-900">{isCreating ? "..." : "Başla"}</button>
            </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-800 pb-20 font-sans relative">
      
      {/* HEADER */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50 px-4 md:px-6 py-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-bold">M</div>
            <div><h1 className="text-lg font-bold leading-tight">{eventData.eventName}</h1><p className="text-xs text-gray-500 uppercase font-semibold">{eventData.eventType}</p></div>
        </div>
        <div className="flex items-center gap-3">
            <span className={`text-xs font-bold px-3 py-1 rounded-full border flex items-center gap-1 ${eventData.tier === 'ultimate' ? 'bg-orange-50 text-orange-600 border-orange-200' : 'bg-gray-50 text-gray-600 border-gray-200'}`}>
                {eventData.tier === 'ultimate' ? <><Crown size={14}/> ULTIMATE</> : 'FREE'}
            </span>
        </div>
      </header>

      {/* NAVİGASYON */}
      <div className="bg-white border-b border-gray-200 sticky top-[73px] z-40 overflow-x-auto no-scrollbar">
          <div className="max-w-7xl mx-auto px-4 md:px-6 flex gap-6">
              <button onClick={() => setActiveTab('overview')} className={`py-4 text-sm font-bold flex items-center gap-2 border-b-2 transition-colors ${activeTab === 'overview' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-800'}`}><LayoutDashboard size={18} /> Genel Bakış</button>
              <button onClick={() => setActiveTab('guests')} className={`py-4 text-sm font-bold flex items-center gap-2 border-b-2 transition-colors relative ${activeTab === 'guests' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-800'}`}>
                  <UserCheck size={18} /> Misafirler & Onay
                  {pendingGuests.length > 0 && <span className="ml-1 bg-red-500 text-white text-[10px] px-1.5 py-0.5 rounded-full animate-pulse">{pendingGuests.length}</span>}
              </button>
              <button onClick={() => setActiveTab('settings')} className={`py-4 text-sm font-bold flex items-center gap-2 border-b-2 transition-colors ${activeTab === 'settings' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-800'}`}><Sliders size={18} /> Ayarlar</button>
          </div>
      </div>

      <main className="max-w-7xl mx-auto p-4 md:p-6">
        
        {activeTab === 'overview' && (
            <OverviewTab 
                photos={photos} 
                messages={messages} 
                onDeleteMessage={deleteMessage} 
                guestCount={guestCount} 
                eventData={eventData} 
                isDownloading={isDownloading}
                handleDownloadZip={handleDownloadZip}
                setSelectedPhoto={setSelectedPhoto}
            />
        )}

        {activeTab === 'guests' && (
            <GuestsTab 
                pendingGuests={pendingGuests}
                approvedGuests={approvedGuests}
                bannedGuests={bannedGuests}
                handleUnbanGuest={unbanGuest} 
                guestMedias={guestMedias}
                handleApproveGuest={onHandleApproveGuest}
                handleBanGuest={onHandleBanGuest}
                onInspect={handleInspect}
                handleApproveAll={() => approveAllGuests(pendingGuests)}
                handleRejectAll={() => rejectAllGuests(pendingGuests)}
            />
        )}

        {activeTab === 'settings' && (
            <SettingsTab 
                eventData={eventData}
                isUpdatingTheme={isUpdatingTheme}
                handleThemeSelect={onHandleThemeSelect}
                handleCopyLink={handleCopyLink}
                linkCopied={linkCopied}
                setShowUpgradeModal={setShowUpgradeModal}
                setShowEndEventModal={setShowEndEventModal}
                activeTabUpdater={setActiveTab}
                router={router}
            />
        )}

      </main>

      {/* GLOBAL MODALS */}
      
      {/* Lightbox Modal */}
      {selectedPhoto && (
        <div className="fixed inset-0 z-50 bg-black/95 flex justify-center items-center p-4 animate-in fade-in duration-200" onClick={() => setSelectedPhoto(null)}>
            <button className="absolute top-4 right-4 text-white p-2 transition-colors hover:text-gray-300"><X size={32}/></button>
            <button onClick={(e) => { e.stopPropagation(); handleDeleteRequest(selectedPhoto.id); }} className="absolute top-4 left-4 bg-red-500/20 hover:bg-red-600 text-red-400 hover:text-white px-4 py-2 rounded-full flex gap-2 transition-colors border border-red-500/20"><Trash2 size={18}/> Sil</button>
            <div className="max-w-5xl max-h-[85vh]">{selectedPhoto.type === 'video' ? <video src={selectedPhoto.url} controls autoPlay className="max-h-full rounded shadow-2xl"/> : <img src={selectedPhoto.url} className="max-h-full rounded shadow-2xl"/>}</div>
        </div>
      )}

      {/* Upgrade Modal (ZENGİN İÇERİKLİ) */}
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
                    <button onClick={() => { setShowUpgradeModal(false); setActiveTab('settings'); }} className="w-full bg-slate-900 text-white py-3.5 rounded-xl font-bold text-sm hover:bg-slate-800 transition-colors shadow-lg shadow-slate-200">Planları İncele</button>
                    <button onClick={() => setShowUpgradeModal(false)} className="w-full py-2 text-gray-500 text-xs font-medium hover:text-gray-800">Belki Daha Sonra</button>
                </div>
            </div>
        </div>
      )}
      
      {/* Delete Confirmation */}
      {photoToDelete && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setPhotoToDelete(null)}></div>
            <div className="relative bg-white w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
                <div className="p-6 text-center">
                    <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4"><Trash2 size={32} /></div>
                    <h2 className="text-xl font-bold text-gray-900 mb-2">Emin misin?</h2>
                    <p className="text-sm text-gray-500 mb-6">Bu fotoğrafı kalıcı olarak silmek üzeresiniz. Bu işlem geri alınamaz.</p>
                    <div className="flex gap-3">
                        <button onClick={() => setPhotoToDelete(null)} className="flex-1 py-3 font-bold rounded-xl bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors">Vazgeç</button>
                        <button onClick={executeDeletePhoto} className="flex-1 py-3 font-bold rounded-xl bg-red-600 text-white hover:bg-red-700 transition-colors shadow-lg shadow-red-200">Evet, Sil</button>
                    </div>
                </div>
            </div>
        </div>
      )}
      {guestToBan && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setGuestToBan(null)}></div>
            <div className="relative bg-white w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
                <div className="p-6 text-center">
                    <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Ban size={32} />
                    </div>
                    <h2 className="text-xl font-bold text-gray-900 mb-2">Misafiri Engelle?</h2>
                    <p className="text-sm text-gray-500 mb-6">
                        Bu misafiri engellemek üzeresiniz. Engellenen misafirler etkinliğe erişemez ve yeni yükleme yapamazlar.
                    </p>
                    <div className="flex gap-3">
                        <button 
                            onClick={() => setGuestToBan(null)} 
                            className="flex-1 py-3 font-bold rounded-xl bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors"
                        >
                            Vazgeç
                        </button>
                        <button 
                            onClick={executeBanGuest} 
                            className="flex-1 py-3 font-bold rounded-xl bg-red-600 text-white hover:bg-red-700 transition-colors shadow-lg shadow-red-200"
                        >
                            Engelle
                        </button>
                    </div>
                </div>
            </div>
        </div>
      )}
      {/* End Event Modal */}
      {showEndEventModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setShowEndEventModal(false)}></div>
            <div className="relative bg-white w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
                <div className="p-6 text-center">
                    <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4"><Power size={32} /></div>
                    <h2 className="text-xl font-bold text-gray-900 mb-2">Emin misiniz?</h2>
                    <p className="text-sm text-gray-500 mb-6">Etkinliği sonlandırmak üzeresiniz. Bu işlem geri alınamaz ve misafir erişimi kapatılacaktır.</p>
                    <div className="flex gap-3">
                        <button onClick={() => setShowEndEventModal(false)} className="flex-1 py-3 font-bold rounded-xl bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors">Vazgeç</button>
                        <button onClick={onHandleEndEvent} className="flex-1 py-3 font-bold rounded-xl bg-red-600 text-white hover:bg-red-700 transition-colors shadow-lg shadow-red-200">Evet, Bitir</button>
                    </div>
                </div>
            </div>
        </div>
      )}
{inspectingGuest && (
    <div className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
        <div className="bg-gray-100 w-full max-w-2xl h-[80vh] rounded-3xl overflow-hidden flex flex-col shadow-2xl relative">
            
            {/* HEADER */}
            <div className="bg-white p-4 border-b flex items-center justify-between sticky top-0 z-10">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center font-bold text-lg">
                        {inspectingGuest.guestName.charAt(0).toUpperCase()}
                    </div>
                    <div>
                        <h3 className="font-bold text-lg">{inspectingGuest.guestName}</h3>
                        <p className="text-xs text-gray-500">Toplam {guestHistory.length} aktivite</p>
                    </div>
                </div>
                <button onClick={() => setInspectingGuest(null)} className="p-2 hover:bg-gray-100 rounded-full"><X size={24} /></button>
            </div>

            {/* BODY (SCROLLABLE) */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
{guestHistory.map((item, i) => (
                    <div key={i} className="flex gap-4">
                        <div className="flex flex-col items-center">
                            <div className="w-3 h-3 bg-gray-300 rounded-full mt-2"></div>
                            <div className="w-0.5 h-full bg-gray-200 my-1"></div>
                        </div>
                        <div className="flex-1 pb-6">
                            <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
                                <p className="text-xs text-gray-400 mb-2 font-mono">
                                    {item.createdAt?.seconds ? new Date(item.createdAt.seconds * 1000).toLocaleTimeString() : 'Zaman yok'}
                                </p>
                                
                                {/* KONTROL BURADA DEĞİŞTİ: item.type yerine item.activityType */}
                                {item.activityType === 'media' ? (
                                    // MEDYA İSE (item.type burada 'video' veya 'image' olarak orijinal halinde duruyor)
                                    (item.type === 'video' || item.type.startsWith('video/')) ? (
                                        <div className="relative">
                                            <video src={item.url} controls className="w-full rounded-lg max-h-60 object-cover bg-black" />
                                            <div className="absolute top-2 right-2 bg-black/50 text-white text-[10px] px-2 py-1 rounded">Video</div>
                                        </div>
                                    ) : (
                                        <div className="relative">
                                            <img src={item.url} className="w-full rounded-lg max-h-60 object-contain bg-black/5" />
                                            <div className="absolute top-2 right-2 bg-black/50 text-white text-[10px] px-2 py-1 rounded">Fotoğraf</div>
                                        </div>
                                    )
                                ) : (
                                    // MESAJ İSE
                                    item.audioUrl ? (
                                        <div className="space-y-1">
                                            <div className="text-xs text-indigo-500 font-bold uppercase tracking-wider">Ses Kaydı</div>
                                            <audio src={item.audioUrl} controls className="w-full" />
                                        </div>
                                    ) : (
                                        <div className="space-y-1">
                                            <div className="text-xs text-gray-400 font-bold uppercase tracking-wider">Mesaj</div>
                                            <p className="text-gray-800 text-lg font-medium">"{item.text}"</p>
                                        </div>
                                    )
                                )}
                            </div>
                        </div>
                    </div>
                ))}
              
            </div>

            {/* FOOTER (ACTION) */}
            <div className="p-4 bg-white border-t flex gap-3">
                <button onClick={() => { onHandleBanGuest(inspectingGuest); setInspectingGuest(null); }} className="flex-1 py-3 font-bold text-red-600 bg-red-50 hover:bg-red-100 rounded-xl transition-colors">Reddet & Engelle</button>
                <button onClick={() => { onHandleApproveGuest(inspectingGuest); setInspectingGuest(null); }} className="flex-[2] py-3 font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-lg transition-colors flex items-center justify-center gap-2">
                    <Check size={20} /> Katılımcıyı Onayla
                </button>
            </div>
        </div>
    </div>
)}
      {/* Success Modal */}
      {successMessage && <div className="fixed inset-0 z-[90] flex justify-center items-center bg-black/60"><div className="bg-white p-6 rounded-xl text-center"><Check className="mx-auto text-green-500 mb-2" size={48}/><p>{successMessage}</p><button onClick={() => setSuccessMessage(null)} className="mt-4 bg-gray-900 text-white px-6 py-2 rounded-lg">Tamam</button></div></div>}

    </div>
  );
}
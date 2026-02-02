"use client";
import React, { useState, useEffect } from 'react';
import { 
  Share2, Download, Trash2, MonitorPlay, Settings, 
  Camera, Users, Loader2, Lock, X, Play, Maximize2,
  LayoutDashboard, Palette, CreditCard, Check, Sliders, Type, Crown, Star, Sparkles, Image as ImageIcon,
  Zap, Copy, ExternalLink, ShieldCheck,
  HelpCircle, AlertTriangle, Power, UserCheck, Ban, ThumbsUp, Clock 
} from 'lucide-react';
import { onAuthStateChanged } from "firebase/auth";
import { 
  collection, query, where, getDocs, 
  addDoc, serverTimestamp, onSnapshot, orderBy, doc, deleteDoc, updateDoc, writeBatch, limit 
} from "firebase/firestore";
import { useRouter } from 'next/navigation';
import { auth, db } from "@/lib/firebase"; 
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { THEMES } from "@/lib/themes";

// Bileşenleri İçe Aktar
import OverviewTab from '@/components/dashboard/OverviewTab';
import GuestsTab from '@/components/dashboard/GuestsTab';
import SettingsTab from '@/components/dashboard/SettingsTab';

export default function Dashboard() {
  const router = useRouter();
  
  // --- STATE ---
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [eventData, setEventData] = useState<any>(null);
  const [photos, setPhotos] = useState<any[]>([]);
  const [guestCount, setGuestCount] = useState<number | null>(null);
  
  // Tab Yönetimi
  const [activeTab, setActiveTab] = useState<'overview' | 'guests' | 'settings'>('overview');
  
  // Guest Management
  const [pendingGuests, setPendingGuests] = useState<any[]>([]);
  const [approvedGuests, setApprovedGuests] = useState<any[]>([]);
  const [guestMedias, setGuestMedias] = useState<Record<string, any>>({}); 

  // UI & Actions
  const [isUpdatingTheme, setIsUpdatingTheme] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<any>(null);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [showEndEventModal, setShowEndEventModal] = useState(false); 
  const [photoToDelete, setPhotoToDelete] = useState<string | null>(null); 
  const [successMessage, setSuccessMessage] = useState<string | null>(null); 
  const [linkCopied, setLinkCopied] = useState(false); 

  // Create Event Form
  const [newEventName, setNewEventName] = useState("");
  const [newEventType, setNewEventType] = useState("wedding");
  const [isCreating, setIsCreating] = useState(false);

  // --- 1. AUTH & EVENT DATA ---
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

                // Medyaları Çek
                const mediaQuery = query(collection(db, "media"), where("eventId", "==", eventId), orderBy("createdAt", "desc"));
                onSnapshot(mediaQuery, (snapshot) => {
                    setPhotos(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
                });
            }
        } catch (error) { console.error("Veri hatası:", error); }
      } else {
        router.push("/login");
      }
      setLoading(false);
    });
    return () => unsubscribeAuth();
  }, [router]);

  // --- 2. GUEST LISTENER ---
  useEffect(() => {
    if (!eventData?.id) return;
    const qGuests = query(collection(db, "guests"), where("eventId", "==", eventData.id));
    const unsubscribe = onSnapshot(qGuests, (snapshot) => {
        let rawGuests = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        const allGuests = rawGuests.filter((g: any) => g.hasUploaded === true);
        
        setPendingGuests(allGuests.filter((g: any) => g.status === 'pending'));
        setApprovedGuests(allGuests.filter((g: any) => g.status === 'approved'));
        setGuestCount(allGuests.length);

        allGuests.forEach(async (guest: any) => {
             if(guest.status === 'pending' && !guestMedias[guest.deviceId]) {
                 const qMedia = query(collection(db, "media"), where("deviceId", "==", guest.deviceId), orderBy("createdAt", "desc"), limit(1));
                 const mediaSnap = await getDocs(qMedia);
                 if(!mediaSnap.empty) setGuestMedias(prev => ({...prev, [guest.deviceId]: mediaSnap.docs[0].data()}));
             }
        });
    });
    return () => unsubscribe();
  }, [eventData?.id]);

  // --- ACTIONS ---
  const handleApproveGuest = async (guest: any) => {
      try {
          const batch = writeBatch(db);
          batch.update(doc(db, "guests", guest.id), { status: 'approved' });
          const qMedia = query(collection(db, "media"), where("deviceId", "==", guest.deviceId));
          const mediaSnaps = await getDocs(qMedia);
          mediaSnaps.forEach((doc) => batch.update(doc.ref, { isApproved: true }));
          await batch.commit();
      } catch (error) { console.error("Onay hatası:", error); }
  };

  const handleBanGuest = async (guestId: string) => {
      if(!confirm("Emin misin?")) return;
      try { await updateDoc(doc(db, "guests", guestId), { status: 'banned' }); } catch(e) { console.error(e); }
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEventName) return;
    setIsCreating(true);
    try {
      const expiresAt = new Date(); expiresAt.setDate(expiresAt.getDate() + 30); 
      const newEvent = { eventName: newEventName, eventType: newEventType, ownerId: user.uid, tier: "free", theme: "modern-indigo", createdAt: serverTimestamp(), expiresAt: expiresAt, status: 'active', slug: newEventName.toLowerCase().replace(/ /g, "-").replace(/[^\w-]+/g, "") };
      const docRef = await addDoc(collection(db, "events"), newEvent);
      setEventData({ id: docRef.id, ...newEvent });
    } catch (error) { console.error(error); } finally { setIsCreating(false); }
  };

  const handleEndEvent = async () => {
    if (!eventData?.id) return;
    try { await updateDoc(doc(db, "events", eventData.id), { status: 'ended' }); setEventData((prev: any) => ({ ...prev, status: 'ended' })); setShowEndEventModal(false); setSuccessMessage("Etkinlik sonlandırıldı."); } catch (error) { console.error(error); }
  };

  const handleThemeSelect = async (theme: any) => {
    if (theme.isUltimate && eventData.tier !== 'ultimate') { setShowUpgradeModal(true); return; }
    setIsUpdatingTheme(true);
    try { await updateDoc(doc(db, "events", eventData.id), { theme: theme.id }); setEventData({ ...eventData, theme: theme.id }); } catch (error) { console.error(error); } finally { setIsUpdatingTheme(false); }
  };

  const handleDeleteRequest = (photoId: string) => setPhotoToDelete(photoId);
  const executeDeletePhoto = async () => {
      if (!photoToDelete) return;
      try { await deleteDoc(doc(db, "media", photoToDelete)); if (selectedPhoto?.id === photoToDelete) setSelectedPhoto(null); setPhotoToDelete(null); } catch (error) { console.error(error); }
  }

  const handleDownloadZip = async () => {
    if (photos.length === 0) return alert("Medya yok.");
    if (eventData.tier === 'free') { alert("Free pakette yok."); setActiveTab('settings'); return; }
    setIsDownloading(true);
    const zip = new JSZip();
    const folder = zip.folder(`${eventData.eventName}_Ani_Arsivi`);
    try {
        const promises = photos.map(async (photo) => {
            try { const response = await fetch(photo.url); const blob = await response.blob(); const ext = photo.type === 'video' ? 'mp4' : 'jpg'; folder?.file(`${photo.guestName}_${photo.id.substring(0,5)}.${ext}`, blob); } catch (err) {}
        });
        await Promise.all(promises);
        const content = await zip.generateAsync({ type: "blob" });
        saveAs(content, `${eventData.eventName}_Arsiv.zip`);
    } catch (error) {} finally { setIsDownloading(false); }
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(`${window.location.origin}/e/${eventData.id}`);
    setLinkCopied(true); setTimeout(() => setLinkCopied(false), 2000);
  };

  if (loading) return <div className="h-screen flex items-center justify-center"><Loader2 className="animate-spin text-indigo-600"/></div>;

  // --- RENDER: EVENT CREATION ---
  if (!eventData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8">
            <h1 className="text-2xl font-bold mb-6 text-center text-gray-900">Etkinlik Oluştur</h1>
            <form onSubmit={handleCreateEvent} className="space-y-4">
                <input type="text" placeholder="Etkinlik Adı" className="w-full p-3 border rounded-xl" value={newEventName} onChange={e => setNewEventName(e.target.value)} required />
                <select className="w-full p-3 border rounded-xl bg-white" value={newEventType} onChange={e => setNewEventType(e.target.value)}><option value="wedding">💍 Düğün</option><option value="birthday">🎂 Doğum Günü</option><option value="corporate">💼 Kurumsal</option><option value="party">🎉 Parti</option><option value="other">🎈 Diğer</option></select>
                <button disabled={isCreating} className="w-full bg-indigo-600 text-white py-3 rounded-xl font-bold">{isCreating ? "..." : "Başla"}</button>
            </form>
        </div>
      </div>
    );
  }

  // --- RENDER: MAIN DASHBOARD ---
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

      {/* NAVİGASYON (3 TAB) */}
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
                guestMedias={guestMedias}
                handleApproveGuest={handleApproveGuest}
                handleBanGuest={handleBanGuest}
            />
        )}

        {activeTab === 'settings' && (
            <SettingsTab 
                eventData={eventData}
                isUpdatingTheme={isUpdatingTheme}
                handleThemeSelect={handleThemeSelect}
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

      {/* Upgrade Modal */}
{/* --- UPGRADE MODAL (ZENGİN İÇERİK) --- */}
      {showUpgradeModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setShowUpgradeModal(false)}></div>
            <div className="relative bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
                
                {/* Modal Header */}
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
                
                {/* Modal Body (Özellik Listesi) */}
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
      {/* TASARIMI GÜNCELLENEN SİLME MODALI */}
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
      
      {/* Success Modal */}
      {successMessage && <div className="fixed inset-0 z-[90] flex justify-center items-center bg-black/60"><div className="bg-white p-6 rounded-xl text-center"><Check className="mx-auto text-green-500 mb-2" size={48}/><p>{successMessage}</p><button onClick={() => setSuccessMessage(null)} className="mt-4 bg-gray-900 text-white px-6 py-2 rounded-lg">Tamam</button></div></div>}

    </div>
  );
}
 
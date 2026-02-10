// app/(host)/dashboard/page.tsx
"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useEventList } from "@/hooks/useEventList";
import { Loader2, Plus, Calendar, ArrowRight, LogOut, LayoutDashboard } from "lucide-react";
import { signOut } from "firebase/auth";
import { auth } from "@/lib/firebase";


export default function DashboardLobby() {
  const { user, events, loading, createNewEvent } = useEventList();
  const router = useRouter();
  
  // Modal ve Form State'leri
  const [isCreating, setIsCreating] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [newEventName, setNewEventName] = useState("");
  const [newEventType, setNewEventType] = useState("wedding");

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if(!newEventName) return;
    setIsCreating(true);
    try {
        const newId = await createNewEvent(newEventName, newEventType);
        router.push(`/dashboard/${newId}`); // Oluştur ve içine git
    } catch(err) {
        alert("Hata oluştu");
        setIsCreating(false);
    }
  };

  const handleLogout = async () => {
      await signOut(auth);
      router.push("/");
  };

// ✅ DOĞRUSU: Yönlendirme useEffect içinde yapılır
  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [user, loading, router]);

  // Yükleniyor veya kullanıcı yoksa (yönleniyorsa) boş dön
  if (loading) return <div className="h-screen flex items-center justify-center"><Loader2 className="animate-spin text-indigo-600"/></div>;
  if (!user) return null;
  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8 font-sans text-gray-800">
      {/* HEADER */}
      <header className="max-w-6xl mx-auto flex justify-between items-center mb-12">
        <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg">
                <LayoutDashboard size={20} />
            </div>
            <div>
                <h1 className="text-xl font-bold text-gray-900">Etkinliklerim</h1>
                <p className="text-xs text-gray-500">Hoş geldin, {user.displayName}</p>
            </div>
        </div>
        <button onClick={handleLogout} className="text-sm font-bold text-gray-500 hover:text-red-600 flex items-center gap-2 px-4 py-2 hover:bg-red-50 rounded-lg transition-colors">
            <LogOut size={16} /> Çıkış
        </button>
      </header>

      {/* İÇERİK */}
      <main className="max-w-6xl mx-auto">
        
        {/* EMPTY STATE (HİÇ ETKİNLİK YOKSA) */}
        {events.length === 0 ? (
            <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-gray-300">
                <div className="w-20 h-20 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center mx-auto mb-6">
                    <Calendar size={40} />
                </div>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">Henüz Etkinlik Yok</h2>
                <p className="text-gray-500 mb-8 max-w-md mx-auto">İlk etkinliğini oluşturarak anıları toplamaya başla. Sadece birkaç saniye sürer.</p>
                <button onClick={() => setShowModal(true)} className="bg-indigo-600 text-white px-8 py-4 rounded-xl font-bold hover:bg-indigo-700 transition-all shadow-lg hover:shadow-indigo-200 hover:-translate-y-1 flex items-center gap-2 mx-auto">
                    <Plus size={20} /> Etkinlik Oluştur
                </button>
            </div>
        ) : (
            <>
                {/* LİSTE VARSA */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {/* Kart: Yeni Oluştur */}
                    <button onClick={() => setShowModal(true)} className="group h-full min-h-[200px] border-2 border-dashed border-gray-300 rounded-2xl flex flex-col items-center justify-center text-gray-400 hover:border-indigo-500 hover:text-indigo-600 hover:bg-indigo-50/50 transition-all">
                        <div className="w-12 h-12 rounded-full bg-gray-100 group-hover:bg-indigo-100 flex items-center justify-center mb-3 transition-colors">
                            <Plus size={24} />
                        </div>
                        <span className="font-bold">Yeni Etkinlik</span>
                    </button>

                    {/* Kart: Mevcut Etkinlikler */}
                    {events.map(event => (
                        <div key={event.id} onClick={() => router.push(`/dashboard/${event.id}`)} className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all cursor-pointer group relative overflow-hidden">
                            <div className="flex justify-between items-start mb-4">
                                <span className={`text-[10px] font-bold px-2 py-1 rounded-md uppercase tracking-wide ${event.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                                    {event.status === 'active' ? 'Aktif' : 'Sonlandı'}
                                </span>
                                <span className="text-xs font-mono text-gray-400">
                                    {event.createdAt?.seconds ? new Date(event.createdAt.seconds * 1000).toLocaleDateString() : ''}
                                </span>
                            </div>
                            <h3 className="text-xl font-bold text-gray-900 mb-1 group-hover:text-indigo-600 transition-colors">{event.eventName}</h3>
                            <p className="text-sm text-gray-500 capitalize mb-6">{event.eventType}</p>
                            
                            <div className="flex items-center text-indigo-600 text-sm font-bold gap-1 group-hover:gap-2 transition-all">
                                Yönetime Git <ArrowRight size={16} />
                            </div>
                        </div>
                    ))}
                </div>
            </>
        )}
      </main>

      {/* CREATE MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
            <div className="bg-white w-full max-w-md p-8 rounded-3xl shadow-2xl relative">
                <button onClick={() => setShowModal(false)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">✕</button>
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Yeni Etkinlik</h2>
                <form onSubmit={handleCreate} className="space-y-4">
                    <div>
                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Etkinlik Adı</label>
                        <input autoFocus type="text" placeholder="Örn: Ayşe & Ali Düğün" className="w-full p-4 bg-gray-50 rounded-xl border-transparent focus:bg-white focus:border-indigo-600 focus:ring-0 border-2 transition-all font-bold text-gray-900" value={newEventName} onChange={e => setNewEventName(e.target.value)} />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Tür</label>
                        <select className="w-full p-4 bg-gray-50 rounded-xl border-transparent focus:bg-white focus:border-indigo-600 focus:ring-0 border-2 transition-all font-bold text-gray-900" value={newEventType} onChange={e => setNewEventType(e.target.value)}>
                            <option value="wedding">💍 Düğün</option>
                            <option value="birthday">🎂 Doğum Günü</option>
                            <option value="corporate">💼 Kurumsal</option>
                            <option value="party">🎉 Parti</option>
                        </select>
                    </div>
                    <button disabled={isCreating} className="w-full py-4 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 transition-all flex items-center justify-center gap-2">
                        {isCreating ? <Loader2 className="animate-spin" /> : "Oluştur ve Başla"}
                    </button>
                </form>
            </div>
        </div>
      )}
    </div>
  );
}
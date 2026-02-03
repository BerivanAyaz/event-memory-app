"use client";
import React from 'react';
import { Check, Play, Image as ImageIcon, ThumbsUp, Ban, MessageSquare, Mic, FileText, Loader2, Eye} from 'lucide-react';

interface GuestsTabProps {
  pendingGuests: any[];
  approvedGuests: any[];
  guestMedias: Record<string, any>; // Bu artık hem medya hem mesaj içerebilir (activity)
  onInspect: (guest: any) => void; // <--- BU SATIR ZATEN VAR, SORUN YOK
  handleApproveGuest: (guest: any) => void;
  handleBanGuest: (guest: any) => void;
  bannedGuests: any[];
  handleUnbanGuest: (guestId: string) => void;
}

// HATA BURADAYDI 👇: Fonksiyon parametrelerinde 'onInspect' eksikti!
export default function GuestsTab({ pendingGuests, approvedGuests, guestMedias, bannedGuests, handleUnbanGuest, onInspect, handleApproveGuest, handleBanGuest }: GuestsTabProps) {
  return (
    <div className="animate-in fade-in duration-300 space-y-10">
      
      {/* 1. ONAY BEKLEYENLER */}
      <div>
        <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
          <div className="w-2 h-2 bg-orange-500 rounded-full animate-pulse"></div>
          Onay Bekleyenler ({pendingGuests.length})
        </h3>
        
        {pendingGuests.length === 0 ? (
          <div className="bg-white p-12 rounded-xl border border-dashed border-gray-300 text-center text-gray-400">
            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-3">
              <Check size={32} className="opacity-30" />
            </div>
            <p className="font-medium">Süper! Şu an onay bekleyen yeni misafir yok.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {pendingGuests.map(guest => {
              // useGuestManager'dan gelen "en son aktivite" verisi
              const activity = guestMedias[guest.deviceId]; 

              return (
                <div key={guest.id} className="bg-white rounded-xl border border-orange-200 shadow-sm overflow-hidden flex flex-col hover:shadow-md transition-shadow">
                  <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-orange-50/30">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-white border border-orange-100 rounded-full flex items-center justify-center font-bold text-orange-600 text-lg shadow-sm">
                        {guest.guestName.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <h4 className="font-bold text-gray-900">{guest.guestName}</h4>
                        <p className="text-xs text-gray-500">Yeni Katıldı</p>
                      </div>
                    </div>
                  </div>
                  
                  {/* ÖNİZLEME ALANI (AKILLI VİTRİN) */}
                  <div className="h-48 bg-gray-50 relative flex items-center justify-center overflow-hidden group/preview">
                    {activity ? (
                      (activity.type === 'media' || activity.type === 'image' || activity.type === 'video') ? (
                        // --- DURUM A: EN SON MEDYA YÜKLENDİYSE ---
                        <div className="relative w-full h-full">
                           {/* Video kontrolü (mimeType veya type ile) */}
                           {(activity.mimeType?.startsWith('video') || activity.url?.includes('.mp4') || activity.type === 'video') ? (
                              <>
                                <img src={activity.thumbnailUrl || activity.url} className="w-full h-full object-cover opacity-90" />
                                <div className="absolute inset-0 flex items-center justify-center">
                                  <div className="bg-black/30 p-3 rounded-full backdrop-blur-sm">
                                    <Play className="text-white" size={24} fill="currentColor" />
                                  </div>
                                </div>
                              </>
                           ) : (
                              <img src={activity.url} className="w-full h-full object-cover" />
                           )}
                        </div>
                      ) : (
                        // --- DURUM B: EN SON MESAJ/SES GELDİYSE ---
                        <div className="flex flex-col items-center gap-3 text-gray-500 p-6 text-center w-full">
                            <div className="bg-white p-4 rounded-full shadow-sm border border-gray-100">
                                {activity.audioUrl ? (
                                    <Mic size={32} className="text-indigo-500" />
                                ) : (
                                    <MessageSquare size={32} className="text-indigo-500" />
                                )}
                            </div>
                            <div className="max-w-full">
                                <p className="text-sm font-bold text-gray-800 mb-1">
                                    {activity.audioUrl ? 'Sesli Mesaj' : 'Yazılı Mesaj'}
                                </p>
                                {!activity.audioUrl && (
                                    <p className="text-xs text-gray-500 line-clamp-2 px-4 italic">
                                        "{activity.text}"
                                    </p>
                                )}
                            </div>
                        </div>
                      )
                    ) : (
                      // --- DURUM C: VERİ YÜKLENİYORSA ---
                      <div className="flex flex-col items-center gap-2 opacity-40">
                        <Loader2 className="animate-spin" />
                        <p className="text-xs">Yükleniyor...</p>
                      </div>
                    )}

                    {/* İNCELEME BUTONU (HOVERDA ÇIKAR) */}
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/preview:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-[2px]">
                        <button 
                            onClick={() => onInspect(guest)}
                            className="bg-white text-gray-900 px-5 py-2.5 rounded-full font-bold text-sm shadow-lg flex items-center gap-2 transform hover:scale-105 transition-transform"
                        >
                            <Eye size={16} /> İncele
                        </button>
                    </div>
                    
                    {/* Alt Bilgi Çubuğu */}
                    <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/60 to-transparent p-3 pt-8 text-white pointer-events-none">
                      <p className="text-[10px] font-medium opacity-90 uppercase tracking-wide flex items-center gap-1">
                        {activity?.type === 'message' ? <FileText size={10}/> : <ImageIcon size={10}/>}
                        Son Hareket
                      </p>
                    </div>
                  </div>

                  <div className="p-4 flex gap-3 mt-auto bg-white">
                    <button onClick={() => handleBanGuest(guest)} className="flex-1 py-2.5 rounded-lg border border-gray-200 text-gray-500 text-sm font-bold hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-colors">Reddet</button>
                    <button onClick={() => handleApproveGuest(guest)} className="flex-1 py-2.5 rounded-lg bg-indigo-600 text-white text-sm font-bold hover:bg-indigo-700 shadow-md shadow-indigo-200 transition-all active:scale-95 flex items-center justify-center gap-2">
                      <ThumbsUp size={16} /> Onayla
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      <hr className="border-gray-200" />

      {/* 2. ONAYLI MİSAFİRLER (AYNEN KORUNDU) */}
      <div>
        <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
          <div className="w-2 h-2 bg-green-500 rounded-full"></div>
          Onaylı Misafir Listesi ({approvedGuests.length})
        </h3>
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-50 text-gray-500 font-medium border-b border-gray-100">
                <tr>
                  <th className="px-6 py-4">İsim</th>
                  <th className="px-6 py-4 text-right">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {approvedGuests.length === 0 ? (
                  <tr><td colSpan={4} className="px-6 py-8 text-center text-gray-400">Henüz onaylı misafir yok.</td></tr>
                ) : approvedGuests.map(guest => (
                  <tr key={guest.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center font-bold text-xs">
                          {guest.guestName.charAt(0).toUpperCase()}
                        </div>
                        <span className="font-medium text-gray-900">{guest.guestName}</span>
                      </div>
                    </td>
                  
                    <td className="px-6 py-4 text-right">
                      <button onClick={() => handleBanGuest(guest)} className="text-gray-400 hover:text-red-600 hover:bg-red-50 p-2 rounded-lg transition-all" title="Kullanıcıyı Engelle"><Ban size={18} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      {/* 3. ENGELLENENLER (GRAVEYARD - MODERN DESIGN) */}
      {bannedGuests.length > 0 && (
        <div className="pt-8 border-t border-gray-100">
            <h3 className="text-lg font-bold text-gray-800 mb-6 flex items-center gap-2 opacity-80">
                <div className="bg-red-100 p-1.5 rounded-full">
                    <Ban size={16} className="text-red-600" />
                </div>
                Engellenenler Listesi ({bannedGuests.length})
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 opacity-75 hover:opacity-100 transition-opacity">
                {bannedGuests.map(guest => (
                    <div key={guest.id} className="bg-red-50/50 border border-red-100 rounded-xl p-4 flex items-center justify-between group hover:bg-red-50 hover:border-red-200 transition-all">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-white border border-red-100 rounded-full flex items-center justify-center font-bold text-red-400 text-lg shadow-sm">
                                {guest.guestName.charAt(0).toUpperCase()}
                            </div>
                            <div>
                                <h4 className="font-bold text-gray-800 text-sm">{guest.guestName}</h4>
                                {/* <p className="text-[10px] font-mono text-red-400 mt-0.5">
                                    {guest.lastSeen?.seconds ? new Date(guest.lastSeen.seconds * 1000).toLocaleDateString() : 'Tarih Yok'}
                                </p> */}
                            </div>
                        </div>
                        
                        <button 
                            onClick={() => handleUnbanGuest(guest.id)} 
                            className="bg-white text-gray-600 px-4 py-2 rounded-lg text-xs font-bold border border-gray-200 shadow-sm hover:text-indigo-600 hover:border-indigo-200 hover:shadow-md transition-all active:scale-95 flex items-center gap-2"
                        >
                            <Check size={14} className="text-indigo-500" />
                            Engeli Kaldır
                        </button>
                    </div>
                ))}
            </div>
        </div>
      )}
    </div>
  );
}
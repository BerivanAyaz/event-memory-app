"use client";
import React, { useState } from 'react';
import { Camera, Users, MonitorPlay, Download, Loader2, Play, Lock, MessageSquare, Mic, Trash2, LayoutGrid, List, Crown, Copy, Check, ExternalLink } from 'lucide-react';
import QRCode from "react-qr-code";
import LikeButton from "@/components/LikeButton"; // Yolun doğru olduğundan emin ol
import AudioPlayer from "@/components/guest/AudioPlayer"; // Guest klasöründeki player'ı kullanabiliriz

interface OverviewTabProps {
  photos: any[];
  messages: any[];
  onDeleteMessage: (id: string) => void;
  guestCount: number | null;
  eventData: any;
  isDownloading: boolean;
  handleDownloadZip: () => void;
  setSelectedPhoto: (photo: any) => void;
  handleCopyLink: () => void;
  linkCopied: boolean;
}

export default function OverviewTab({ photos, messages, onDeleteMessage, guestCount, eventData, isDownloading, handleDownloadZip, setSelectedPhoto, handleCopyLink, linkCopied }: OverviewTabProps) {
  
// GÖRÜNÜM MODU STATE'İ
  const [viewMode, setViewMode] = useState<'gallery' | 'guestbook'>('gallery');
  
  // MODAL STATE'LERİ (YENİ)
  const [showPremiumAlert, setShowPremiumAlert] = useState(false);
  const [messageToDelete, setMessageToDelete] = useState<string | null>(null);

  // İNDİRME BUTONU MANTIĞI
  const onDownloadClick = () => {
      if (eventData.tier === 'free') {
          setShowPremiumAlert(true); // Free ise modal aç
      } else {
          handleDownloadZip(); // Değilse indir
      }
  };
    // SİLME BUTONU MANTIĞI
      const confirmDelete = async () => {
          if (messageToDelete) {
              await onDeleteMessage(messageToDelete);
              setMessageToDelete(null); // Modalı kapat
          }
      };
      
  return (
    <>
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in duration-300 relative">
    
     {/* --- SOL KOLON (İSTATİSTİKLER) --- */}
      <section className="space-y-4">
        {/* İstatistik Kartı */}
        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
             <div className="flex items-center gap-3">
                <div className="bg-indigo-50 p-2.5 rounded-lg text-indigo-600"><Camera size={20} /></div>
                <div><p className="text-xs text-gray-500 font-bold uppercase">Medyalar</p><p className="text-2xl font-bold">{photos.length}</p></div>
             </div>
             <div className="h-8 w-px bg-gray-100"></div>
             <div className="flex items-center gap-3">
                <div className="bg-orange-50 p-2.5 rounded-lg text-orange-600"><MessageSquare size={20} /></div>
                <div><p className="text-xs text-gray-500 font-bold uppercase">Mesajlar</p><p className="text-2xl font-bold">{messages?.length || 0}</p></div>
             </div>
          </div>
          <div className="pt-4 border-t border-gray-100 flex items-center gap-3">
            <div className="bg-green-50 p-2.5 rounded-lg text-green-600"><Users size={20} /></div>
            <div>
              <p className="text-xs text-gray-500 font-bold uppercase">Toplam Misafir</p>
              <p className="text-xl font-bold">{guestCount === null ? <Loader2 className="animate-spin h-5 w-5 text-gray-400" /> : guestCount}</p>
            </div>
          </div>
        </div>
       <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm space-y-4">
            <h3 className="font-bold text-gray-800 text-sm">QR Kod & Davet</h3>
            
            <div className="flex justify-center bg-gray-50 p-4 rounded-xl border border-dashed border-gray-300">
                <QRCode value={`https://memtropy.app/e/${eventData.id}`} size={120} />
            </div>

            <div className="space-y-2">
                <div className="flex gap-2">
                    <div className="flex-1 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-xs text-gray-600 truncate font-mono flex items-center">
                        {typeof window !== 'undefined' ? window.location.origin : ''}/e/{eventData.id}
                    </div>
                    <button onClick={handleCopyLink} className="bg-indigo-600 text-white px-3 py-2 rounded-lg font-bold text-xs hover:bg-indigo-700 transition-colors flex items-center gap-1">
                        {linkCopied ? <Check size={14} /> : <Copy size={14} />}
                    </button>
                </div>
                
                <button onClick={() => window.open(`/e/${eventData.id}`, '_blank')} className="w-full text-xs font-bold text-gray-600 bg-white border border-gray-200 px-3 py-2.5 rounded-lg hover:bg-gray-50 transition-colors flex items-center justify-center gap-2">
                    <ExternalLink size={14}/> Misafir Sayfasını Aç
                </button>
            </div>
        </div>
        {/* ----------------------------------------------------------------- */}

      </section>

      {/* --- SAĞ KOLON (İÇERİK ALANI) --- */}
      <section className="lg:col-span-2 space-y-6">
        
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm min-h-[600px] flex flex-col">
          
          {/* HEADER & SWITCHER */}
          <div className="p-4 border-b border-gray-100 flex items-center justify-between">
            <div className="flex bg-gray-100 p-1 rounded-lg">
                <button 
                    onClick={() => setViewMode('gallery')}
                    className={`px-4 py-2 rounded-md text-sm font-bold flex items-center gap-2 transition-all ${viewMode === 'gallery' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                >
                    <LayoutGrid size={16} /> Galeri
                </button>
                <button 
                    onClick={() => setViewMode('guestbook')}
                    className={`px-4 py-2 rounded-md text-sm font-bold flex items-center gap-2 transition-all ${viewMode === 'guestbook' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                >
                    <List size={16} /> Defter
                </button>
            </div>
            
            <div className="bg-green-100 text-green-700 text-xs font-bold px-2 py-1 rounded-md flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></span> Canlı
            </div>
          </div>

          {/* İÇERİK */}
          <div className="p-4 flex-grow bg-gray-50/50">
            
            {/* MOD 1: GALERİ (FOTOĞRAFLAR) */}
            {viewMode === 'gallery' && (
                 photos.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center opacity-40 min-h-[400px]">
                      <div className="bg-gray-100 p-4 rounded-full mb-3"><Camera size={32} className="text-gray-400"/></div>
                      <p className="text-gray-500 font-medium">Henüz anı paylaşılmadı.</p>
                    </div>
                ) : (
                   <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                       {photos.map((photo) => (
                         <div key={photo.id} onClick={() => setSelectedPhoto(photo)} className="group relative aspect-square bg-gray-200 rounded-lg overflow-hidden cursor-pointer shadow-sm hover:shadow-md transition-all">
                             {photo.type === 'video' ? (
                               <video src={photo.url + "#t=0.5"} className="w-full h-full object-cover" preload="metadata" />
                             ) : (
                               <img src={photo.url} loading="lazy" className="w-full h-full object-cover" />
                             )}
                             
                             {photo.type === 'video' && (
                               <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
                                 <div className="bg-black/30 backdrop-blur-md p-2 rounded-full border border-white/30">
                                   <Play size={20} fill="currentColor" className="text-white translate-x-0.5" />
                                 </div>
                               </div>
                             )}
                             
                             {!photo.isApproved && (
                               <div className="absolute top-2 left-2 z-20 bg-orange-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded shadow-sm">
                                   Onay Bekliyor
                               </div>
                             )}

                             <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-between p-3">
                               <p className="text-white text-xs font-bold truncate">{photo.guestName}</p>
                             </div>
                         </div>
                       ))}
                   </div>
                )
            )}

            {/* MOD 2: DEFTER (MESAJLAR & SESLER) */}
            {viewMode === 'guestbook' && (
                (!messages || messages.length === 0) ? (
                    <div className="h-full flex flex-col items-center justify-center text-center opacity-40 min-h-[400px]">
                      <div className="bg-gray-100 p-4 rounded-full mb-3"><MessageSquare size={32} className="text-gray-400"/></div>
                      <p className="text-gray-500 font-medium">Henüz mesaj yazılmadı.</p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {messages.map((msg) => (
                            <div key={msg.id} className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex gap-4 group hover:shadow-md transition-shadow relative">
                                {/* Silme Butonu (Değişti: Modalı tetikler) */}
                                <button 
                                    onClick={() => setMessageToDelete(msg.id)} // <--- YENİ
                                    className="absolute top-4 right-4 text-gray-300 hover:text-red-500 hover:bg-red-50 p-2 rounded-full transition-all opacity-0 group-hover:opacity-100"
                                >
                                    <Trash2 size={16} />
                                </button>

                                {/* Avatar */}
                                <div className="flex-shrink-0">
                                    <div className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-white shadow-sm" style={{ backgroundColor: '#6366f1' }}>
                                        {msg.guestName.charAt(0).toUpperCase()}
                                    </div>
                                </div>

                                {/* İçerik */}
                                <div className="flex-grow">
                                    <div className="flex items-center gap-2 mb-1">
                                        <h4 className="font-bold text-gray-900 text-sm">{msg.guestName}</h4>
                                        <span className="text-xs text-gray-400 font-mono">
                                            {msg.createdAt?.seconds ? new Date(msg.createdAt.seconds * 1000).toLocaleString() : ''}
                                        </span>
                                        {!msg.isApproved && <span className="bg-orange-100 text-orange-600 text-[10px] px-1.5 rounded font-bold">Onaysız</span>}
                                    </div>

                                    {/* Mesaj Tipi: Ses veya Yazı */}
                                    {msg.type === 'audio' && msg.audioUrl ? (
                                        <div className="w-full max-w-sm">
                                            <AudioPlayer 
                                                url={msg.audioUrl} 
                                                duration={msg.audioDuration} 
                                                primaryColor="#6366f1" 
                                                isDarkMode={false} 
                                            />
                                        </div>
                                    ) : (
                                        <p className="text-gray-700 text-sm leading-relaxed whitespace-pre-wrap">
                                            {msg.text}
                                        </p>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )
            )}

          </div>
        </div>
            {/* İndirme Kartı */}
        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
          <h3 className="font-bold text-gray-800 mb-4 text-sm">Arşivi İndir</h3>
           <button 
            onClick={onDownloadClick} // YENİ FONKSİYON
            disabled={isDownloading || photos.length === 0}
            className="w-full flex items-center justify-center gap-2 bg-gray-50 hover:bg-gray-100 py-3 rounded-xl text-sm font-medium transition text-gray-700 border border-gray-200 disabled:opacity-50"
          >
            {isDownloading ? <Loader2 size={18} className="animate-spin" /> : <Download size={18} />}
            {isDownloading ? "Paketleniyor..." : "Tümünü ZIP İndir"}
          </button>
        </div>
        {/* Canlı Duvar Kartı */}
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
      </section>

    </div>
    
      {/* --- MODALLAR --- */}

      {/* 1. PREMIUM UYARI MODALI */}
      {showPremiumAlert && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 animate-in fade-in duration-200">
            <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowPremiumAlert(false)}></div>
            <div className="relative bg-white w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300 border-2 border-amber-100">
                <div className="p-6 text-center">
                    <div className="w-16 h-16 bg-amber-50 text-amber-500 rounded-full flex items-center justify-center mx-auto mb-4 border border-amber-100 shadow-sm">
                        <Crown size={32} fill="currentColor" className="opacity-80" />
                    </div>
                    <h2 className="text-xl font-bold text-gray-900 mb-2">Ultimate Özellik</h2>
                    <p className="text-sm text-gray-500 mb-6">
                        Tüm anıları toplu olarak ZIP formatında indirmek için Ultimate pakete geçiş yapmalısınız.
                    </p>
                    <button 
                        onClick={() => setShowPremiumAlert(false)} 
                        className="w-full py-3 font-bold rounded-xl bg-gray-900 text-white hover:bg-gray-800 transition-colors shadow-lg"
                    >
                        Tamam
                    </button>
                </div>
            </div>
        </div>
      )}

      {/* 2. MESAJ SİLME ONAY MODALI */}
      {messageToDelete && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 animate-in fade-in duration-200">
            <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setMessageToDelete(null)}></div>
            <div className="relative bg-white w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
                <div className="p-6 text-center">
                    <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Trash2 size={32} />
                    </div>
                    <h2 className="text-xl font-bold text-gray-900 mb-2">Mesajı Sil?</h2>
                    <p className="text-sm text-gray-500 mb-6">
                        Bu mesaj kalıcı olarak silinecektir. Bu işlem geri alınamaz.
                    </p>
                    <div className="flex gap-3">
                        <button 
                            onClick={() => setMessageToDelete(null)} 
                            className="flex-1 py-3 font-bold rounded-xl bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors"
                        >
                            Vazgeç
                        </button>
                        <button 
                            onClick={confirmDelete} 
                            className="flex-1 py-3 font-bold rounded-xl bg-red-600 text-white hover:bg-red-700 transition-colors shadow-lg shadow-red-200"
                        >
                            Evet, Sil
                        </button>
                    </div>
                </div>
            </div>
        </div>
 )}
    </>
  );}
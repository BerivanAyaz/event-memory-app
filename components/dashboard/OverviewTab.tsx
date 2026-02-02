"use client";
import React from 'react';
import { Camera, Users, MonitorPlay, Download, Loader2, Play, Lock, Clock } from 'lucide-react';
import LikeButton from "@/components/LikeButton"; // Yolun doğru olduğundan emin ol

interface OverviewTabProps {
  photos: any[];
  guestCount: number | null;
  eventData: any;
  isDownloading: boolean;
  handleDownloadZip: () => void;
  setSelectedPhoto: (photo: any) => void;
}

export default function OverviewTab({ photos, guestCount, eventData, isDownloading, handleDownloadZip, setSelectedPhoto }: OverviewTabProps) {
  return (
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
            <div>
              <p className="text-sm text-gray-500">Misafir</p>
              <p className="text-2xl font-bold">{guestCount === null ? <Loader2 className="animate-spin h-5 w-5 text-gray-400" /> : guestCount}</p>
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
                        <video src={photo.url + "#t=0.5"} className="w-full h-full object-cover" preload="metadata" />
                      ) : (
                        <img src={photo.url} loading="lazy" className="w-full h-full object-cover" />
                      )}
                      
                      {photo.type === 'video' && (
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
                          <div className="bg-black/30 backdrop-blur-md p-3 rounded-full border border-white/30 shadow-lg group-hover:scale-110 transition-transform duration-300">
                            <Play size={28} fill="currentColor" className="text-white translate-x-0.5" />
                          </div>
                        </div>
                      )}

                      {!photo.isApproved && (
                        <div className="absolute top-2 left-2 z-20">
                          <span className="bg-orange-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded flex items-center gap-1 shadow-sm">
                            <Clock size={10} /> Onay Bekliyor
                          </span>
                        </div>
                      )}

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
  );
}
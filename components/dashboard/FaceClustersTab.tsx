"use client";

import React, { useState, useMemo } from "react";
import { Sparkles, Users, Image as ImageIcon, Edit3, Check, ArrowLeft, Play, Cpu } from "lucide-react";
import { clusterEventFaces, FaceCluster } from "@/lib/faceRecognition";

interface FaceClustersTabProps {
  photos: any[];
  setSelectedPhoto: (photo: any) => void;
}

export default function FaceClustersTab({ photos, setSelectedPhoto }: FaceClustersTabProps) {
  const [selectedClusterId, setSelectedClusterId] = useState<string | null>(null);
  const [customNames, setCustomNames] = useState<Record<string, string>>({});
  const [editingClusterId, setEditingClusterId] = useState<string | null>(null);
  const [nameInput, setNameInput] = useState<string>("");

  const clusters: FaceCluster[] = useMemo(() => {
    const imageMedias = photos.filter((p) => p.type === "image" || !p.type);
    return clusterEventFaces(imageMedias, 0.55);
  }, [photos]);

  const totalAnalyzedPhotos = useMemo(() => {
    return photos.filter(
      (p) =>
        (Array.isArray(p.faceEmbeddings) && p.faceEmbeddings.length > 0) ||
        (Array.isArray(p.faceDescriptors) && p.faceDescriptors.length > 0)
    ).length;
  }, [photos]);


  const selectedCluster = useMemo(() => {
    if (!selectedClusterId) return null;
    return clusters.find((c) => c.clusterId === selectedClusterId) || null;
  }, [clusters, selectedClusterId]);

  const selectedClusterPhotos = useMemo(() => {
    if (!selectedCluster) return [];
    return photos.filter((p) => selectedCluster.mediaIds.includes(p.id));
  }, [photos, selectedCluster]);

  const handleStartRename = (e: React.MouseEvent, cluster: FaceCluster, index: number) => {
    e.stopPropagation();
    setEditingClusterId(cluster.clusterId);
    setNameInput(customNames[cluster.clusterId] || `Kişi #${index + 1}`);
  };

  const handleSaveRename = (e: React.FormEvent | React.MouseEvent, clusterId: string) => {
    e.stopPropagation();
    if (nameInput.trim()) {
      setCustomNames((prev) => ({ ...prev, [clusterId]: nameInput.trim() }));
    }
    setEditingClusterId(null);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-300">
      <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <Sparkles size={24} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-gray-900">AI Kişi Albümleri (Face Clustering)</h2>
              <span className="bg-indigo-100 text-indigo-700 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">
                Edge AI - 128D
              </span>
            </div>
            <p className="text-sm text-gray-500 mt-1">
              Fotoğraflardan çıkarılan 128-boyutlu yüz öznitelik vektörleri Öklid mesafesi (d &lt; 0.55) ile otomatik olarak kişi bazlı gruplanır.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 bg-gray-50 px-4 py-3 rounded-xl border border-gray-100 shrink-0">
          <div className="text-center">
            <p className="text-[11px] font-bold text-gray-400 uppercase">Tespit Edilen Kişi</p>
            <p className="text-xl font-bold text-indigo-600">{clusters.length}</p>
          </div>
          <div className="h-8 w-px bg-gray-200" />
          <div className="text-center">
            <p className="text-[11px] font-bold text-gray-400 uppercase">Analiz Edilen Kare</p>
            <p className="text-xl font-bold text-gray-800">{totalAnalyzedPhotos}</p>
          </div>
        </div>
      </div>

      {clusters.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-gray-300 p-12 text-center">
          <div className="w-16 h-16 bg-indigo-50 text-indigo-500 rounded-full flex items-center justify-center mx-auto mb-4">
            <Cpu size={32} />
          </div>
          <h3 className="text-lg font-bold text-gray-900 mb-2">
            Yüz Öznitelik Kümeleme Motoru Hazır
          </h3>
          <p className="text-sm text-gray-500 max-w-md mx-auto leading-relaxed">
            Etkinliğe yüz içeren fotoğraflar yüklendikçe, tarayıcı tabanlı yapay zekâ motoru her yüzün 128-boyutlu vektörünü çıkararak kişileri burada otomatik albümler halinde listeler.
          </p>
        </div>
      ) : selectedCluster ? (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-6">
          <div className="flex items-center justify-between border-b border-gray-100 pb-4">
            <button
              onClick={() => setSelectedClusterId(null)}
              className="flex items-center gap-2 text-sm font-bold text-gray-600 hover:text-indigo-600 transition-colors"
            >
              <ArrowLeft size={18} /> Tüm Kişilere Dön
            </button>
            <div className="flex items-center gap-2">
              <span className="font-bold text-gray-900">
                {customNames[selectedCluster.clusterId] ||
                  `Kişi #${clusters.findIndex((c) => c.clusterId === selectedCluster.clusterId) + 1}`}
              </span>
              <span className="bg-indigo-50 text-indigo-600 text-xs font-bold px-2.5 py-1 rounded-full">
                {selectedClusterPhotos.length} Fotoğraf
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {selectedClusterPhotos.map((photo) => (
              <div
                key={photo.id}
                onClick={() => setSelectedPhoto(photo)}
                className="group relative aspect-square bg-gray-100 rounded-xl overflow-hidden cursor-pointer border border-gray-200 shadow-sm hover:shadow-md transition-all"
              >
                {photo.type === "video" ? (
                  <>
                    <img
                      src={photo.thumbnailUrl || photo.url}
                      alt={photo.guestName}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                      <Play size={24} className="text-white fill-white" />
                    </div>
                  </>
                ) : (
                  <img
                    src={photo.url}
                    alt={photo.guestName}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                )}
                <div className="absolute inset-x-0 bottom-0 p-2.5 bg-gradient-to-t from-black/70 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                  <p className="text-white text-xs font-bold truncate">{photo.guestName}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
          {clusters.map((cluster, index) => {
            const displayName = customNames[cluster.clusterId] || `Kişi #${index + 1}`;
            const isEditing = editingClusterId === cluster.clusterId;

            return (
              <div
                key={cluster.clusterId}
                onClick={() => setSelectedClusterId(cluster.clusterId)}
                className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm hover:shadow-lg hover:border-indigo-300 transition-all cursor-pointer group flex flex-col"
              >
                <div className="aspect-square bg-gray-100 relative overflow-hidden">
                  {cluster.sampleThumbnailUrl ? (
                    <img
                      src={cluster.sampleThumbnailUrl}
                      alt={displayName}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-400">
                      <Users size={36} />
                    </div>
                  )}
                  <div className="absolute top-3 right-3 bg-black/65 backdrop-blur-md text-white text-[11px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1">
                    <ImageIcon size={12} />
                    {cluster.mediaIds.length}
                  </div>
                </div>

                <div className="p-3.5 flex items-center justify-between gap-2 bg-white mt-auto">
                  {isEditing ? (
                    <form
                      onSubmit={(e) => handleSaveRename(e, cluster.clusterId)}
                      onClick={(e) => e.stopPropagation()}
                      className="flex items-center gap-1.5 w-full"
                    >
                      <input
                        autoFocus
                        type="text"
                        value={nameInput}
                        onChange={(e) => setNameInput(e.target.value)}
                        className="w-full text-xs font-bold border border-indigo-300 rounded-lg px-2 py-1.5 outline-none focus:ring-2 focus:ring-indigo-200"
                      />
                      <button
                        type="submit"
                        className="p-1.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 shrink-0"
                      >
                        <Check size={14} />
                      </button>
                    </form>
                  ) : (
                    <>
                      <span className="text-sm font-bold text-gray-800 truncate">{displayName}</span>
                      <button
                        type="button"
                        onClick={(e) => handleStartRename(e, cluster, index)}
                        className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors shrink-0"
                        title="İsim Ver"
                      >
                        <Edit3 size={14} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
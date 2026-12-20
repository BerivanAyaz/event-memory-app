"use client";

import React, { useState, useRef } from "react";
import { Camera, Upload, X, Sparkles, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { extractFaceDescriptors, findMatchingMedia } from "@/lib/faceRecognition";

interface FaceSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  mediaList: Array<{ id: string; url: string; faceDescriptors?: number[][] }>;
  onMatchFound: (matchedMediaIds: string[], previewUrl: string) => void;
  primaryColor: string;
  isDarkMode: boolean;
}

export default function FaceSearchModal({
  isOpen,
  onClose,
  mediaList,
  onMatchFound,
  primaryColor,
  isDarkMode,
}: FaceSearchModalProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleSelfieSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    setIsProcessing(true);
    setStatusMessage("Yapay zekâ modelleri hazırlanıyor...");

    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);

    try {
      setStatusMessage("Yüz öznitelik vektörü (128D) çıkarılıyor...");
      const detectedFaces = await extractFaceDescriptors(file);

      if (detectedFaces.length === 0) {
        setError("Fotoğrafta net bir yüz tespit edilemedi. Lütfen daha aydınlık bir selfie deneyin.");
        setIsProcessing(false);
        return;
      }

      // En yüksek güven skoruna sahip ana yüzü baz al
      const primaryFace = detectedFaces.sort((a, b) => b.score - a.score)[0];

      setStatusMessage("Etkinlik albümündeki yüzlerle eşleştiriliyor...");
      const matches = findMatchingMedia(primaryFace.descriptor, mediaList, 0.55);

      if (matches.length === 0) {
        setError("Albümde yüzünüzle eşleşen bir fotoğraf henüz bulunamadı.");
        setIsProcessing(false);
        return;
      }

      const matchedIds = matches.map((m) => m.mediaId);
      onMatchFound(matchedIds, objectUrl);
      onClose();
    } catch (err: any) {
      console.error("Face search hatası:", err);
      setError("Yüz tanıma motoru başlatılamadı (Model dosyaları eksik veya çevrimdışı).");
    } finally {
      setIsProcessing(false);
      if (cameraInputRef.current) cameraInputRef.current.value = "";
      if (galleryInputRef.current) galleryInputRef.current.value = "";
    }
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-md" onClick={onClose} />

      <div
        className={`relative w-full max-w-md rounded-3xl p-6 shadow-2xl border overflow-hidden animate-in zoom-in-95 duration-300 ${
          isDarkMode
            ? "bg-gray-900 border-white/10 text-white"
            : "bg-white border-gray-100 text-gray-900"
        }`}
      >
        <button
          onClick={onClose}
          disabled={isProcessing}
          className="absolute top-4 right-4 p-2 rounded-full opacity-60 hover:opacity-100 transition-opacity"
        >
          <X size={20} />
        </button>

        <div className="text-center mb-6">
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg"
            style={{ backgroundColor: `${primaryColor}20`, color: primaryColor }}
          >
            <Sparkles size={32} />
          </div>
          <h3 className="text-xl font-bold mb-1">AI Yüz Tanıma ile Beni Bul</h3>
          <p className="text-xs opacity-60 max-w-xs mx-auto leading-relaxed">
            Bir selfie çekin veya seçin; yapay zekâ yüz vektörünüzü analiz ederek içinde yer aldığınız tüm anıları saniyeler içinde listelesin.
          </p>
        </div>

        {isProcessing ? (
          <div className="py-8 flex flex-col items-center text-center space-y-4">
            {previewUrl && (
              <div className="relative w-24 h-24 rounded-full overflow-hidden border-4 shadow-lg" style={{ borderColor: primaryColor }}>
                <img src={previewUrl} alt="Selfie" className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                  <Loader2 className="animate-spin text-white" size={28} />
                </div>
              </div>
            )}
            <p className="text-sm font-bold animate-pulse" style={{ color: primaryColor }}>
              {statusMessage}
            </p>
            <p className="text-[11px] opacity-50">İşlem tamamen cihazınızda (Edge AI) gerçekleşir.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {error && (
              <div className="p-3.5 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-500 text-xs font-medium flex items-start gap-2.5">
                <AlertCircle size={16} className="shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              onClick={() => cameraInputRef.current?.click()}
              className="w-full py-4 rounded-2xl text-white font-bold text-sm shadow-lg hover:opacity-95 transition-all active:scale-95 flex items-center justify-center gap-2.5"
              style={{ backgroundColor: primaryColor }}
            >
              <Camera size={20} />
              Kamera ile Selfie Çek
            </button>

            <button
              onClick={() => galleryInputRef.current?.click()}
              className={`w-full py-3.5 rounded-2xl font-bold text-sm border transition-all active:scale-95 flex items-center justify-center gap-2.5 ${
                isDarkMode
                  ? "bg-white/5 border-white/10 hover:bg-white/10 text-white"
                  : "bg-gray-50 border-gray-200 hover:bg-gray-100 text-gray-800"
              }`}
            >
              <Upload size={18} />
              Galeriden Fotoğraf Seç
            </button>

            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="user"
              onChange={handleSelfieSelected}
              className="hidden"
            />
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              onChange={handleSelfieSelected}
              className="hidden"
            />
          </div>
        )}

        <div className="mt-6 pt-4 border-t border-current border-opacity-10 flex items-center justify-center gap-1.5 text-[11px] opacity-50">
          <CheckCircle2 size={12} />
          <span>Selfie görseliniz sunucuya kaydedilmez.</span>
        </div>
      </div>
    </div>
  );
}

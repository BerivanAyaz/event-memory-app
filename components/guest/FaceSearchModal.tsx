"use client";

import React, { useState, useRef, useEffect } from "react";
import { Camera, Upload, X, Sparkles, Loader2, CheckCircle2, AlertCircle, ScanFace } from "lucide-react";
import {
  extractFaceDescriptors,
  findMatchingMedia,
  loadFaceModels,
  StoredFaceEmbedding,
} from "@/lib/faceRecognition";

interface FaceSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  mediaList: Array<{
    id: string;
    url: string;
    faceEmbeddings?: StoredFaceEmbedding[];
    faceDescriptors?: number[][];
  }>;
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

  // Canlı Kamera State'leri
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [liveConfidence, setLiveConfidence] = useState<number | null>(null);
  const [liveDescriptor, setLiveDescriptor] = useState<number[] | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const detectionIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const isDetectingRef = useRef<boolean>(false); // Eşzamanlı çıkarım çakışma kilidi
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const stopCamera = () => {
    if (detectionIntervalRef.current) {
      clearInterval(detectionIntervalRef.current);
      detectionIntervalRef.current = null;
    }
    isDetectingRef.current = false;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsCameraActive(false);
    setLiveConfidence(null);
    setLiveDescriptor(null);
  };

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      setError(null);
    }
    return () => stopCamera();
  }, [isOpen]);

  if (!isOpen) return null;

  const startLiveCamera = async () => {
    setError(null);
    setIsProcessing(true);
    setStatusMessage("Yapay zekâ modelleri ve kamera başlatılıyor...");

    try {
      await loadFaceModels();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });

      streamRef.current = stream;
      setIsCameraActive(true);
      setIsProcessing(false);

      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play();

          detectionIntervalRef.current = setInterval(async () => {
            if (!videoRef.current || videoRef.current.readyState !== 4) return;
            // Önceki kare hâlâ işleniyorsa yeni kareyi atla (UI kilitlenmesini önler)
            if (isDetectingRef.current) return;

            isDetectingRef.current = true;
            try {
              const faces = await extractFaceDescriptors(videoRef.current);
              if (faces.length > 0) {
                const bestFace = faces.sort((a, b) => b.score - a.score)[0];
                setLiveConfidence(Math.round(bestFace.score * 100));
                setLiveDescriptor(bestFace.descriptor);
              } else {
                setLiveConfidence(null);
                setLiveDescriptor(null);
              }
            } catch {
              // Kare okuma hatasını yut
            } finally {
              isDetectingRef.current = false;
            }
          }, 600);
        }
      }, 100);
    } catch (err) {
      console.error("Kamera/Model hatası:", err);
      setIsProcessing(false);
      setError("Kameraya erişilemedi veya model dosyaları yüklenemedi. Lütfen kamera izni verin.");
    }
  };

  const handleConfirmLiveFace = () => {
    if (!liveDescriptor || !videoRef.current) return;

    const canvas = document.createElement("canvas");
    canvas.width = videoRef.current.videoWidth || 320;
    canvas.height = videoRef.current.videoHeight || 240;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
    }
    const snapshotUrl = canvas.toDataURL("image/jpeg", 0.8);

    const matches = findMatchingMedia(liveDescriptor, mediaList, 0.55);
    stopCamera();

    if (matches.length === 0) {
      setError(
        "Yüz vektörünüz (128D) başarıyla çıkarıldı! Ancak albümde henüz analiz edilmiş eşleşen bir fotoğraf bulunmuyor."
      );
      return;
    }

    onMatchFound(
      matches.map((m) => m.mediaId),
      snapshotUrl
    );
    onClose();
  };

  const handleGallerySelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    setIsProcessing(true);
    setStatusMessage("Yüz öznitelik vektörü (128D) çıkarılıyor...");

    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);

    try {
      const detectedFaces = await extractFaceDescriptors(file);

      if (detectedFaces.length === 0) {
        setError("Fotoğrafta net bir yüz tespit edilemedi. Lütfen daha aydınlık bir selfie deneyin.");
        setIsProcessing(false);
        return;
      }

      const primaryFace = detectedFaces.sort((a, b) => b.score - a.score)[0];
      setStatusMessage("Etkinlik albümündeki yüzlerle eşleştiriliyor...");
      const matches = findMatchingMedia(primaryFace.descriptor, mediaList, 0.55);

      if (matches.length === 0) {
        setError(
          `Yüzünüz %${Math.round(primaryFace.score * 100)} güvenle tespit edildi! Ancak albümde henüz eşleşen fotoğraf bulunamadı.`
        );
        setIsProcessing(false);
        return;
      }

      onMatchFound(
        matches.map((m) => m.mediaId),
        objectUrl
      );
      onClose();
    } catch (err) {
      console.error("Face search hatası:", err);
      setError("Yüz tanıma motoru başlatılamadı (public/models dosyalarını kontrol edin).");
    } finally {
      setIsProcessing(false);
      if (galleryInputRef.current) galleryInputRef.current.value = "";
    }
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div
        className="absolute inset-0 bg-black/80 backdrop-blur-md"
        onClick={() => {
          stopCamera();
          onClose();
        }}
      />

      <div
        className={`relative w-full max-w-md rounded-3xl p-6 shadow-2xl border overflow-hidden animate-in zoom-in-95 duration-300 ${
          isDarkMode
            ? "bg-gray-900 border-white/10 text-white"
            : "bg-white border-gray-100 text-gray-900"
        }`}
      >
        <button
          type="button"
          onClick={() => {
            stopCamera();
            onClose();
          }}
          disabled={isProcessing}
          className="absolute top-4 right-4 p-2 rounded-full opacity-60 hover:opacity-100 transition-opacity z-10"
        >
          <X size={20} />
        </button>

        <div className="text-center mb-5">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg"
            style={{ backgroundColor: `${primaryColor}20`, color: primaryColor }}
          >
            <Sparkles size={28} />
          </div>
          <h3 className="text-xl font-bold mb-1">AI Yüz Tanıma ile Beni Bul</h3>
          <p className="text-xs opacity-60 max-w-xs mx-auto leading-relaxed">
            Kameranızı açarak gerçek zamanlı yüz tespiti yapın veya galeriden bir fotoğraf seçin.
          </p>
        </div>

        {isCameraActive ? (
          <div className="space-y-4">
            <div
              className="relative aspect-[4/3] w-full bg-black rounded-2xl overflow-hidden border-2 shadow-inner"
              style={{ borderColor: liveConfidence ? "#22c55e" : primaryColor }}
            >
              <video
                ref={videoRef}
                muted
                playsInline
                className="w-full h-full object-cover scale-x-[-1]"
              />

              <div className="absolute top-3 left-3 right-3 flex justify-between items-center">
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 backdrop-blur-md shadow-md ${
                    liveConfidence
                      ? "bg-green-500/90 text-white"
                      : "bg-black/60 text-white/80"
                  }`}
                >
                  <ScanFace size={14} />
                  {liveConfidence
                    ? `Yüz Tespit Edildi (%${liveConfidence})`
                    : "Yüzünüzü kameraya hizalayın..."}
                </span>
              </div>

              <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                <div
                  className={`w-44 h-56 rounded-[3rem] border-2 border-dashed transition-colors duration-300 ${
                    liveConfidence ? "border-green-400" : "border-white/40"
                  }`}
                />
              </div>
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={stopCamera}
                className={`flex-1 py-3.5 rounded-2xl font-bold text-xs border transition-colors ${
                  isDarkMode
                    ? "bg-white/5 border-white/10 text-white hover:bg-white/10"
                    : "bg-gray-100 border-gray-200 text-gray-700 hover:bg-gray-200"
                }`}
              >
                Kamerayı Kapat
              </button>
              <button
                type="button"
                onClick={handleConfirmLiveFace}
                disabled={!liveDescriptor}
                className="flex-[2] py-3.5 rounded-2xl text-white font-bold text-xs shadow-lg disabled:opacity-40 disabled:cursor-not-allowed transition-all active:scale-95 flex items-center justify-center gap-2"
                style={{ backgroundColor: liveConfidence ? "#16a34a" : primaryColor }}
              >
                <CheckCircle2 size={16} />
                {liveDescriptor ? "Yüzümü Tara & Eşleştir" : "Yüz Bekleniyor..."}
              </button>
            </div>
          </div>
        ) : isProcessing ? (
          <div className="py-8 flex flex-col items-center justify-center text-center space-y-4">
            {previewUrl ? (
              <div
                className="relative w-24 h-24 rounded-full overflow-hidden border-4 shadow-lg"
                style={{ borderColor: primaryColor }}
              >
                <img
                  src={previewUrl}
                  alt="Seçilen yüz önizlemesi"
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <div
                className="w-16 h-16 rounded-full flex items-center justify-center"
                style={{ backgroundColor: `${primaryColor}15`, color: primaryColor }}
              >
                <Loader2 size={32} className="animate-spin" />
              </div>
            )}
            <div className="space-y-1">
              <p className="text-sm font-bold flex items-center justify-center gap-2">
                {previewUrl && <Loader2 size={16} className="animate-spin" />}
                {statusMessage || "İşleniyor..."}
              </p>
              <p className="text-xs opacity-60">İşlem tamamen cihazınızda (Edge AI) gerçekleşir.</p>
            </div>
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
              type="button"
              onClick={startLiveCamera}
              className="w-full py-4 rounded-2xl text-white font-bold text-sm shadow-lg hover:opacity-95 transition-all active:scale-95 flex items-center justify-center gap-2.5"
              style={{ backgroundColor: primaryColor }}
            >
              <Camera size={18} />
              Kamerayı Aç (Canlı Yüz Tespiti)
            </button>

            <button
              type="button"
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
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              onChange={handleGallerySelected}
              className="hidden"
            />

            <p className="text-[11px] text-center opacity-50 pt-1">
              Kamera görüntüsü sunucuya veya Storage&apos;a gönderilmez.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
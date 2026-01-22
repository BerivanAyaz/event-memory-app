"use client";

import { useState, useRef, useEffect } from "react";
import { Loader2, Send, Mic, Square, X } from "lucide-react";

// formatTime fonksiyonunu burada da kullanacağız (Kopyala veya utils'den çek)
const formatTime = (seconds: number) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

interface GuestbookInputProps {
  primaryColor: string;
  isDarkMode: boolean;
  isEventEnded: boolean;
  tier: string;
  currentAudioCount: number; // 50 limit kontrolü için
  onSendMessage: (text: string, audioBlob: Blob | null, duration: number) => Promise<void>;
  onError: (msg: string) => void;
  inputClass: string; // Stil uyumu için
}

export default function GuestbookInput({
  primaryColor,
  isDarkMode,
  isEventEnded,
  tier,
  currentAudioCount,
  onSendMessage,
  onError,
  inputClass
}: GuestbookInputProps) {
  // --- STATE (Page.tsx'ten taşınanlar) ---
  const [newMessage, setNewMessage] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [isSending, setIsSending] = useState(false);

  // --- REFS ---
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mimeTypeRef = useRef<string>("");
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // --- AUTO STOP (Always Free Koruması) ---
  useEffect(() => {
    if (isRecording && recordingTime >= 120) {
      stopRecording();
      onError("Maksimum ses kaydı süresine (2 dk) ulaşıldı.");
    }
  }, [recordingTime, isRecording]);

  // --- FUNCTIONS ---

  const startRecording = async () => {
    if (isEventEnded) {
      onError("Etkinlik sonlandırıldığı için ses kaydı yapılamaz.");
      return;
    }

    // ADET KONTROLÜ
    if (tier === 'free' && currentAudioCount >= 50) {
      onError("Bu etkinlik için ücretsiz sesli mesaj limiti (50 adet) doldu.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      let mimeType = 'audio/webm';
      if (MediaRecorder.isTypeSupported('audio/mp4')) mimeType = 'audio/mp4';
      else if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) mimeType = 'audio/webm;codecs=opus';
      
      mimeTypeRef.current = mimeType;
      const mediaRecorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = mediaRecorder;
      const chunks: BlobPart[] = [];

      mediaRecorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: mimeTypeRef.current });
        setAudioBlob(blob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);
      if (timerRef.current) clearInterval(timerRef.current);
      timerRef.current = setInterval(() => setRecordingTime(prev => prev + 1), 1000);
    } catch (err) { onError("Mikrofona erişilemedi. Lütfen izin verin."); }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) clearInterval(timerRef.current);
    }
  };

  const cancelRecording = () => { stopRecording(); setAudioBlob(null); setRecordingTime(0); };

  const handleSubmit = async () => {
    if (isEventEnded) return;

    // SÜRE GÜVENLİĞİ CHECK
    if (audioBlob && recordingTime > 125) {
        onError("Ses kaydı izin verilen süreyi aştığı için gönderilemedi.");
        setAudioBlob(null); setRecordingTime(0);
        return;
    }

    if (!newMessage.trim() && !audioBlob) return;

    setIsSending(true);
    try {
        await onSendMessage(newMessage, audioBlob, recordingTime);
        // Başarılı olursa state'i temizle
        setNewMessage("");
        setAudioBlob(null);
        setRecordingTime(0);
    } catch (error) {
        // Hata yönetimi parent'ta veya burada yapılabilir
    } finally {
        setIsSending(false);
    }
  };

  return (
    <div className={`fixed bottom-0 left-0 right-0 border-t p-4 pb-8 z-40 backdrop-blur-xl shadow-xl ${isDarkMode ? 'bg-black/70 border-white/10' : 'bg-white/80 border-white/50'}`}>
        <div className="max-w-md mx-auto flex gap-3 items-center">
            {isRecording ? (
                <div className="flex-1 bg-red-500/10 border border-red-500/20 rounded-2xl px-5 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-3 text-red-500 font-mono font-bold text-lg">
                        <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
                        {formatTime(recordingTime)}
                    </div>
                    <button onClick={cancelRecording} className="text-red-400 font-bold px-3">İptal</button>
                </div>
            ) : audioBlob ? (
                <div className={`flex-1 border rounded-2xl px-5 py-4 flex items-center justify-between ${isDarkMode ? 'bg-white/10 border-white/20' : 'bg-indigo-50 border-indigo-100'}`}>
                    <div className="flex items-center gap-3 font-bold text-sm" style={{ color: primaryColor }}>
                        <Mic size={20} /> Ses Kaydı Hazır ({formatTime(recordingTime)})
                    </div>
                    <button onClick={() => setAudioBlob(null)}><X size={18} /></button>
                </div>
            ) : (
                <input 
                    type="text" 
                    value={newMessage} 
                    onChange={(e) => setNewMessage(e.target.value)} 
                    placeholder="Bir not bırak..." 
                    className={`flex-1 border rounded-2xl px-5 py-4 outline-none focus:ring-2 transition-all font-medium ${inputClass}`} 
                    style={{ '--tw-ring-color': primaryColor } as any} 
                />
            )}

            {isRecording ? (
                <button onClick={stopRecording} className="bg-red-500 text-white p-4 rounded-2xl">
                    <Square size={24} fill="currentColor" />
                </button>
            ) : (newMessage.trim() || audioBlob) ? (
                <button onClick={handleSubmit} disabled={isSending} className="text-white p-4 rounded-2xl" style={{ backgroundColor: primaryColor }}>
                    {isSending ? <Loader2 className="animate-spin" /> : <Send />}
                </button>
            ) : (
                <button onClick={startRecording} className={`p-4 rounded-2xl ${isDarkMode ? 'bg-white/10 text-white' : 'bg-gray-100 text-gray-600'}`}>
                    <Mic size={24} />
                </button>
            )}
        </div>
    </div>
  );
}
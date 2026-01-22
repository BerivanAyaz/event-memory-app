"use client";

import { useState, useRef } from "react";
import { Play, Pause } from "lucide-react";

// formatTime fonksiyonunu buraya taşıyoruz (veya utils'den import edebilirsin)
const formatTime = (seconds: number) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

interface AudioPlayerProps {
  url: string;
  duration?: number;
  primaryColor: string;
  isDarkMode: boolean;
}

export default function AudioPlayer({ url, duration, primaryColor, isDarkMode }: AudioPlayerProps) {
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (playing) { audioRef.current.pause(); } else { audioRef.current.play(); }
    setPlaying(!playing);
  };

  return (
    <div className={`flex items-center gap-3 rounded-xl p-3 pr-4 border w-fit mt-2 transition-all ${isDarkMode ? 'bg-white/10 border-white/10 hover:bg-white/15' : 'bg-gray-50 border-gray-200 hover:bg-gray-100'}`}>
        <button type="button" onClick={(e) => { e.stopPropagation(); togglePlay(); }} style={{ backgroundColor: primaryColor }} className="w-10 h-10 flex items-center justify-center rounded-full text-white hover:opacity-90 transition shadow-lg active:scale-95">
            {playing ? <Pause size={18} /> : <Play size={18} className="ml-1" />}
        </button>
        <div className="flex flex-col justify-center">
            <div className={`w-32 h-1.5 rounded-full overflow-hidden ${isDarkMode ? 'bg-white/20' : 'bg-gray-300'}`}>
                <div className={`h-full ${playing ? 'animate-pulse' : ''} w-full transition-all duration-300`} style={{ backgroundColor: primaryColor }}></div>
            </div>
            <span className={`text-[10px] mt-1.5 font-mono font-medium opacity-60 tracking-wide`}>{duration ? formatTime(duration) : 'Ses Kaydı'}</span>
        </div>
        <audio ref={audioRef} src={url} onEnded={() => setPlaying(false)} className="hidden" preload="auto" playsInline />
    </div>
  );
}
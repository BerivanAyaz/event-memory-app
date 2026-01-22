"use client";

import { useEffect, useRef } from "react";
import { motion } from "framer-motion";

// 1. MODERN BREEZE (Varsayılan - Minimalist)
export const ModernBreezeBackground = () => (
  <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
    <div className="absolute inset-0 bg-gradient-to-br from-[#F0F4F8] to-[#E2E8F0]" />
    <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-blue-200/20 blur-[100px] rounded-full" />
    <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-slate-200/30 blur-[100px] rounded-full" />
  </div>
);

// 2. CRIMSON GALA
export const CrimsonBackground = () => (
  <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[600px] bg-red-600/30 blur-[150px] rounded-full mix-blend-screen" />
    {[...Array(25)].map((_, i) => (
      <motion.div
        key={i}
        className="absolute bg-yellow-400 shadow-[0_0_6px_rgba(255,215,0,0.6)]"
        initial={{ y: -20, x: Math.random() * 100 + "%", opacity: 0, rotate: 0 }}
        animate={{ y: "110vh", x: `calc(${Math.random() * 100}% + ${Math.random() * 100 - 50}px)`, opacity: [0, 1, 1, 0], rotate: 360 }}
        transition={{ duration: Math.random() * 5 + 5, repeat: Infinity, ease: "linear", delay: Math.random() * 5 }}
        style={{ width: Math.random() * 6 + 4, height: Math.random() * 8 + 4, borderRadius: Math.random() > 0.5 ? '50%' : '2px' }}
      />
    ))}
  </div>
);

// 3. ROYAL LUXURY
export const RoyalBackground = () => (
  <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
    <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-amber-500/10 via-transparent to-transparent" />
    {[...Array(30)].map((_, i) => (
      <motion.div
        key={i}
        className="absolute bg-yellow-200 rounded-full blur-[0.5px]"
        initial={{ opacity: 0, scale: 0 }}
        animate={{ opacity: [0, 1, 0], scale: [0, 1.5, 0], rotate: [0, 45, 0] }}
        transition={{ duration: Math.random() * 2 + 1, repeat: Infinity, repeatDelay: Math.random() * 3, ease: "easeInOut" }}
        style={{ top: Math.random() * 100 + "%", left: Math.random() * 100 + "%", width: Math.random() * 4 + 2 + "px", height: Math.random() * 4 + 2 + "px", boxShadow: "0 0 6px 2px rgba(255, 215, 0, 0.4)" }}
      />
    ))}
  </div>
);

// 4. BOHO SAGE
export const BohoBackground = () => (
  <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
    <motion.div className="absolute top-[-10%] left-[-10%] w-[60vw] h-[60vw] bg-[#7C9A92]/20 blur-[80px] rounded-full mix-blend-multiply" animate={{ scale: [1, 1.2, 1], x: [0, 30, 0], y: [0, -30, 0], rotate: [0, 10, 0] }} transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }} />
    <motion.div className="absolute bottom-[-10%] right-[-10%] w-[50vw] h-[50vw] bg-[#E8E4D9]/40 blur-[80px] rounded-full mix-blend-multiply" animate={{ scale: [1, 1.3, 1], x: [0, -40, 0], y: [0, 40, 0], rotate: [0, -15, 0] }} transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }} />
  </div>
);

// 5. SUMMIT BLUE
export const SummitBackground = () => (
  <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
    <div className="absolute inset-0 bg-[linear-gradient(to_right,#cbd5e1_1px,transparent_1px),linear-gradient(to_bottom,#cbd5e1_1px,transparent_1px)] bg-[size:40px_40px] opacity-10" />
    {[...Array(15)].map((_, i) => (
      <motion.div
        key={i}
        className="absolute border border-blue-400/30 bg-blue-500/5 backdrop-blur-[1px]"
        initial={{ y: "110vh", opacity: 0 }}
        animate={{ y: "-10vh", opacity: [0, 0.6, 0] }}
        transition={{ duration: Math.random() * 10 + 10, repeat: Infinity, ease: "linear", delay: Math.random() * 10 }}
        style={{ left: Math.random() * 100 + "%", width: Math.random() * 40 + 20 + "px", height: Math.random() * 40 + 20 + "px", borderRadius: "4px" }}
      />
    ))}
  </div>
);

// 6. BLUSH & BLOOM
export const BlushBackground = () => (
  <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
    <div className="absolute inset-0 bg-gradient-to-b from-transparent via-rose-100/30 to-rose-200/20" />
    {[...Array(15)].map((_, i) => (
      <motion.div
        key={i}
        className="absolute rounded-tl-2xl rounded-br-2xl shadow-sm"
        initial={{ y: -20, x: Math.random() * 100 + "%", opacity: 0, rotate: 0 }}
        animate={{ y: "110vh", x: ["0px", "50px", "-50px", "0px"], opacity: [0, 0.8, 0], rotate: 360 }}
        transition={{ duration: Math.random() * 8 + 8, repeat: Infinity, ease: "linear", delay: Math.random() * 5, x: { duration: 4, repeat: Infinity, repeatType: "reverse", ease: "easeInOut" } }}
        style={{ backgroundColor: i % 2 === 0 ? '#FECDD3' : '#FFF0F5', width: Math.random() * 15 + 10 + "px", height: Math.random() * 15 + 10 + "px" }}
      />
    ))}
  </div>
);

// 7. NEON NIGHTS
export const NeonBackground = () => (
  <div className="fixed inset-0 overflow-hidden bg-black pointer-events-none z-0">
    <div className="absolute inset-0 opacity-20 perspective-500">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#333_1px,transparent_1px),linear-gradient(to_bottom,#333_1px,transparent_1px)] bg-[size:3rem_3rem] animate-[gridMove_2s_linear_infinite]"></div>
    </div>
    <div className="fixed top-[-100px] left-1/2 -translate-x-1/2 w-[80%] h-[400px] bg-fuchsia-600/30 blur-[100px] rounded-full mix-blend-screen animate-pulse duration-[4000ms]"></div>
  </div>
);

// 8. TECH TERMINAL (CANVAS)
export const TechBackground = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const ctx = canvas.getContext('2d'); if (!ctx) return;
    let width = window.innerWidth; let height = window.innerHeight;
    canvas.width = width; canvas.height = height;
    const columns = Math.floor(width / 20);
    const drops: number[] = []; for (let i = 0; i < columns; i++) drops[i] = 1;
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%^&*";
    const draw = () => {
      ctx.fillStyle = 'rgba(13, 17, 23, 0.05)'; ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = '#0F0'; ctx.font = '15px monospace';
      for (let i = 0; i < drops.length; i++) {
        const text = chars.charAt(Math.floor(Math.random() * chars.length));
        ctx.fillText(text, i * 20, drops[i] * 20);
        if (drops[i] * 20 > height && Math.random() > 0.975) drops[i] = 0;
        drops[i]++;
      }
    };
    const interval = setInterval(draw, 50);
    const handleResize = () => { width = window.innerWidth; height = window.innerHeight; canvas.width = width; canvas.height = height; };
    window.addEventListener('resize', handleResize);
    return () => { clearInterval(interval); window.removeEventListener('resize', handleResize); };
  }, []);
  return (
    <div className="fixed inset-0 overflow-hidden bg-[#0D1117] pointer-events-none z-0">
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full opacity-30" />
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#0D1117]/60 to-[#0D1117]"></div>
    </div>
  );
};
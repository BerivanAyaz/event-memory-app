import Link from "next/link";

export default function LandingPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 text-center bg-black text-white">
      <div className="max-w-2xl space-y-8">
        <h1 className="text-5xl md:text-7xl font-extrabold tracking-tighter bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
          Event Memory
        </h1>
        <p className="text-xl text-gray-400 font-light">
          Anıları kaybetmeyin. QR kodu okutun, herkes fotoğrafçı olsun.
        </p>
        
        <div className="flex flex-col sm:flex-row gap-4 justify-center pt-8">
          <Link 
            href="/e/demo-event" 
            className="px-8 py-4 bg-white text-black font-bold text-lg rounded-full hover:bg-gray-200 transition-all active:scale-95"
          >
            🚀 Demo Etkinliğe Git
          </Link>
          <button className="px-8 py-4 border border-white/20 text-white font-medium text-lg rounded-full hover:bg-white/10 transition-all">
            ✨ Özellikleri Keşfet
          </button>
        </div>
      </div>
    </main>
  );
}
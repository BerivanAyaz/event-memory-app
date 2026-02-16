"use client";
import { useState } from "react"; // State için
import { Menu, X } from "lucide-react"; // İkonlar için
import Link from "next/link";
import { motion } from "framer-motion";
import Image from "next/image";
import { 
  QrCode, 
  Zap, 
  Rocket, 
  ShieldCheck, 
  Smartphone, 
  ArrowRight, 
  Users,
  LayoutDashboard,
  CalendarPlus,
  MonitorPlay,
  Heart,
  Lock,
  Mail,
  Fingerprint
} from "lucide-react";

export default function LandingPage() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const fadeInUp = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 }
  };

  const staggerContainer = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.2
      }
    }
  };

  // --- RENK PALETİ NOTLARI ---
  // Ana Mavi (Royal): #2167E5 (Senin gönderdiğin açık mavi)
  // Koyu Mavi (Navy): #12397F (Senin gönderdiğin koyu mavi)
  // Zemin Koyusu: #0F172A (Slate-900 - Logo zemin rengin)
  
  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans selection:bg-blue-100 selection:text-blue-900 scroll-smooth">
      
      {/* --- NAVBAR --- */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-100 transition-all duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            
            {/* Logo (Senin istediğin boyutlarda sabit kaldı) */}
            <div className="flex items-center cursor-pointer z-50" onClick={() => window.scrollTo(0,0)}>
              <Image
                src="/logo-header.png" 
                alt="MemTropy Logo"
                width={350} 
                height={80} 
                className="w-auto h-9 sm:h-12 object-contain" 
                priority
              />
            </div>

            {/* Desktop Linkler */}
            <div className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600">
              <a href="#features" className="hover:text-[#2167E5] transition-colors">Özellikler</a>
              <a href="#how-it-works" className="hover:text-[#2167E5] transition-colors">Nasıl Çalışır?</a>
              <a href="#about" className="hover:text-[#2167E5] transition-colors">Hakkımızda</a>
              <Link href="/support" className="flex items-center gap-1 text-[#2167E5] hover:text-[#12397F] font-semibold bg-blue-50 px-3 py-1.5 rounded-full transition-all hover:bg-blue-100">
                <Rocket size={14} /> <span>Destek Ol</span>
              </Link>
            </div>

            {/* Sağ Butonlar */}
            <div className="flex items-center gap-3">
              
              {/* PC İçin Butonlar */}
              <div className="hidden lg:flex items-center gap-3">
                <Link href="/login" className="px-5 py-2.5 text-sm font-bold text-slate-700 bg-white border border-slate-300 rounded-full transition-all duration-300 hover:border-[#2167E5] hover:text-[#2167E5] hover:shadow-md">
                  Giriş Yap
                </Link>
                {/* Kayıt Ol Butonu: Senin Gradient Renginde */}
                <Link href="/register" className="group flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-white transition-all duration-300 bg-gradient-to-r from-[#2167E5] to-[#12397F] rounded-full shadow-lg shadow-blue-200 hover:shadow-blue-400 hover:-translate-y-0.5 active:scale-95">
                  <LayoutDashboard className="w-4 h-4 transition-transform group-hover:rotate-12" /> 
                  <span>Kayıt Ol</span>
                </Link>
              </div>

              {/* Hamburger Buton */}
              <button 
                className="lg:hidden p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors z-50"
                onClick={() => setIsMenuOpen(!isMenuOpen)}
              >
                {isMenuOpen ? <X size={28} /> : <Menu size={28} />}
              </button>
            </div>
          </div>
        </div>

        {/* MOBİL MENÜ */}
        <motion.div 
          initial={false}
          animate={isMenuOpen ? { height: 'auto', opacity: 1 } : { height: 0, opacity: 0 }}
          className="lg:hidden overflow-hidden bg-white border-b border-slate-100 absolute top-20 left-0 right-0 shadow-xl"
        >
          <div className="px-4 pt-4 pb-8 space-y-4 flex flex-col items-center text-center">
            <a href="#features" onClick={() => setIsMenuOpen(false)} className="block w-full py-3 text-lg font-medium text-slate-700 hover:text-[#2167E5] hover:bg-blue-50 rounded-xl transition-colors">Özellikler</a>
            <a href="#how-it-works" onClick={() => setIsMenuOpen(false)} className="block w-full py-3 text-lg font-medium text-slate-700 hover:text-[#2167E5] hover:bg-blue-50 rounded-xl transition-colors">Nasıl Çalışır?</a>
            <a href="#about" onClick={() => setIsMenuOpen(false)} className="block w-full py-3 text-lg font-medium text-slate-700 hover:text-[#2167E5] hover:bg-blue-50 rounded-xl transition-colors">Hakkımızda</a>
            
            <Link href="/support" onClick={() => setIsMenuOpen(false)} className="inline-flex items-center gap-2 text-[#2167E5] font-bold bg-blue-50 px-6 py-3 rounded-full">
              <Rocket size={18} /> Destek Ol
            </Link>

            <div className="w-full h-px bg-slate-100 my-2"></div>

            <div className="flex flex-col gap-3 w-full">
              <Link href="/login" className="w-full py-3 text-slate-700 font-bold border border-[#2167E5] rounded-xl">Giriş Yap</Link>
              <Link href="/register" className="w-full py-3 text-white font-bold bg-gradient-to-r from-[#2167E5] to-[#12397F] rounded-xl shadow-lg shadow-blue-200">Kayıt Ol</Link>
            </div>
          </div>
        </motion.div>
      </nav>

      {/* --- HERO SECTION --- */}
      <main className="pt-32 pb-20 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
        {/* Arka plan glow efekti: Mavi tonlarına çekildi */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[600px] bg-gradient-to-b from-blue-50 to-white rounded-full blur-3xl -z-10 opacity-60 pointer-events-none" />
        
        <div className="max-w-4xl mx-auto text-center">
          <motion.div 
            initial="hidden" 
            animate="visible" 
            variants={staggerContainer}
            className="space-y-6"
          >
            {/* Rozet Rengi */}
            <motion.div variants={fadeInUp} className="inline-flex items-center gap-2 bg-blue-50 border border-blue-100 text-[#12397F] px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider mb-4">
              <Zap size={14} className="fill-[#12397F]" /> Yeni Nesil Etkinlik Deneyimi
            </motion.div>

            <motion.h1 variants={fadeInUp} className="text-5xl lg:text-7xl font-extrabold tracking-tight text-slate-900 leading-[1.1]">
              Anılarınızı <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#2167E5] to-[#12397F]">Dijitalleştirin</span>
            </motion.h1>
            
            <motion.p variants={fadeInUp} className="text-xl text-slate-500 max-w-2xl mx-auto leading-relaxed">
              Düğün, doğum günü veya konferans... Uygulama indirme derdi yok. 
              Misafirleriniz QR kodu okutsun, fotoğraflar ve videolar anında dev ekranda aksın.
            </motion.p>

            <motion.div variants={fadeInUp} className="flex flex-col sm:flex-row gap-4 justify-center pt-8">
              <Link 
                href="/register" 
                className="px-8 py-4 bg-[#2167E5] text-white font-bold text-lg rounded-2xl hover:bg-[#12397F] transition-all shadow-xl shadow-blue-200 hover:shadow-2xl hover:-translate-y-1 active:translate-y-0 active:scale-95 flex items-center justify-center gap-2"
              >
                Hemen Ücretsiz Başla <ArrowRight size={20} />
              </Link>
              <a 
                href="#features" 
                className="px-8 py-4 bg-white border border-slate-200 text-slate-700 font-bold text-lg rounded-2xl hover:bg-slate-50 hover:border-slate-300 transition-all flex items-center justify-center"
              >
                Özellikleri Keşfet
              </a>
            </motion.div>
          </motion.div>
        </div>
      </main>

      {/* --- FEATURES GRID --- */}
      <section id="features" className="py-24 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-slate-900 mb-4">Neden MemTropy?</h2>
            <p className="text-slate-500">Standart fotoğrafçılık deneyimini teknolojiyle birleştiriyoruz.</p>
          </div>

          <div className="grid lg:grid-cols-3 gap-8">
            <FeatureCard 
              icon={Smartphone} 
              title="Uygulama Yok" 
              desc="Misafirleriniz App Store ile uğraşmaz. Kamerayı açar, QR kodu okutur ve yüklemeye başlar." 
            />
            <FeatureCard 
              icon={QrCode} 
              title="Canlı Duvar (Live Wall)" 
              desc="Yüklenen fotoğraflar ve videolar anlık olarak salondaki dev ekrana yansır. Eğlenceyi ikiye katlayın." 
            />
            <FeatureCard 
              icon={ShieldCheck} 
              title="Güvenli & Özel" 
              desc="Fotoğraflarınız ve videolarınız yüksek güvenlikli bulut sunucularda saklanır. İstemediğinizi anında silin." 
            />
          </div>
        </div>
      </section>

      {/* --- NASIL ÇALIŞIR --- */}
      <section id="how-it-works" className="py-24 bg-white overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-20">
            <h2 className="text-4xl font-extrabold text-slate-900 mb-4">Sadece 3 Adımda Hazır</h2>
            <p className="text-lg text-slate-500">Karmaşık kurulumlar yok. Dakikalar içinde etkinliğinizi oluşturun.</p>
          </div>

          <div className="relative grid lg:grid-cols-3 gap-12">
            {/* Çizgi rengi: Mavi tonlarına çekildi */}
            <div className="hidden lg:block absolute top-12 left-[16%] right-[16%] h-0.5 bg-gradient-to-r from-blue-100 via-blue-200 to-blue-100 -z-10"></div>
            <StepCard number="1" icon={CalendarPlus} title="Etkinliği Oluştur" desc="Panelden etkinliğinin adını ve tarihini gir. Sana özel yönetim panelin anında hazır olsun." />
            <StepCard number="2" icon={QrCode} title="QR Kodu Paylaş" desc="Otomatik üretilen QR kodu indir. Davetiyelere bas veya masalara yerleştir." />
            <StepCard number="3" icon={MonitorPlay} title="Şovu Başlat" desc="Canlı Duvar linkini salondaki ekrana yansıt. Misafirlerin yüklediği anılar aksın!" />
          </div>
        </div>
      </section>

      {/* --- SUPPORT / VIZYON --- */}
      <section className="py-24 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Arka plan: Slate-900 (Logo Dark Background ile birebir aynı) */}
          <div className="bg-[#0F172A] rounded-[3rem] p-12 lg:p-24 text-center relative overflow-hidden">
            {/* Glow: Özel Mavi Gradient */}
            <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-[#2167E5]/30 via-transparent to-transparent"></div>
            <div className="relative z-10 max-w-2xl mx-auto">
              <div className="w-16 h-16 bg-white/10 backdrop-blur-md rounded-2xl flex items-center justify-center mx-auto mb-8 text-blue-300">
                <Rocket size={32} />
              </div>
              <h2 className="text-3xl lg:text-4xl font-bold text-white mb-6">Geleceği Birlikte İnşa Edelim</h2>
              <p className="text-slate-400 mb-10 text-lg leading-relaxed">
                Yapay zeka destekli yüz tanıma, otomatik video klip oluşturma ve daha fazlası üzerinde çalışıyoruz. 
                Bu inovasyon yolculuğunda bize destek olmak ister misiniz?
              </p>
              <Link href="/support" className="inline-flex items-center gap-2 bg-white text-[#0F172A] px-8 py-4 rounded-2xl font-bold text-lg hover:bg-slate-100 transition-all shadow-xl hover:scale-105 active:scale-95">
                <Users size={20} /> Projeye Destek Ol
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* --- HAKKIMIZDA --- */}
      <section id="about" className="py-24 bg-blue-50/50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 bg-white border border-slate-200 text-slate-600 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider mb-6">
            <Heart size={14} className="text-red-500 fill-red-500" /> Hikayemiz
          </div>
          <h2 className="text-3xl lg:text-4xl font-bold text-slate-900 mb-8">Biz Kimiz?</h2>
          <p className="text-lg text-slate-600 leading-loose mb-8">
            Düğünlerde, partilerde ve en özel anlarda; fotoğrafçıların sadece "mükemmel" pozları yakaladığını, 
            asıl samimi, komik ve doğal anların ise arkadaşların telefonlarında hapsolup WhatsApp gruplarında kaybolduğunu fark ettik.
          </p>
          <p className="text-lg text-slate-600 leading-loose">
            <strong>MemTropy</strong>, işte bu "kaçırılan anlara" bir son vermek için doğdu. 
            Biz bir yazılım ekibinden fazlasıyız; biz anıların dijital koruyucularıyız. 
            Amacımız, teknolojiyi kullanarak herkesi o gecenin fotoğrafçısı yapmak.
          </p>
        </div>
      </section>

      {/* --- GİZLİLİK VE GÜVENLİK --- */}
      <section id="privacy" className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-slate-900 mb-4">Güvenlik ve Gizlilik Taahhüdümüz</h2>
            <p className="text-slate-500">Verileriniz bizim değil, sizindir.</p>
          </div>
          <div className="grid lg:grid-cols-3 gap-8">
            <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100">
              <Lock className="w-10 h-10 text-[#2167E5] mb-4" />
              <h3 className="text-lg font-bold mb-2">Veri Sahipliği</h3>
              <p className="text-sm text-slate-500">Yüklenen tüm fotoğraflar etkinlik sahibine aittir. Biz sadece güvenli bir köprü görevi görürüz.</p>
            </div>
            <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100">
              <Fingerprint className="w-10 h-10 text-[#2167E5] mb-4" />
              <h3 className="text-lg font-bold mb-2">Tam Anonimlik</h3>
              <p className="text-sm text-slate-500">Misafirlerden telefon numarası, e-posta veya üyelik istemiyoruz. QR'ı okut ve paylaş. Bu kadar.</p>
            </div>
            <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100">
              <ShieldCheck className="w-10 h-10 text-[#2167E5] mb-4" />
              <h3 className="text-lg font-bold mb-2">Silinme Garantisi</h3>
              <p className="text-sm text-slate-500">Etkinlik sahibi istediği içeriği anında silebilir. Arşiv süresi dolan etkinlikler sunuculardan kalıcı olarak temizlenir.</p>
            </div>
          </div>
        </div>
      </section>

      {/* --- İLETİŞİM --- */}
      {/* Arka plan: Slate-900 (#0F172A) */}
      <section id="contact" className="py-24 bg-[#0F172A] text-white">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold mb-8">İletişime Geçin</h2>
          <p className="text-slate-400 mb-12 text-lg">
            Bir sorunuz mu var? Veya sadece merhaba demek mi istiyorsunuz? 
            Ekibimiz size yardımcı olmaktan mutluluk duyar.
          </p>
          
          <a 
            href="mailto:memtropyapp@gmail.com" 
            className="inline-flex items-center gap-3 bg-[#2167E5] hover:bg-[#12397F] text-white px-8 py-5 rounded-2xl font-bold text-xl transition-all hover:scale-105"
          >
            <Mail size={24} /> memtropyapp@gmail.com
          </a>
          
          <p className="mt-8 text-sm text-slate-500">
            Genellikle 24 saat içinde yanıt veriyoruz.
          </p>
        </div>
      </section>

      {/* --- FOOTER --- */}
      <footer className="bg-[#0F172A] border-t border-slate-800 py-12 text-slate-400">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row justify-between items-center gap-6">
          
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white">
              <Image
                src="/icon.png" 
                alt="MemTropy Icon"
                width={350} 
                height={80} 
                priority
              />
            </div>
            <span className="font-bold text-white">MemTropy</span>
          </div>

          <div className="text-sm flex gap-6">
            <a href="#about" className="hover:text-white transition-colors">Hakkımızda</a>
            <a href="#contact" className="hover:text-white transition-colors">İletişim</a>
            <a href="#privacy" className="hover:text-white transition-colors">Gizlilik</a>
          </div>

          <p className="text-xs opacity-60">
            &copy; {new Date().getFullYear()} Tüm hakları saklıdır.
          </p>
        </div>
      </footer>

    </div>
  );
}

// YARDIMCI BİLEŞENLER

function FeatureCard({ icon: Icon, title, desc }: { icon: any, title: string, desc: string }) {
  return (
    // İkon renkleri Indigo'dan Mavi'ye döndü
    <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group">
      <div className="w-14 h-14 bg-blue-50 text-[#2167E5] rounded-2xl flex items-center justify-center mb-6 group-hover:bg-[#2167E5] group-hover:text-white transition-colors">
        <Icon size={28} />
      </div>
      <h3 className="text-xl font-bold text-slate-900 mb-3">{title}</h3>
      <p className="text-slate-500 leading-relaxed">{desc}</p>
    </div>
  );
}

function StepCard({ number, icon: Icon, title, desc }: { number: string, icon: any, title: string, desc: string }) {
  return (
    <div className="relative flex flex-col items-center text-center p-6 bg-white rounded-3xl z-10">
      {/* İkon Arkası Gradient: Yine senin özel renklerin */}
      <div className="w-16 h-16 bg-gradient-to-br from-[#2167E5] to-[#12397F] rounded-2xl flex items-center justify-center text-white shadow-lg shadow-blue-200 mb-6 relative">
        <Icon size={32} />
        <div className="absolute -top-3 -right-3 w-8 h-8 bg-white rounded-full flex items-center justify-center border-2 border-blue-100 font-bold text-[#12397F] text-sm shadow-sm">
          {number}
        </div>
      </div>
      <h3 className="text-xl font-bold text-slate-900 mb-3">{title}</h3>
      <p className="text-slate-500 leading-relaxed">{desc}</p>
    </div>
  );
}
import { Sparkles, Palette, Gem, Leaf, Mountain, Flower, Lightbulb, Terminal, Crown, Moon, Sun, Aperture } from "lucide-react";

export interface Theme {
  id: string;
  name: string;
  category: string;
  description: string;
  colors: [string, string, string]; // [Background, Primary, Accent]
  previewImage: string;
  fonts: { heading: string; body: string; };
  isUltimate: boolean;
  icon?: any;
}

export const THEMES = [
// 1. GÜNCELLENMİŞ TEMA: MINIMALIST STUDIO (SOFT SKY VERSION)
  { 
    id: 'modern-breeze', 
    name: 'Modern Breeze', 
    category: 'Modern', 
    description: 'Alice Blue zemin üzerinde ferah gökyüzü mavisi ve yumuşak gri tonlarıyla aydınlık bir teknoloji estetiği.',
    // YENİ RENKLER: 
    // 1. Zemin: #F0F4F8 (Alice Blue - Hafif mavimsi beyaz) [Rapor Seçenek C]
    // 2. Buton: #0EA5E9 (Sky Blue - Beğendiğin mavi tonu artık ana buton rengi)
    // 3. Metin: #334155 (Slate 700 - Siyah yerine yumuşak, soğuk bir gri)
    colors: ['#F0F4F8', '#0EA5E9', '#334155'], 
    previewImage: '/themes/modern-breeze.webp', 
    fonts: { heading: 'font-montserrat', body: 'font-inter' },
    isUltimate: false,
    icon: Aperture 
  },
  { 
    id: 'boho-sage', 
    name: 'Boho Sage', 
    category: 'Doğa & Kır',
    description: 'Sıcak krem zemin üzerinde mat adaçayı yeşili ve koyu yosun dokunuşları. Kır düğünleri, yoga kampları ve açık hava etkinlikleri için doğayla bütünleşen, huzurlu bir estetik.',
    colors: ['#F5F2EA', '#7C9A92', '#4A5D56'], 
    previewImage: '/themes/boho-sage.webp',
    fonts: { heading: 'font-playfair', body: 'font-lato' },
    isUltimate: true,
    icon: Leaf
  },
  { 
    id: 'royal-luxury', 
    name: 'Royal Luxury', 
    category: 'Düğün & Gala',
    description: 'Derin imparatorluk morunun asaleti, antik altının ağırlığıyla buluşuyor. Lüks otel düğünleri, prestijli galalar ve ihtişam gerektiren protokol davetleri için tasarlandı.',
    colors: ['#1A0B2E', '#D4AF37', '#F3E5AB'],
    previewImage: '/themes/royal-luxury.webp',
    fonts: { heading: 'font-cinzel', body: 'font-montserrat' },
    isUltimate: true,
    icon: Crown
  },
  { 
    id: 'summit-blue', 
    name: 'Summit Blue', 
    category: 'İş & Eğitim',
    description: 'Soğuk buz mavisi ve güven veren lacivert tonlarıyla inşa edilmiş, net ve profesyonel bir atmosfer. Kurumsal konferanslar, seminerler ve eğitim zirveleri için odağı zirveye taşır.',
    colors: ['#F8FAFC', '#0F172A', '#3B82F6'],
    previewImage: '/themes/summit-blue.webp',
    fonts: { heading: 'font-sans', body: 'font-sans' },
    isUltimate: true,
    icon: Mountain
  },
  { 
    id: 'neon-nights', 
    name: 'Neon Nights', 
    category: 'Eğlence & Kulüp',
    description: 'Simsiyah OLED zemin üzerinde yüksek voltajlı bir enerji. Patlayan magenta ve elektrik mavisi glitch efektleriyle, gece kulüpleri ve DJ partileri için fütüristik bir deneyim.',
    colors: ['#050505', '#FF00FF', '#00FFFF'],
    previewImage: '/themes/neon-nights.webp',
    fonts: { heading: 'font-orbitron', body: 'font-exo2' },
    isUltimate: true,
    icon: Lightbulb
  },
  { 
    id: 'blush-bloom', 
    name: 'Blush & Bloom', 
    category: 'Nişan & Baby Shower',
    description: 'Lavanta esintili bir zemin ve gül kurusu tonlarının yumuşak kucaklaşması. Baby shower, nişan ve romantik kutlamalar için masalsı, sıcak ve sevgi dolu bir dokunuş.',
    colors: ['#FFF0F5', '#E6AAC4', '#8E7CC3'],
    previewImage: '/themes/blush-bloom.webp',
    fonts: { heading: 'font-dancing', body: 'font-quicksand' },
    isUltimate: true,
    icon: Flower
  },
  { 
    id: 'crimson-gala', 
    name: 'Crimson Gala', 
    category: 'Kına & Yılbaşı',
    description: 'Tutkulu kan kırmızısı ve geleneksel parlak altın detayların ateşli uyumu. Kına geceleri, yılbaşı partileri ve coşkulu kutlamalar için sıcak ve davetkar bir atmosfer.',
    colors: ['#660000', '#FFD700', '#FFFDD0'],
    previewImage: '/themes/crimson-gala.webp',
    fonts: { heading: 'font-abhaya', body: 'font-source' },
    isUltimate: true,
    icon: Sparkles
  },
  { 
    id: 'tech-terminal', 
    name: 'Tech Terminal', 
    category: 'Teknoloji',
    description: 'GitHub dark modu üzerinde Matrix yeşili kodlar. Hackathonlar, yazılım lansmanları ve gaming etkinlikleri için saf teknoloji ve "raw" veri estetiği.',
    colors: ['#0D1117', '#00FF41', '#C9D1D9'],
    previewImage: '/themes/tech-terminal.webp',
    fonts: { heading: 'font-mono', body: 'font-mono' },
    isUltimate: true,
    icon: Terminal
  },
];
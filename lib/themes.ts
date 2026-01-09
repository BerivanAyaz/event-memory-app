
export const THEMES = [
  { 
    id: 'modern-indigo', 
    name: 'Modern Indigo', 
    category: 'Varsayılan',
    description: 'Indigo mavisinin güven veren tonlarıyla profesyonel ve modern bir başlangıç.',
    colors: ['#4F46E5', '#FFFFFF', '#F8FAFC'],
    previewImage: 'https://images.unsplash.com/photo-1557683316-973673baf926?w=800&auto=format&fit=crop&q=60&ixlib=rb-4.0.3',
    fonts: { heading: 'font-sans', body: 'font-sans' },
    isUltimate: false 
  },
  { 
    id: 'boho-sage', 
    name: 'Boho Sage', 
    category: 'Doğa & Kır',
    description: 'Sıcak krem zemin üzerinde mat adaçayı yeşili ve koyu yosun dokunuşları. Kır düğünleri, yoga kampları ve açık hava etkinlikleri için doğayla bütünleşen, huzurlu bir estetik.',
    colors: ['#F5F2EA', '#7C9A92', '#4A5D56'], 
    previewImage: '/themes/boho-sage.png',
    fonts: { heading: 'font-playfair', body: 'font-lato' },
    isUltimate: true
  },
  { 
    id: 'royal-luxury', 
    name: 'Royal Luxury', 
    category: 'Düğün & Gala',
    description: 'Derin imparatorluk morunun asaleti, antik altının ağırlığıyla buluşuyor. Lüks otel düğünleri, prestijli galalar ve ihtişam gerektiren protokol davetleri için tasarlandı.',
    colors: ['#1A0B2E', '#D4AF37', '#F3E5AB'],
    previewImage: 'themes/royal-luxury.png',
    fonts: { heading: 'font-cinzel', body: 'font-montserrat' },
    isUltimate: true
  },
  { 
    id: 'summit-blue', 
    name: 'Summit Blue', 
    category: 'İş & Eğitim',
    description: 'Soğuk buz mavisi ve güven veren lacivert tonlarıyla inşa edilmiş, net ve profesyonel bir atmosfer. Kurumsal konferanslar, seminerler ve eğitim zirveleri için odağı zirveye taşır.',
    colors: ['#F8FAFC', '#0F172A', '#3B82F6'],
    previewImage: 'themes/summit-blue.png',
    fonts: { heading: 'font-sans', body: 'font-sans' },
    isUltimate: true
  },
  { 
    id: 'neon-nights', 
    name: 'Neon Nights', 
    category: 'Eğlence & Kulüp',
    description: 'Simsiyah OLED zemin üzerinde yüksek voltajlı bir enerji. Patlayan magenta ve elektrik mavisi glitch efektleriyle, gece kulüpleri ve DJ partileri için fütüristik bir deneyim.',
    colors: ['#050505', '#FF00FF', '#00FFFF'],
    previewImage: 'themes/neon-nights.png',
    fonts: { heading: 'font-orbitron', body: 'font-exo2' },
    isUltimate: true
  },
  { 
    id: 'blush-bloom', 
    name: 'Blush & Bloom', 
    category: 'Nişan & Baby Shower',
    description: 'Lavanta esintili bir zemin ve gül kurusu tonlarının yumuşak kucaklaşması. Baby shower, nişan ve romantik kutlamalar için masalsı, sıcak ve sevgi dolu bir dokunuş.',
    colors: ['#FFF0F5', '#E6AAC4', '#8E7CC3'],
    previewImage: 'themes/blush-bloom.png',
    fonts: { heading: 'font-dancing', body: 'font-quicksand' },
    isUltimate: true
  },
  { 
    id: 'crimson-gala', 
    name: 'Crimson Gala', 
    category: 'Kına & Yılbaşı',
    description: 'Tutkulu kan kırmızısı ve geleneksel parlak altın detayların ateşli uyumu. Kına geceleri, yılbaşı partileri ve coşkulu kutlamalar için sıcak ve davetkar bir atmosfer.',
    colors: ['#660000', '#FFD700', '#FFFDD0'],
    previewImage: 'themes/crimson-gala.png',
    fonts: { heading: 'font-abhaya', body: 'font-source' },
    isUltimate: true
  },
  { 
    id: 'tech-terminal', 
    name: 'Tech Terminal', 
    category: 'Teknoloji',
    description: 'GitHub dark modu üzerinde Matrix yeşili kodlar. Hackathonlar, yazılım lansmanları ve gaming etkinlikleri için saf teknoloji ve "raw" veri estetiği.',
    colors: ['#0D1117', '#00FF41', '#C9D1D9'],
    previewImage: 'themes/tech-terminal.png',
    fonts: { heading: 'font-mono', body: 'font-mono' },
    isUltimate: true
  },
];
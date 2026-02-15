import type { Metadata } from "next";
// 1. Gerekli tüm fontları Google modülünden çekiyoruz
import { 
  Inter, 
  Playfair_Display, 
  Lato, 
  Cinzel, 
  Montserrat, 
  Orbitron, 
  Exo_2, 
  Dancing_Script, 
  Quicksand, 
  Abhaya_Libre, 
  Source_Sans_3, 
  Fira_Code 
} from "next/font/google";
import "./globals.css";

// 2. Font Konfigürasyonları (Değişken İsimleri Atama)
// "subsets: ['latin']" performansı artırır, sadece Latin karakterleri yükler.

const inter = Inter({ 
  subsets: ["latin"], 
  variable: "--font-inter",
  display: "swap",
});

const playfair = Playfair_Display({ 
  subsets: ["latin"], 
  variable: "--font-playfair",
  display: "swap",
});

const lato = Lato({ 
  weight: ["300", "400", "700"], // Lato değişken font olmadığı için ağırlıkları belirtiyoruz
  subsets: ["latin"], 
  variable: "--font-lato",
  display: "swap",
});

const cinzel = Cinzel({ 
  subsets: ["latin"], 
  variable: "--font-cinzel",
  display: "swap",
});

const montserrat = Montserrat({ 
  subsets: ["latin"], 
  variable: "--font-montserrat",
  display: "swap",
});

const orbitron = Orbitron({ 
  subsets: ["latin"], 
  variable: "--font-orbitron",
  display: "swap",
});

const exo2 = Exo_2({ 
  subsets: ["latin"], 
  variable: "--font-exo2",
  display: "swap",
});

const dancing = Dancing_Script({ 
  subsets: ["latin"], 
  variable: "--font-dancing",
  display: "swap",
});

const quicksand = Quicksand({ 
  subsets: ["latin"], 
  variable: "--font-quicksand",
  display: "swap",
});

const abhaya = Abhaya_Libre({ 
  weight: ["400", "500", "600", "700", "800"], 
  subsets: ["latin"], 
  variable: "--font-abhaya",
  display: "swap",
});

const sourceSans = Source_Sans_3({ 
  subsets: ["latin"], 
  variable: "--font-source",
  display: "swap",
});

const fira = Fira_Code({ 
  subsets: ["latin"], 
  variable: "--font-fira",
  display: "swap",
});

export const metadata: Metadata = {
  title: "MEMTROPY",
  description: "Etkinlikleriniz için dijital anı duvarı.",
  icons: {
    icon: '/icon.png', 
  }
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr">
      {/* 3. Tüm font değişkenlerini body class'ına enjekte ediyoruz */}
      <body
        className={`
          ${inter.variable} 
          ${playfair.variable} 
          ${lato.variable} 
          ${cinzel.variable} 
          ${montserrat.variable} 
          ${orbitron.variable} 
          ${exo2.variable} 
          ${dancing.variable} 
          ${quicksand.variable} 
          ${abhaya.variable} 
          ${sourceSans.variable} 
          ${fira.variable} 
          antialiased bg-gray-50
        `}
      >
        {children}
      </body>
    </html>
  );
}
"use client";

import { THEMES } from "@/lib/themes";
import { 
  ModernBreezeBackground, CrimsonBackground, RoyalBackground, BohoBackground, 
  SummitBackground, BlushBackground, NeonBackground, TechBackground 
} from "@/components/themes/AnimatedBackgrounds";

interface ThemeWrapperProps {
  themeId: string;
  children: React.ReactNode;
}

export default function ThemeWrapper({ themeId, children }: ThemeWrapperProps) {
    // Themes.ts'den veriyi bul, yoksa varsayılan (ilk) temayı al
    const activeTheme = THEMES.find(t => t.id === themeId) || THEMES[0];
    const [bgColor] = activeTheme.colors;

    return (
        <div className="relative min-h-screen w-full overflow-x-hidden transition-colors duration-700 ease-in-out" style={{ backgroundColor: bgColor }}>
            
            {/* Arka Plan Seçici - Gelecekte yeni tema eklerken buraya eklemen yeterli */}
            {activeTheme.id === 'modern-breeze' && <ModernBreezeBackground />}
            {activeTheme.id === 'crimson-gala' && <CrimsonBackground />}
            {activeTheme.id === 'royal-luxury' && <RoyalBackground />}
            {activeTheme.id === 'boho-sage' && <BohoBackground />}
            {activeTheme.id === 'summit-blue' && <SummitBackground />}
            {activeTheme.id === 'blush-bloom' && <BlushBackground />}
            {activeTheme.id === 'neon-nights' && <NeonBackground />}
            {activeTheme.id === 'tech-terminal' && <TechBackground />}
            
            {/* İçerik Katmanı */}
            <div className="relative z-10">
                {children}
            </div>
        </div>
    );
}
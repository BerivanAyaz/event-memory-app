// lib/compression.ts
import imageCompression from 'browser-image-compression';

/**
 * İstemci tarafı görsel sıkıştırma fonksiyonu
 * @param file Orijinal dosya (File objesi)
 * @returns Sıkıştırılmış dosya (File objesi) veya hata durumunda orijinal dosya
 */
/**
 * İstemci tarafı akıllı resim sıkıştırma.
 * iOS (HEIC) ve Android (High-Res) uyumlu.
 */
export const compressImage = async (file: File): Promise<File> => {
  // Sadece resim dosyalarını işle
  if (!file.type.startsWith('image/')) {
    return file;
  }

  // --- SENIOR AYARLARI ---
  const options = {
    maxSizeMB: 1.5,             // Kaliteyi biraz artırdım (1MB -> 1.5MB)
    maxWidthOrHeight: 1920,     // 1920px (Full HD) - Canlı Duvar için ideal standart
    useWebWorker: true,         // UI donmasını engeller
    initialQuality: 0.85,       // %85 Kalite (Instagram standardı)
    fileType: 'image/jpeg',     // HEIC -> JPEG dönüşümünü zorla
    alwaysKeepResolution: true  // Eğer resim zaten küçükse (örn: 800px), onu büyütme
  };

  try {
    // Sıkıştırma/Dönüştürme
    const compressedFile = await imageCompression(file, options);
    
    // Log (Geliştirme aşamasında takip için)
    console.log(`📸 Fotoğraf İşlendi: ${(file.size / 1024 / 1024).toFixed(2)}MB -> ${(compressedFile.size / 1024 / 1024).toFixed(2)}MB`);
    
    return compressedFile;
  } catch (error) {
    // Graceful Degradation yerine HATA FIRLATMALIYIZ ki üst katman bilsin mi? 
    // Hayır, kullanıcı deneyimi için, eğer sıkıştırma kütüphanesi çökerse (çok nadir),
    // orijinal dosyayı göndermek "Feature'ın çalışması" için daha iyidir.
    // Ancak iOS sorunu genelde 'canvas limit'tir, bu kütüphane onu yönetir.
    console.error("⚠️ Sıkıştırma uyarısı (Orijinal dosya kullanılacak):", error);
    return file; 
  }
};
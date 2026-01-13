// lib/compression.ts
import imageCompression from 'browser-image-compression';

/**
 * İstemci tarafı görsel sıkıştırma fonksiyonu
 * @param file Orijinal dosya (File objesi)
 * @returns Sıkıştırılmış dosya (File objesi) veya hata durumunda orijinal dosya
 */
export const compressImage = async (file: File): Promise<File> => {
  // Sadece resim dosyalarını sıkıştır
  if (!file.type.startsWith('image/')) {
    return file;
  }

  // Sıkıştırma Ayarları
  const options = {
    maxSizeMB: 1,          // Hedef: 1MB altı (genelde 200-500kb olur)
    maxWidthOrHeight: 1920, // Full HD (1080p) yeterli, 4K gereksiz veri
    useWebWorker: true,    // UI donmasın diye arka planda çalıştır
    initialQuality: 0.8,   // %80 kalite (gözle görülür fark yok)
    fileType: 'image/jpeg' // Hepsini JPEG yap (HEIC sorununu çözer)
  };

  try {
    // Sıkıştırma işlemini başlat
    const compressedFile = await imageCompression(file, options);
    
    // Debug için konsola bas (Geliştirme aşamasında ne kadar kar ettiğimizi görelim)
    console.log(`Sıkıştırma Başarılı: ${(file.size / 1024 / 1024).toFixed(2)}MB -> ${(compressedFile.size / 1024 / 1024).toFixed(2)}MB`);
    
    return compressedFile;
  } catch (error) {
    console.error("Sıkıştırma hatası:", error);
    return file; // Hata olursa orijinalini döndür (Yükleme iptal olmasın)
  }
};
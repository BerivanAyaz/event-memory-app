
export const getThumbnailUrl = (url: string | undefined) => {
  if (!url) return "";

  // Videoları pas geç
  if (url.includes(".mp4") || url.includes(".webm") || url.includes(".mov")) {
    return url; 
  }

  // 1. Önce _500x500 ekle
  let newUrl = url.replace(/(\.[^.?]+)(\?|$)/, '_500x500$1$2');

  // 2. Eğer URL içinde "token=" varsa, o kısmı temizle
  // Çünkü orijinal token, thumbnail için geçersizdir.
  // Storage Rules "allow read: if true" olduğu için tokensiz erişebiliriz.
  if (newUrl.includes("&token=")) {
    newUrl = newUrl.split("&token=")[0];
  }

  return newUrl;
};
/**
 * Videodan kapak resmi (Thumbnail) üreten fonksiyon.
 * İşlem tamamen kullanıcının tarayıcısında (Client-Side) gerçekleşir.
 * Sunucu maliyeti: 0 TL.
 */
export const generateVideoThumbnail = (file: File): Promise<File> => {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement("canvas");
    const video = document.createElement("video");

    // Performans ayarları
    video.autoplay = false;
    video.muted = true;
    video.playsInline = true;

    // Dosyayı video kaynağına bağla
    video.src = URL.createObjectURL(file);

    // Video bilgileri (boyut vb.) yüklenince
    video.onloadedmetadata = () => {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      // 1. Saniyedeki kareyi yakala (Kapak kızı pozunu alalım)
      video.currentTime = 1; 
    };

    // Kareye gidildiğinde (Seek tamamlandığında)
    video.onseeked = () => {
      const ctx = canvas.getContext("2d");
      if (ctx) {
        // Kareyi canvas üzerine çiz
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        // Canvas'ı JPEG dosyasına dönüştür (%70 kalite yeterli)
        canvas.toBlob((blob) => {
          if (blob) {
            const thumbFile = new File([blob], "thumbnail.jpg", {
              type: "image/jpeg",
              lastModified: Date.now(),
            });
            resolve(thumbFile);
          } else {
            reject(new Error("Thumbnail blob oluşturulamadı."));
          }
          // Belleği temizle
          URL.revokeObjectURL(video.src);
        }, "image/jpeg", 0.7);
      }
    };

    video.onerror = (e) => {
      reject("Video işlenemedi.");
      URL.revokeObjectURL(video.src);
    };
  });
};
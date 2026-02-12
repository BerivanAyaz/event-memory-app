
export const getThumbnailUrl = (url: string | undefined) => {
  if (!url) return "";

  // Video veya Audio ise olduğu gibi döndür (Onların kendi player'ı veya thumbnail'i var)
  if (url.includes(".mp4") || url.includes(".webm") || url.includes(".mov") || url.includes(".m4a")) {
    return url; 
  }

  // Zaten optimize edilmişse dokunma
  if (url.includes("_500x500")) return url;

  // 1. Token'ı ayır (Eğer varsa)
  const [baseUrl, queryString] = url.split('?');

  // 2. _500x500 ekle (Firebase Extension standardı)
  // Not: Dosya uzantısından önce eklenmeli. Örn: image.jpg -> image_500x500.jpg
  // Basit regex ile son noktayı bulup araya ekleyelim:
  const newBaseUrl = baseUrl.replace(/(\.[\w\d_-]+)$/i, '_500x500$1');

  // 3. Token'sız URL döndür (Public read varsa token gerekmez, yoksa token eklenmeli)
  // Storage kuralların "allow read: if true" olduğu için token'a gerek yok.
  return newBaseUrl;
};
/**
 * Videodan BELLEK DOSTU (iOS Safe) kapak resmi üretir.
 * 4K video gelse bile Canvas'ı küçülterek iOS'un çökmesini engeller.
 */
export const generateVideoThumbnail = (file: File): Promise<File> => {
  return new Promise((resolve, reject) => {
    // 1. iOS için HTML5 Video Elementi Hazırla
    const video = document.createElement("video");
    const canvas = document.createElement("canvas");
    
    // iOS Safari için kritik ayarlar (Ekranda görünmeden render alması için)
    video.autoplay = false;
    video.muted = true;
    video.playsInline = true;
    video.crossOrigin = "anonymous"; // CORS hatasını önler

    // Videoyu yükle
    video.src = URL.createObjectURL(file);

    // 2. Metadata Yüklendiğinde (Boyutları Al)
    video.onloadedmetadata = () => {
      // --- SENIOR TOUCH: DOWNSAMPLING (KÜÇÜLTME) ---
      // Orijinal boyut yerine, en uzun kenarı 640px'e sabitliyoruz.
      // Bu, 4K videonun RAM kullanımını ~40MB'dan ~2MB'a düşürür. iOS ÇÖKMEZ.
      const MAX_SIZE = 640; 
      let width = video.videoWidth;
      let height = video.videoHeight;

      if (width > height) {
        if (width > MAX_SIZE) {
          height *= MAX_SIZE / width;
          width = MAX_SIZE;
        }
      } else {
        if (height > MAX_SIZE) {
          width *= MAX_SIZE / height;
          height = MAX_SIZE;
        }
      }

      canvas.width = width;
      canvas.height = height;

      // Videonun 0.5. saniyesine git (Başı siyahsa diye biraz ileri alıyoruz)
      // iOS'ta 'seek' işlemi bazen metadata'dan sonra tetiklenmeli
      video.currentTime = 0.5; 
    };

    // 3. Kare Hazır Olduğunda (Çiz ve Kaydet)
    video.onseeked = () => {
      const ctx = canvas.getContext("2d");
      if (ctx) {
        // Tuvale çiz
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        // JPEG'e çevir (%80 kalite - Yeterli ve hafif)
        canvas.toBlob((blob) => {
          if (blob) {
            const thumbFile = new File([blob], "thumbnail.jpg", {
              type: "image/jpeg",
              lastModified: Date.now(),
            });
            resolve(thumbFile);
          } else {
            reject(new Error("Thumbnail oluşturulamadı (Blob null)."));
          }
          
          // --- TEMİZLİK (iOS İÇİN ÇOK ÖNEMLİ) ---
          // Belleği elle boşaltmazsak 5. videoda uygulama çöker.
          URL.revokeObjectURL(video.src);
          video.remove();
          canvas.remove();
        }, "image/jpeg", 0.8);
      } else {
        reject(new Error("Canvas context alınamadı."));
      }
    };

    // Hata Yönetimi
    video.onerror = (e) => {
      reject(new Error("Video işlenemedi (Codec desteklenmiyor olabilir)."));
      URL.revokeObjectURL(video.src);
    };
  });
};
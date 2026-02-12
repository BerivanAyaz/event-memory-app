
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
 * Videodan DOM ENJEKSİYONU ile güvenli kapak resmi üretir.
 * iOS uyumlu: Videoyu gerçekten sayfaya ekler, işi bitince siler.
 */
export const generateVideoThumbnail = async (file: File): Promise<File | null> => {
  return new Promise((resolve) => {
    // 1. Video ve Canvas Elementlerini Oluştur
    const video = document.createElement("video");
    const canvas = document.createElement("canvas");
    
    // iOS Safari'yi kandırmak için sessiz ve otomatik oynatma ayarları
    video.autoplay = true; // Oynat ki kare yüklesin
    video.muted = true;    // Ses olmasın
    video.playsInline = true; // Tam ekran olmasın
    video.crossOrigin = "anonymous";

    // 2. Videoyu gerçekten DOM'a (Sayfaya) ekle ama GİZLE
    // Bu, iOS'un "Ekranda yoksa işlemem" kuralını aşar.
    video.style.position = "fixed";
    video.style.top = "-9999px";
    video.style.left = "-9999px";
    video.style.opacity = "0";
    video.style.zIndex = "-9999";
    document.body.appendChild(video);

    // Kaynak ata
    const videoUrl = URL.createObjectURL(file);
    video.src = videoUrl;

    // Temizlik Fonksiyonu
    const cleanUp = () => {
        try {
            document.body.removeChild(video); // Sayfadan sil
            URL.revokeObjectURL(videoUrl);    // Belleği boşalt
            video.remove();
            canvas.remove();
        } catch (e) {
            // Zaten silindiyse hata verme
        }
    };

    // Zaman Aşımı Sigortası (3 Saniye)
    // Eğer iOS takılırsa, 3 saniye sonra işlemi iptal et ve null dön.
    const timeoutId = setTimeout(() => {
        console.warn("⏳ Thumbnail oluşturma zaman aşımı.");
        cleanUp();
        resolve(null);
    }, 3000);

    // 3. Veri Yüklendiğinde (Hızlı Yakala)
    video.onloadeddata = () => {
        // Videoyu durdur, yormasın
        video.pause();

        // 4. Çözünürlük Ayarı (Downsampling)
        // 4K videoyu 640px canvas'a çizerek RAM'i koru.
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

        // 5. Çizim Yap
        try {
            const ctx = canvas.getContext("2d");
            if (ctx) {
                ctx.drawImage(video, 0, 0, width, height);
                
                // Blob'a çevir (JPEG formatında)
                canvas.toBlob((blob) => {
                    clearTimeout(timeoutId); // Zaman aşımını iptal et
                    if (blob) {
                        const thumbFile = new File([blob], "thumbnail.jpg", {
                            type: "image/jpeg",
                            lastModified: Date.now(),
                        });
                        resolve(thumbFile);
                    } else {
                        resolve(null);
                    }
                    cleanUp();
                }, "image/jpeg", 0.7); // %70 kalite, hızlı sıkıştırma
            } else {
                clearTimeout(timeoutId);
                resolve(null);
                cleanUp();
            }
        } catch (err) {
            console.error("Canvas hatası:", err);
            clearTimeout(timeoutId);
            resolve(null);
            cleanUp();
        }
    };

    // Hata Yönetimi
    video.onerror = () => {
        console.warn("Video yüklenemedi.");
        clearTimeout(timeoutId);
        cleanUp();
        resolve(null);
    };
  });
};
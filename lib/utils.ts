// lib/utils.ts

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
import * as functions from "firebase-functions/v1";
import * as admin from "firebase-admin";
import * as path from "path";
import * as os from "os";
import * as fs from "fs";

declare var require: any;

const ffmpeg = require("fluent-ffmpeg");
const ffmpeg_static = require("ffmpeg-static");

admin.initializeApp();

const runtimeOpts = {
  timeoutSeconds: 300,
  memory: "1GB" as const,
};

export const processVideo = functions
  .runWith(runtimeOpts)
  .region("europe-west1") 
  .storage.object()
  .onFinalize(async (object: any) => {
    const fileBucket = object.bucket;
    const filePath = object.name; 
    const contentType = object.contentType; // Örn: video/mp4 veya application/octet-stream

    if (!filePath) return console.log("Dosya yolu yok.");

    // GÜNCELLEME BURADA: Dosya adını erkenden alıyoruz
    const fileName = path.basename(filePath);
    
    // Zaten işlenmiş bir video ise dur (Sonsuz döngüyü engelle)
    if (fileName.includes("_processed")) return console.log("Zaten işlenmiş video, pas geçildi.");

    // AKILLI KONTROL:
    // 1. Dosya türü "video/" ile mi başlıyor?
    // 2. VEYA dosya uzantısı .mp4, .mov, .avi, .mkv ile mi bitiyor?
    const isVideoType = contentType && contentType.startsWith("video/");
    const isVideoExtension = [".mp4", ".mov", ".avi", ".mkv"].some(ext => fileName.toLowerCase().endsWith(ext));

    if (!isVideoType && !isVideoExtension) {
        return console.log(`Bu bir video değil (Tür: ${contentType}, Dosya: ${fileName})`);
    }

    const fileDir = path.dirname(filePath);
    const workingDir = path.join(os.tmpdir(), "process_video");
    const tempFilePath = path.join(workingDir, fileName);
    
    const processedFileName = fileName.replace(/\.[^/.]+$/, "") + "_processed.mp4";
    const thumbnailFileName = fileName.replace(/\.[^/.]+$/, "") + "_thumb.jpg";
    
    const tempProcessedPath = path.join(workingDir, processedFileName);
    const tempThumbnailPath = path.join(workingDir, thumbnailFileName);
    
    const targetStorageVideoPath = path.join(fileDir, processedFileName);
    const targetStorageThumbPath = path.join(fileDir, thumbnailFileName);

    await fs.promises.mkdir(workingDir, { recursive: true });

    const bucket = admin.storage().bucket(fileBucket);

    try {
      console.log("⬇️ Video indiriliyor:", fileName);
      await bucket.file(filePath).download({ destination: tempFilePath });

      console.log("🎬 FFmpeg işlemi başlıyor...");
      
      await new Promise<void>((resolve, reject) => {
        ffmpeg(tempFilePath)
          .setFfmpegPath(ffmpeg_static)
          .outputOptions([
            '-vf scale=-2:720', 
            '-c:v libx264',     
            '-crf 23',          
            '-preset veryfast', 
            '-movflags +faststart' 
          ])
          .output(tempProcessedPath)
          .on("end", () => resolve())
          .on("error", (err: any) => reject(err))
          .run();
      });

      console.log("📸 Thumbnail alınıyor...");
      await new Promise<void>((resolve, reject) => {
        ffmpeg(tempFilePath)
          .setFfmpegPath(ffmpeg_static)
          .screenshots({
            timestamps: ['00:00:01.000'],
            filename: thumbnailFileName,
            folder: workingDir,
            size: '500x?'
          })
          .on("end", () => resolve())
          .on("error", (err: any) => reject(err));
      });

      console.log("⬆️ Yeni dosyalar yükleniyor...");
      
      await bucket.upload(tempProcessedPath, {
        destination: targetStorageVideoPath,
        metadata: { contentType: 'video/mp4' }
      });

      await bucket.upload(tempThumbnailPath, {
        destination: targetStorageThumbPath,
        metadata: { contentType: 'image/jpeg' }
      });

      console.log("💾 Firestore güncelleniyor...");
      
      // storagePath ile dökümanı bul
      // Not: Eğer dosya yüklenirken veritabanına henüz yazılmadıysa burada bekleme yapabiliriz
      // ama şimdilik doğrudan sorguluyoruz.
      const snapshot = await admin.firestore()
        .collection("media")
        .where("storagePath", "==", filePath)
        .limit(1)
        .get();

      if (!snapshot.empty) {
        const doc = snapshot.docs[0];
        const baseUrl = `https://firebasestorage.googleapis.com/v0/b/${fileBucket}/o/`;
        
        const newVideoUrl = `${baseUrl}${encodeURIComponent(targetStorageVideoPath)}?alt=media`;
        const newThumbUrl = `${baseUrl}${encodeURIComponent(targetStorageThumbPath)}?alt=media`;

        await doc.ref.update({
          url: newVideoUrl, 
          thumbnailUrl: newThumbUrl, 
          storagePath: targetStorageVideoPath, 
          processed: true,
          originalDeleted: true,
          type: "video" // Türü garantiye al
        });
        console.log("✅ Firestore güncellendi.");
      } else {
        console.log("⚠️ DİKKAT: Firestore'da bu dosya için kayıt bulunamadı! (storagePath eşleşmedi)");
      }

      console.log("🗑️ Orijinal dev dosya siliniyor...");
      await bucket.file(filePath).delete();

    } catch (error) {
      console.error("HATA OLUŞTU:", error);
    } finally {
      if (fs.existsSync(tempFilePath)) fs.unlinkSync(tempFilePath);
      if (fs.existsSync(tempProcessedPath)) fs.unlinkSync(tempProcessedPath);
      if (fs.existsSync(tempThumbnailPath)) fs.unlinkSync(tempThumbnailPath);
    }
  });
import * as functions from "firebase-functions/v1";
import * as admin from "firebase-admin";
import * as path from "path";
import * as os from "os";
import * as fs from "fs";
import * as crypto from "crypto";

declare var require: any;

const ffmpeg = require("fluent-ffmpeg");
const ffmpeg_static = require("ffmpeg-static");

admin.initializeApp();

const runtimeOpts = {
  timeoutSeconds: 300,
  memory: "1GB" as const,
};

// Maksimum izin verilen ham video boyutu: 100 MB (DoS ve Out-of-Memory koruması)
const MAX_VIDEO_SIZE_BYTES = 100 * 1024 * 1024;

export const processVideo = functions
  .runWith(runtimeOpts)
  .region("europe-west1")
  .storage.object()
  .onFinalize(async (object: any) => {
    const fileBucket = object.bucket;
    const filePath = object.name;
    const contentType = object.contentType;

    if (!filePath) return console.log("Dosya yolu yok.");

    // 1. GÜVENLİK: Boyut Sınırı Kontrolü
    if (object.size && Number(object.size) > MAX_VIDEO_SIZE_BYTES) {
      console.warn(`⚠️ Video boyutu sınırı aşıldı (${object.size} bytes), işlem iptal edildi.`);
      return;
    }

    const fileName = path.basename(filePath);

    // Sonsuz döngüyü engelle
    if (fileName.includes("_processed")) {
      return console.log("Zaten işlenmiş video, pas geçildi.");
    }

    // Dosya türü veya uzantı kontrolü
    const isVideoType = contentType && contentType.startsWith("video/");
    const isVideoExtension = [".mp4", ".mov", ".avi", ".mkv"].some((ext) =>
      fileName.toLowerCase().endsWith(ext)
    );

    if (!isVideoType && !isVideoExtension) {
      return console.log(`Bu bir video değil (Tür: ${contentType}, Dosya: ${fileName})`);
    }

    // 2. GÜVENLİK: Eşzamanlı yüklemelerde çakışmayı ve Path Traversal'ı önlemek için izole UUID klasörü
    const sessionId = crypto.randomUUID();
    const workingDir = path.join(os.tmpdir(), "process_video", sessionId);
    const tempFilePath = path.join(workingDir, fileName);

    const baseNameWithoutExt = fileName.replace(/\.[^/.]+$/, "");
    const processedFileName = `${baseNameWithoutExt}_processed.mp4`;
    const thumbnailFileName = `${baseNameWithoutExt}_thumb.jpg`;

    const tempProcessedPath = path.join(workingDir, processedFileName);
    const tempThumbnailPath = path.join(workingDir, thumbnailFileName);

    // 3. GÜVENLİK & STANDART: Cloud Storage yolları için her zaman POSIX ('/') ayırıcı kullan
    const fileDir = path.posix.dirname(filePath);
    const targetStorageVideoPath = path.posix.join(fileDir, processedFileName);
    const targetStorageThumbPath = path.posix.join(fileDir, thumbnailFileName);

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
            "-vf scale=-2:720",
            "-c:v libx264",
            "-crf 23",
            "-preset veryfast",
            "-movflags +faststart",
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
            timestamps: ["00:00:01.000"],
            filename: thumbnailFileName,
            folder: workingDir,
            size: "500x?",
          })
          .on("end", () => resolve())
          .on("error", (err: any) => reject(err));
      });

      console.log("⬆️ Yeni dosyalar yükleniyor...");
      await bucket.upload(tempProcessedPath, {
        destination: targetStorageVideoPath,
        metadata: { contentType: "video/mp4" },
      });

      await bucket.upload(tempThumbnailPath, {
        destination: targetStorageThumbPath,
        metadata: { contentType: "image/jpeg" },
      });

      console.log("💾 Firestore güncelleniyor...");
      const snapshot = await admin
        .firestore()
        .collection("media")
        .where("storagePath", "==", filePath)
        .limit(1)
        .get();

      if (!snapshot.empty) {
        const doc = snapshot.docs[0];
        const baseUrl = `https://googleapis.com{fileBucket}/o/`;

        const newVideoUrl = `${baseUrl}${encodeURIComponent(targetStorageVideoPath)}?alt=media`;
        const newThumbUrl = `${baseUrl}${encodeURIComponent(targetStorageThumbPath)}?alt=media`;

        await doc.ref.update({
          url: newVideoUrl,
          thumbnailUrl: newThumbUrl,
          storagePath: targetStorageVideoPath,
          processed: true,
          originalDeleted: true,
          type: "video",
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
      // İzole geçici klasörü ve içindeki tüm dosyaları tek seferde temizle (RAM sızıntısını önler)
      if (fs.existsSync(workingDir)) {
        fs.rmSync(workingDir, { recursive: true, force: true });
      }
    }
  });

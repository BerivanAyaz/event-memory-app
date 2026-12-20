// lib/faceRecognition.ts
// NOT: Next.js 16 (Turbopack) SSR uyumluluğu için @vladmandic/face-api dinamik olarak yalnızca tarayıcıda yüklenir.

export interface DetectedFace {
  descriptor: number[]; // 128-boyutlu yüz öznitelik vektörü (Firestore uyumlu düz dizi)
  box: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  score: number;
}

export interface FaceMatchResult {
  mediaId: string;
  distance: number;
  similarity: number; // %0 - %100 arası benzerlik oranı
}

export interface FaceCluster {
  clusterId: string;
  representativeDescriptor: number[];
  mediaIds: string[];
  sampleThumbnailUrl?: string;
}

let faceapiInstance: typeof import("@vladmandic/face-api") | null = null;
let modelsLoaded = false;
let loadingPromise: Promise<void> | null = null;

/**
 * Kütüphaneyi yalnızca tarayıcı ortamında (Client-Side) güvenli şekilde yükler.
 */
const getFaceApi = async () => {
  if (typeof window === "undefined") {
    throw new Error("Yüz tanıma motoru yalnızca tarayıcı ortamında çalışır.");
  }
  if (!faceapiInstance) {
    faceapiInstance = await import("@vladmandic/face-api");
  }
  return faceapiInstance;
};

/**
 * Yüz tanıma modellerini (SSD MobileNetV1, 68-Landmark, ResNet-34 FaceRecognitionNet)
 * lazy-loading ve singleton deseniyle yalnızca ihtiyaç duyulduğunda belleğe yükler.
 */
export const loadFaceModels = async (modelUri = "/models"): Promise<void> => {
  if (modelsLoaded) return;
  if (loadingPromise) return loadingPromise;

  loadingPromise = (async () => {
    try {
      const faceapi = await getFaceApi();
      await Promise.all([
        faceapi.nets.ssdMobilenetv1.loadFromUri(modelUri),
        faceapi.nets.faceLandmark68Net.loadFromUri(modelUri),
        faceapi.nets.faceRecognitionNet.loadFromUri(modelUri),
      ]);
      modelsLoaded = true;
    } catch (error) {
      loadingPromise = null;
      console.error("Yüz tanıma modelleri yüklenemedi:", error);
      throw new Error("Yapay zeka modelleri başlatılamadı.");
    }
  })();

  return loadingPromise;
};

/**
 * Verilen görsel kaynağından (HTMLImageElement, File veya Blob) tüm yüzleri tespit eder
 * ve her yüz için 128 boyutlu öznitelik vektörü (embedding) çıkarır.
 */
export const extractFaceDescriptors = async (
  input: HTMLImageElement | File | Blob
): Promise<DetectedFace[]> => {
  const faceapi = await getFaceApi();
  await loadFaceModels();

  let imageElement: HTMLImageElement;
  let objectUrl: string | null = null;

  if (input instanceof HTMLImageElement) {
    imageElement = input;
  } else {
    objectUrl = URL.createObjectURL(input);
    imageElement = await faceapi.fetchImage(objectUrl);
  }

  try {
    const detections = await faceapi
      .detectAllFaces(imageElement, new faceapi.SsdMobilenetv1Options({ minConfidence: 0.55 }))
      .withFaceLandmarks()
      .withFaceDescriptors();

    return detections.map((det) => ({
      descriptor: Array.from(det.descriptor),
      box: {
        x: Math.round(det.detection.box.x),
        y: Math.round(det.detection.box.y),
        width: Math.round(det.detection.box.width),
        height: Math.round(det.detection.box.height),
      },
      score: Number(det.detection.score.toFixed(3)),
    }));
  } finally {
    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
    }
  }
};

/**
 * İki 128-boyutlu yüz vektörü arasındaki Öklid Mesafesini (Euclidean Distance) hesaplar.
 * Kütüphaneyi beklemeden saf matematiksel hesaplama yapar (SSR + Client uyumlu).
 */
export const calculateFaceDistance = (
  descriptorA: number[] | Float32Array,
  descriptorB: number[] | Float32Array
): number => {
  if (descriptorA.length !== descriptorB.length) return Infinity;
  let sum = 0;
  for (let i = 0; i < descriptorA.length; i++) {
    const diff = descriptorA[i] - descriptorB[i];
    sum += diff * diff;
  }
  return Math.sqrt(sum);
};

/**
 * Hedef selfie vektörünü etkinlikteki tüm medya vektörleriyle karşılaştırarak
 * eşleşen fotoğrafları benzerlik oranına göre sıralı döndürür.
 */
export const findMatchingMedia = (
  targetDescriptor: number[],
  mediaList: Array<{ id: string; faceDescriptors?: number[][] }>,
  threshold = 0.55
): FaceMatchResult[] => {
  const matches: FaceMatchResult[] = [];

  for (const media of mediaList) {
    if (!media.faceDescriptors || media.faceDescriptors.length === 0) continue;

    let bestDistance = Infinity;
    for (const candidateDescriptor of media.faceDescriptors) {
      if (candidateDescriptor.length !== targetDescriptor.length) continue;
      const dist = calculateFaceDistance(targetDescriptor, candidateDescriptor);
      if (dist < bestDistance) {
        bestDistance = dist;
      }
    }

    if (bestDistance <= threshold) {
      const similarity = Math.max(0, Math.min(100, Math.round((1 - bestDistance) * 100)));
      matches.push({
        mediaId: media.id,
        distance: Number(bestDistance.toFixed(4)),
        similarity,
      });
    }
  }

  return matches.sort((a, b) => a.distance - b.distance);
};

/**
 * Etkinlikteki tüm fotoğrafların yüz vektörlerini tek geçişli aglomeratif (greedy leader)
 * kümeleme algoritması ile kişi bazlı gruplara ayırır.
 */
export const clusterEventFaces = (
  mediaList: Array<{ id: string; url: string; faceDescriptors?: number[][] }>,
  threshold = 0.55
): FaceCluster[] => {
  const clusters: FaceCluster[] = [];

  for (const media of mediaList) {
    if (!media.faceDescriptors || media.faceDescriptors.length === 0) continue;

    for (const descriptor of media.faceDescriptors) {
      let matchedCluster: FaceCluster | null = null;
      let minDistance = threshold;

      for (const cluster of clusters) {
        const dist = calculateFaceDistance(descriptor, cluster.representativeDescriptor);
        if (dist < minDistance) {
          minDistance = dist;
          matchedCluster = cluster;
        }
      }

      if (matchedCluster) {
        if (!matchedCluster.mediaIds.includes(media.id)) {
          matchedCluster.mediaIds.push(media.id);
        }
      } else {
        clusters.push({
          clusterId: `person_${clusters.length + 1}`,
          representativeDescriptor: descriptor,
          mediaIds: [media.id],
          sampleThumbnailUrl: media.url,
        });
      }
    }
  }

  return clusters.sort((a, b) => b.mediaIds.length - a.mediaIds.length);
};

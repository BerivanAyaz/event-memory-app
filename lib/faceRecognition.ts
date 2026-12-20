// lib/faceRecognition.ts
// NOT: Next.js 16 (Turbopack) SSR uyumluluğu için @vladmandic/face-api dinamik olarak yalnızca tarayıcıda yüklenir.

export interface FaceBoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Firestore nested-array (number[][]) kısıtını aşmak için kullanılan
 * düzleştirilmiş nesne tabanlı yüz öznitelik şeması.
 */
export interface StoredFaceEmbedding {
  vector: number[]; // 128-boyutlu L2-normalize yüz vektörü
  box?: FaceBoundingBox;
  score?: number;
}

export interface DetectedFace {
  descriptor: number[];
  box: FaceBoundingBox;
  score: number;
}

export type MatchConfidenceBand = "high" | "medium";

export interface FaceMatchResult {
  mediaId: string;
  distance: number;
  confidenceScore: number; // 0.55 eşiğine göre kalibre edilmiş %0 - %100 güven puanı
  confidenceBand: MatchConfidenceBand;
}

export interface FaceCluster {
  clusterId: string; // İlk yüz vektöründen türetilen deterministik sabit kimlik
  centroidDescriptor: number[]; // Kümeye yüz eklendikçe güncellenen ağırlıklı merkez vektör
  faceCount: number; // Centroid ortalaması için kümedeki toplam yüz sayısı
  mediaIds: string[];
  sampleThumbnailUrl?: string;
  sampleFaceBox?: FaceBoundingBox;
}

let faceapiInstance: typeof import("@vladmandic/face-api") | null = null;
let modelsLoaded = false;
let loadingPromise: Promise<void> | null = null;

const getFaceApi = async () => {
  if (typeof window === "undefined") {
    throw new Error("Yüz tanıma motoru yalnızca tarayıcı ortamında çalışır.");
  }
  if (!faceapiInstance) {
    faceapiInstance = await import("@vladmandic/face-api");
  }
  return faceapiInstance;
};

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
 * 128D yüz vektöründen deterministik ve sabit bir küme kimliği (hash) üretir.
 * Sıralama değişse bile aynı kümenin ID'si değişmez.
 */
const generateDeterministicClusterId = (vector: number[]): string => {
  let hash = 2166136261;
  for (let i = 0; i < vector.length; i++) {
    const quantized = Math.round(vector[i] * 1000);
    hash ^= quantized & 0xff;
    hash = Math.imul(hash, 16777619);
  }
  return `cluster_${(hash >>> 0).toString(16)}`;
};

/**
 * Medya kaydındaki eski (number[][]) veya yeni (StoredFaceEmbedding[]) formatını
 * güvenli şekilde standart StoredFaceEmbedding[] dizisine dönüştürür.
 */
const normalizeEmbeddings = (media: {
  faceEmbeddings?: StoredFaceEmbedding[];
  faceDescriptors?: number[][];
}): StoredFaceEmbedding[] => {
  if (Array.isArray(media.faceEmbeddings) && media.faceEmbeddings.length > 0) {
    return media.faceEmbeddings.filter((e) => Array.isArray(e.vector) && e.vector.length === 128);
  }
  if (Array.isArray(media.faceDescriptors) && media.faceDescriptors.length > 0) {
    return media.faceDescriptors
      .filter((vec) => Array.isArray(vec) && vec.length === 128)
      .map((vector) => ({ vector }));
  }
  return [];
};

export const extractFaceDescriptors = async (
  input: HTMLImageElement | HTMLVideoElement | File | Blob
): Promise<DetectedFace[]> => {
  const faceapi = await getFaceApi();
  await loadFaceModels();

  let mediaElement: HTMLImageElement | HTMLVideoElement;
  let objectUrl: string | null = null;

  if (input instanceof HTMLImageElement || input instanceof HTMLVideoElement) {
    mediaElement = input;
  } else {
    objectUrl = URL.createObjectURL(input);
    mediaElement = await faceapi.fetchImage(objectUrl);
  }

  try {
    const detections = await faceapi
      .detectAllFaces(mediaElement, new faceapi.SsdMobilenetv1Options({ minConfidence: 0.55 }))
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
 * Öklid mesafesini [0, threshold] aralığına göre kalibre edilmiş güven puanına dönüştürür.
 * d = 0.00 -> %100 güven, d = 0.40 -> ~%75 güven, d = 0.55 (eşik) -> %60 güven.
 */
const calibrateConfidence = (distance: number, threshold: number): {
  confidenceScore: number;
  confidenceBand: MatchConfidenceBand;
} => {
  const normalized = Math.max(0, Math.min(1, 1 - distance / (threshold * 1.6)));
  const confidenceScore = Math.round(normalized * 100);
  const confidenceBand: MatchConfidenceBand = distance <= threshold * 0.78 ? "high" : "medium";
  return { confidenceScore, confidenceBand };
};

export const findMatchingMedia = (
  targetDescriptor: number[],
  mediaList: Array<{
    id: string;
    faceEmbeddings?: StoredFaceEmbedding[];
    faceDescriptors?: number[][];
  }>,
  threshold = 0.55
): FaceMatchResult[] => {
  const matches: FaceMatchResult[] = [];

  for (const media of mediaList) {
    const embeddings = normalizeEmbeddings(media);
    if (embeddings.length === 0) continue;

    let bestDistance = Infinity;
    for (const candidate of embeddings) {
      const dist = calculateFaceDistance(targetDescriptor, candidate.vector);
      if (dist < bestDistance) {
        bestDistance = dist;
      }
    }

    if (bestDistance <= threshold) {
      const { confidenceScore, confidenceBand } = calibrateConfidence(bestDistance, threshold);
      matches.push({
        mediaId: media.id,
        distance: Number(bestDistance.toFixed(4)),
        confidenceScore,
        confidenceBand,
      });
    }
  }

  return matches.sort((a, b) => a.distance - b.distance);
};

/**
 * Online Centroid (Hareketli Ağırlıklı Ortalama) güncellemeli ve deterministik ID'li
 * aglomeratif yüz kümeleme algoritması.
 */
export const clusterEventFaces = (
  mediaList: Array<{
    id: string;
    url: string;
    faceEmbeddings?: StoredFaceEmbedding[];
    faceDescriptors?: number[][];
  }>,
  threshold = 0.55
): FaceCluster[] => {
  const clusters: FaceCluster[] = [];

  for (const media of mediaList) {
    const embeddings = normalizeEmbeddings(media);
    if (embeddings.length === 0) continue;

    for (const item of embeddings) {
      let matchedCluster: FaceCluster | null = null;
      let minDistance = threshold;

      for (const cluster of clusters) {
        const dist = calculateFaceDistance(item.vector, cluster.centroidDescriptor);
        if (dist < minDistance) {
          minDistance = dist;
          matchedCluster = cluster;
        }
      }

      if (matchedCluster) {
        // Hareketli Ortalama (Online Centroid) Güncellemesi:
        // Kümeye yeni yüz eklendikçe merkez vektörü kaydırarak açı/ışık sapmasını (drift) önler.
        const n = matchedCluster.faceCount;
        matchedCluster.centroidDescriptor = matchedCluster.centroidDescriptor.map(
          (val, idx) => (val * n + item.vector[idx]) / (n + 1)
        );
        matchedCluster.faceCount = n + 1;

        if (!matchedCluster.mediaIds.includes(media.id)) {
          matchedCluster.mediaIds.push(media.id);
        }
      } else {
        clusters.push({
          clusterId: generateDeterministicClusterId(item.vector),
          centroidDescriptor: [...item.vector],
          faceCount: 1,
          mediaIds: [media.id],
          sampleThumbnailUrl: media.url,
          sampleFaceBox: item.box,
        });
      }
    }
  }

  return clusters.sort((a, b) => b.mediaIds.length - a.mediaIds.length);
};

# MEMTROPY — QR-DRIVEN EVENT MEMORY & EDGE-AI FACE CLUSTERING PLATFORM

**MemTropy** is a zero-install, real-time event memory sharing and live projection platform. Guests scan a QR code to upload photos and videos, leave text or voice guestbook messages, and find their own photos using client-side face detection and recognition without downloading a mobile app.

---

## KEY FEATURES

- **Zero-Install Guest Portal (`/e/[id]`)**: Device-bound sessions with KVKK consent, client-side image compression (`browser-image-compression`), iOS/Android video thumbnail generation, and a text/voice guestbook (`MediaRecorder` API).
- **Edge-AI Face Detection, "Find Me" & Face Clustering (`lib/faceRecognition.ts`)**:
  - **Face Detection & Landmark Extraction**: Runs **SSD MobileNet V1** and **68-Point Landmark** models directly in the browser via WebGL (`@vladmandic/face-api`) with live camera confidence feedback, frame-overlap locking, and zero server inference cost.
  - **Face Recognition & Matching**: Extracts **128-dimensional face embeddings** (ResNet-34) from live camera snapshots, uploaded selfies, or event media and matches them via Euclidean distance ($d \le 0.55$).
  - **Person Albums (Face Clustering)**: Groups event photos into person albums using **Online Centroid Clustering** with deterministic **FNV-1a IDs**, custom naming in `FaceClustersTab`, and one-click photo filtering in `FaceSearchModal`.
- **Host Moderation Dashboard (`/dashboard/[id]`)**: Real-time approval queue, device-level ban/unban controls, AI person albums (`FaceClustersTab`), dynamic multi-theme engine, and bulk ZIP export (`JSZip`).
- **Live Projection Wall (`/live/[id]`)**: Smart-Mix slideshow algorithm interleaving fresh uploads, top-liked media, and guestbook notes with hidden DOM preloading.
- **Serverless Media & Security Architecture**:
  - **Cloud Functions (`functions/`)**: Automated 720p H.264 FFmpeg transcoding with a 100MB payload guard and isolated UUID temporary directories.
  - **Security (`firestore.rules` & `next.config.ts`)**: Role-Based Access Control (RBAC), field-level write restrictions, server-side ban enforcement, and HTTP security headers.

---

## TECH STACK

- **Frontend**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS, Framer Motion
- **Edge AI / Vision**: `@vladmandic/face-api` (TensorFlow.js / WebGL), HTML5 Canvas & MediaDevices API
- **Backend & Cloud**: Firebase Authentication, Cloud Firestore, Cloud Storage, Cloud Functions (Node.js + FFmpeg)

---

## LOCAL SETUP

1. **Clone and install dependencies**:

   ```bash
   git clone [https://github.com/BerivanAyaz/event-memory-app.git](https://github.com/BerivanAyaz/event-memory-app.git)
   cd event-memory-app
   npm install
   ```
2. **Copy pre-trained face-api weights for local Edge-AI inference**:

    ```bash
    mkdir -p public/models
    cp -r node_modules/@vladmandic/face-api/model/* public/models/
    ```
3. **Configure environment variables**:

Create a .env.local file in the root directory with your Firebase credentials:
    ```bash
    NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_auth_domain
    NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
    NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_storage_bucket
    NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
    NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
    ```
4. **Run the development server**:

    ```bash
    npm run dev
    ```

## PORTFOLIO & DEPLOYMENT NOTE
Note: To prevent unauthorized storage consumption on the free Firebase Spark tier during public portfolio hosting, write access to the live cloud database is locked in production. All security rules (firestore.rules), serverless functions (functions/), and Edge-AI face detection/recognition pipelines (lib/faceRecognition.ts, FaceSearchModal.tsx, FaceClustersTab.tsx) are fully available in the codebase.
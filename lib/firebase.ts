import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getAuth } from "firebase/auth";

// .env.local dosyasındaki şifreleri alıyoruz

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

// Uygulamayı başlat (Eğer zaten başladıysa tekrar başlatma, hata verir)
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

// Veritabanı ve Depolama servislerini dışarı aktar
const db = getFirestore(app);
const storage = getStorage(app);

const auth = getAuth(app); 
export { db, storage, auth };
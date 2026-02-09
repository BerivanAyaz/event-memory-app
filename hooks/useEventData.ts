// hooks/useEventData.ts
"use client";

import { useState, useEffect } from "react";
import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { 
  collection, query, where, getDocs, addDoc, 
  serverTimestamp, onSnapshot, orderBy, doc, updateDoc, deleteDoc
} from "firebase/firestore";

export function useEventData() {
  const [user, setUser] = useState<any>(null);
  const [eventData, setEventData] = useState<any>(null);
  const [photos, setPhotos] = useState<any[]>([]);
  const [messages, setMessages] = useState<any[]>([]); // <--- YENİ: Mesajlar State
  const [loading, setLoading] = useState(true);

// -----------------------------------------------------------------------
  // 1. ADIM: AUTH DİNLEYİCİSİ (Sadece Kullanıcıyı Takip Et)
  // -----------------------------------------------------------------------
  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (!currentUser) {
        setLoading(false);
        setEventData(null); // Kullanıcı çıkarsa veriyi temizle
      }
    });
    return () => unsubscribeAuth(); // Temizlik
  }, []);

  // -----------------------------------------------------------------------
  // 2. ADIM: ETKİNLİK DİNLEYİCİSİ (Kullanıcı Varsa Etkinliği Canlı Dinle)
  // -----------------------------------------------------------------------
  useEffect(() => {
    if (!user) return; // Kullanıcı yoksa çalışma

    // Etkinlikleri 'ownerId'ye göre sorgula
    const q = query(collection(db, "events"), where("ownerId", "==", user.uid));

    // CANLI DİNLEME (onSnapshot)
    const unsubscribeEvent = onSnapshot(q, (snapshot) => {
      if (!snapshot.empty) {
        const docData = snapshot.docs[0].data();
        const eventId = snapshot.docs[0].id;
        // Etkinlik verisi değişirse (örn: tema değişti) anında güncellenir
        setEventData({ id: eventId, ...docData });
      } else {
        setEventData(null);
      }
      setLoading(false); // İlk veri geldi, yükleniyor'u kapat
    }, (error) => {
      console.error("Etkinlik verisi alınamadı:", error);
      setLoading(false);
    });

    return () => unsubscribeEvent(); // Component kapanırsa dinlemeyi durdur
  }, [user]); // Sadece 'user' değişirse çalışır

  // -----------------------------------------------------------------------
  // 3. ADIM: İÇERİK DİNLEYİCİLERİ (Etkinlik Varsa Medya/Mesaj Dinle)
  // -----------------------------------------------------------------------
  useEffect(() => {
    if (!eventData?.id) return; // Etkinlik ID'si yoksa çalışma

    // A) FOTOĞRAFLARI DİNLE
    const mediaQuery = query(
      collection(db, "media"), 
      where("eventId", "==", eventData.id), 
      orderBy("createdAt", "desc")
    );
    
    const unsubscribeMedia = onSnapshot(mediaQuery, (snapshot) => {
      const livePhotos = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setPhotos(livePhotos);
    });

    // B) MESAJLARI DİNLE
    // Not: Koleksiyon adın 'messages' ise bunu kullan. Eğer 'guestbook' ise değiştir.
    const messageQuery = query(
        collection(db, "messages"),
        where("eventId", "==", eventData.id),
        orderBy("createdAt", "desc")
    );

    const unsubscribeMessages = onSnapshot(messageQuery, (snapshot) => {
        const liveMessages = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setMessages(liveMessages);
    });

    // TEMİZLİK (Çok Önemli Senior Kuralı!)
    // Sayfadan çıkılınca iki dinleyiciyi de kapatırız.
    return () => {
      unsubscribeMedia();
      unsubscribeMessages();
    };

  }, [eventData?.id]); // Sadece 'eventId' değişirse çalışır

  // --- ACTIONS (Mantık Burada) ---

  const createEvent = async (eventName: string, eventType: string) => {
    if (!user) return;
    try {
      const expiresAt = new Date(); 
      expiresAt.setDate(expiresAt.getDate() + 30);
      
      const newEvent = { 
        eventName, 
        eventType, 
        ownerId: user.uid, 
        tier: "free", 
        theme: "modern-indigo", 
        unlockedPremiumThemeId: null,
        createdAt: serverTimestamp(), 
        expiresAt, 
        status: 'active', 
        slug: eventName.toLowerCase().replace(/ /g, "-").replace(/[^\w-]+/g, "") 
      };
      
      const docRef = await addDoc(collection(db, "events"), newEvent);
      setEventData({ id: docRef.id, ...newEvent });
    } catch (error) {
      console.error(error);
      throw error;
    }
  };

  const endEvent = async () => {
    if (!eventData?.id) return;
    try {
      await updateDoc(doc(db, "events", eventData.id), { status: 'ended' });
      setEventData((prev: any) => ({ ...prev, status: 'ended' }));
    } catch (error) {
      console.error(error);
      throw error;
    }
  };

  const updateTheme = async (themeId: string, useFreePremiumChoice: boolean = false) => {
    if (!eventData?.id) return;
    try {
      const updateData: any = { theme: themeId };
      
      // Eğer kullanıcı tek seferlik hakkını kullanıyorsa, bunu da veritabanına kaydet
      if (useFreePremiumChoice) {
          updateData.unlockedPremiumThemeId = themeId;
      }

      await updateDoc(doc(db, "events", eventData.id), updateData);
      
      setEventData((prev: any) => ({ 
          ...prev, 
          theme: themeId,
          // State'i de güncelle ki UI anında değişsin
          ...(useFreePremiumChoice ? { unlockedPremiumThemeId: themeId } : {})
      }));
    } catch (error) {
      console.error(error);
      throw error;
    }
  };
  // YENİ: Mesaj Silme Fonksiyonu 👇
  const deleteMessage = async (msgId: string) => {
      try {
          await deleteDoc(doc(db, "messages", msgId));
      } catch (error) {
          console.error("Mesaj silinemedi:", error);
      }
  }

  return { 
    user, 
    eventData, 
    photos, 
    messages, 
    loading, 
    createEvent, 
    endEvent, 
    updateTheme,
    deleteMessage
  };
}
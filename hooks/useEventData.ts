// hooks/useEventData.ts
"use client";

import { useState, useEffect } from "react";
import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { 
  collection, query, where, getDocs, addDoc, 
  serverTimestamp, onSnapshot, orderBy, doc, updateDoc, deleteDoc
} from "firebase/firestore";


export function useEventData(eventId?: string) {
  const [user, setUser] = useState<any>(null);
  const [eventData, setEventData] = useState<any>(null);
  const [photos, setPhotos] = useState<any[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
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

  // 2. ADIM: ETKİNLİK DİNLEYİCİSİ (REVİZE EDİLDİ)
  // Artık rastgele bir etkinlik aramıyor, sadece parametre olarak gelen 'eventId'yi dinliyor.
  useEffect(() => {
    if (!user || !eventId) {
        // Kullanıcı var ama ID yoksa (Lobi sayfası durumu), yüklemeyi bitir.
        if(user && !eventId) setLoading(false);
        return;
    }

    setLoading(true);

    // Belirli dokümanı dinle (Single Document Listener)
    const eventRef = doc(db, "events", eventId);
    const unsubscribeEvent = onSnapshot(eventRef, (docSnap) => {
      if (docSnap.exists()) {
        setEventData({ id: docSnap.id, ...docSnap.data() });
      } else {
        setEventData(null); // Etkinlik silinmiş veya yok
      }
      setLoading(false);
    }, (error) => {
      console.error("Etkinlik verisi hatası:", error);
      setLoading(false);
    });

    return () => unsubscribeEvent();
  }, [user, eventId]);

 // 3. ADIM: İÇERİK DİNLEYİCİLERİ (REVİZE EDİLDİ)
  useEffect(() => {
    if (!eventId) return; // Event ID yoksa içerik arama

    // A) FOTOĞRAFLARI DİNLE
    const mediaQuery = query(
      collection(db, "media"), 
      where("eventId", "==", eventId), 
      orderBy("createdAt", "desc")
    );
    const unsubscribeMedia = onSnapshot(mediaQuery, (snapshot) => {
      setPhotos(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    // B) MESAJLARI DİNLE
    const messageQuery = query(
        collection(db, "messages"),
        where("eventId", "==", eventId),
        orderBy("createdAt", "desc")
    );
    const unsubscribeMessages = onSnapshot(messageQuery, (snapshot) => {
        setMessages(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    return () => {
      unsubscribeMedia();
      unsubscribeMessages();
    };

  }, [eventId]);
  // --- ACTIONS (Mantık Burada) ---


const endEvent = async () => {
    if (!eventId) return;
    try {
      await updateDoc(doc(db, "events", eventId), { status: 'ended' });
      
      // SENİN İSTEDİĞİN GİBİ: Anında state güncellemesi (Optimistic UI)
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
    endEvent, 
    updateTheme,
    deleteMessage
  };
}
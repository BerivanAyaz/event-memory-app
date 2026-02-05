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

  // 1. Kullanıcı ve Etkinlik Verisini Çek
  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        const q = query(collection(db, "events"), where("ownerId", "==", currentUser.uid));
        
        try {
          const querySnapshot = await getDocs(q);
          if (!querySnapshot.empty) {
            const docData = querySnapshot.docs[0].data();
            const eventId = querySnapshot.docs[0].id;
            setEventData({ id: eventId, ...docData });

            // Medyaları Dinle (Real-time)
            const mediaQuery = query(
              collection(db, "media"), 
              where("eventId", "==", eventId), 
              orderBy("createdAt", "desc")
            );
            
            
            onSnapshot(mediaQuery, (snapshot) => {
              setPhotos(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
            });
            // 2. Mesajları Dinle (YENİ KISIM) 👇
            const messageQuery = query(
                collection(db, "messages"),
                where("eventId", "==", eventId),
                orderBy("createdAt", "desc")
            );
            onSnapshot(messageQuery, (snapshot) => {
                setMessages(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
            });
          }
        } catch (error) {
          console.error("Veri hatası:", error);
        }
      }
      setLoading(false);
    });

    return () => unsubscribeAuth();
  }, []);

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
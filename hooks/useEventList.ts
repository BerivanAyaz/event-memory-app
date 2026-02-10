"use client";
import { useState, useEffect } from "react";
import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { collection, query, where, onSnapshot, orderBy, addDoc, serverTimestamp } from "firebase/firestore";

export function useEventList() {
  const [user, setUser] = useState<any>(null);
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // 1. Kullanıcıyı ve Etkinlik Listesini Çek
  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (!currentUser) {
        setEvents([]);
        setLoading(false);
        return;
      }

      // Kullanıcının tüm etkinliklerini getir
      const q = query(
        collection(db, "events"), 
        where("ownerId", "==", currentUser.uid),
        orderBy("createdAt", "desc")
      );

      const unsubscribeEvents = onSnapshot(q, (snapshot) => {
        setEvents(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        setLoading(false);
      });

      return () => unsubscribeEvents();
    });

    return () => unsubscribeAuth();
  }, []);

  // 2. Yeni Etkinlik Oluşturma Fonksiyonu (Buraya taşıdık)
  const createNewEvent = async (eventName: string, eventType: string) => {
    if (!user) throw new Error("Kullanıcı yok");
    
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30);

    const newEvent = {
      eventName,
      eventType,
      ownerId: user.uid,
      tier: "free",
      theme: "modern-breeze",
      unlockedPremiumThemeId: null,
      createdAt: serverTimestamp(),
      expiresAt,
      status: 'active',
      slug: eventName.toLowerCase().replace(/ /g, "-").replace(/[^\w-]+/g, "")
    };

    const docRef = await addDoc(collection(db, "events"), newEvent);
    return docRef.id; // Yeni ID'yi döndür ki sayfayı oraya yönlendirelim
  };

  return { user, events, loading, createNewEvent };
}
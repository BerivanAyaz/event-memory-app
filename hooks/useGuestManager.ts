// hooks/useGuestManager.ts
"use client";

import { useState, useEffect } from "react";
import { db } from "@/lib/firebase";
import { 
  collection, query, where, onSnapshot, 
  doc, updateDoc, writeBatch, getDocs, limit, orderBy 
} from "firebase/firestore";

export function useGuestManager(eventId: string | null) {
  const [pendingGuests, setPendingGuests] = useState<any[]>([]);
  const [approvedGuests, setApprovedGuests] = useState<any[]>([]);
  const [guestCount, setGuestCount] = useState<number | null>(null);
  const [guestMedias, setGuestMedias] = useState<Record<string, any>>({});

  // Misafirleri Dinle
  useEffect(() => {
    if (!eventId) return; // DÜZELTİLDİ: eventData.id yerine eventId

    const qGuests = query(collection(db, "guests"), where("eventId", "==", eventId));
    
    const unsubscribe = onSnapshot(qGuests, (snapshot) => {
        let rawGuests = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        
        // Sadece yükleme yapmış olanları filtrele (Gatekeeper Mantığı)
        const allGuests = rawGuests.filter((g: any) => g.hasUploaded === true);
        
        setPendingGuests(allGuests.filter((g: any) => g.status === 'pending'));
        setApprovedGuests(allGuests.filter((g: any) => g.status === 'approved' || g.status === 'active'));
        setGuestCount(allGuests.length);

        // Bekleyenler için kapak resmi (medya) çek
        allGuests.forEach(async (guest: any) => {
             if(guest.status === 'pending' && !guestMedias[guest.deviceId]) {
                 const qMedia = query(collection(db, "media"), where("deviceId", "==", guest.deviceId), orderBy("createdAt", "desc"), limit(1));
                 const mediaSnap = await getDocs(qMedia);
                 if(!mediaSnap.empty) setGuestMedias(prev => ({...prev, [guest.deviceId]: mediaSnap.docs[0].data()}));
             }
        });
    });
    return () => unsubscribe();
  }, [eventId]); // DÜZELTİLDİ: Bağımlılıklar sadece eventId

  // --- ACTIONS ---

  const handleApproveGuest = async (guest: any) => {
      try {
          const batch = writeBatch(db);
          const guestRef = doc(db, "guests", guest.id);
          batch.update(guestRef, { status: 'approved' });

          const qMedia = query(collection(db, "media"), where("deviceId", "==", guest.deviceId));
          const mediaSnaps = await getDocs(qMedia);
          mediaSnaps.forEach((doc) => {
              batch.update(doc.ref, { isApproved: true });
          });

          await batch.commit();
      } catch (error) { 
          console.error("Onay hatası:", error);
          alert("Hata oluştu.");
      }
  };

  const handleBanGuest = async (guestId: string) => {
      // Bu fonksiyonu aşağıda 'banGuest' olarak dışarı veriyoruz.
      try { await updateDoc(doc(db, "guests", guestId), { status: 'banned' }); } catch(e) { console.error(e); }
  };

  return {
    pendingGuests,
    approvedGuests,
    guestCount,
    guestMedias,
    approveGuest: handleApproveGuest, // DÜZELTİLDİ: Fonksiyonu dışarı aktarırken isimlendirme
    banGuest: handleBanGuest
  };
}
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
  const [bannedGuests, setBannedGuests] = useState<any[]>([]);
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
        setBannedGuests(allGuests.filter((g: any) => g.status === 'banned'));
        setGuestCount(allGuests.length);

    allGuests.forEach(async (guest: any) => {
             // Eğer bu misafirin verisi zaten elimizde varsa tekrar çekme (Performans)
             if(guest.status === 'pending' && !guestMedias[guest.deviceId]) {
                 
                 // 1. Önce Medya Ara
                 const qMedia = query(collection(db, "media"), where("deviceId", "==", guest.deviceId), orderBy("createdAt", "desc"), limit(1));
                 const mediaSnap = await getDocs(qMedia);
                 
                 if(!mediaSnap.empty) {
                     // Medya bulduysak kaydet
                     setGuestMedias(prev => ({
                         ...prev, 
                         [guest.deviceId]: { ...mediaSnap.docs[0].data(), type: 'media' } // Tipini belirtiyoruz
                     }));
                 } else {
                     // 2. Medya Yoksa Mesaj Ara (YENİ KISIM)
                     const qMessage = query(collection(db, "messages"), where("deviceId", "==", guest.deviceId), orderBy("createdAt", "desc"), limit(1));
                     const messageSnap = await getDocs(qMessage);
                     
                     if (!messageSnap.empty) {
                          // Mesaj bulduysak kaydet
                          setGuestMedias(prev => ({
                              ...prev, 
                              [guest.deviceId]: { ...messageSnap.docs[0].data(), type: 'message' } // Tipini belirtiyoruz
                          }));
                     }
                 }
             }
        });
    });
    return () => unsubscribe();
  }, [eventId]); // DÜZELTİLDİ: Bağımlılıklar sadece eventId

  // --- ACTIONS ---
// 3. UNBAN FONKSİYONU EKLE (Geri almak istersen)
const unbanGuest = async (guestId: string) => {
    try { await updateDoc(doc(db, "guests", guestId), { status: 'approved' }); } catch(e) { console.error(e); }
};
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
          const qMessages = query(collection(db, "messages"), where("deviceId", "==", guest.deviceId));
          const messageSnaps = await getDocs(qMessages);
          messageSnaps.forEach((doc) => {
              batch.update(doc.ref, { isApproved: true });
          });
          await batch.commit();
      } catch (error) { 
          console.error("Onay hatası:", error);
          alert("Hata oluştu.");
      }
  };
// hooks/useGuestManager.ts

  const fetchGuestHistory = async (guestId: string, deviceId: string) => {
      try {
          // 1. Medyaları Çek
          const qMedia = query(collection(db, "media"), where("deviceId", "==", deviceId), orderBy("createdAt", "desc"));
          const mediaSnap = await getDocs(qMedia);
          // BURADAKİ DEĞİŞİKLİĞE DİKKAT: 'type' yerine 'activityType' kullandık
          const mediaList = mediaSnap.docs.map(doc => ({ 
              id: doc.id, 
              activityType: 'media', // <--- YENİ İSİM
              ...doc.data() // Orijinal 'type' (video/image) burada korunur
          }));

          // 2. Mesajları Çek
          const qMessages = query(collection(db, "messages"), where("deviceId", "==", deviceId), orderBy("createdAt", "desc"));
          const messageSnap = await getDocs(qMessages);
          const messageList = messageSnap.docs.map(doc => ({ 
              id: doc.id, 
              activityType: 'message', // <--- YENİ İSİM
              ...doc.data() 
          }));

          // 3. Birleştir ve Sırala
          const combined = [...mediaList, ...messageList].sort((a: any, b: any) => {
              const dateA = a.createdAt?.seconds || 0;
              const dateB = b.createdAt?.seconds || 0;
              return dateB - dateA;
          });

          return combined;
      } catch (error) {
          console.error("Geçmiş çekilemedi:", error);
          return [];
      }
  };
// PARAMETRE DEĞİŞTİ: Artık sadece ID değil, tüm guest objesini alıyor
  const handleBanGuest = async (guest: any) => {
      try { 
          const batch = writeBatch(db);

          // 1. Her durumda statüyü 'banned' yap (Artık giriş yapamaz, yükleyemez)
          const guestRef = doc(db, "guests", guest.id);
          batch.update(guestRef, { status: 'banned' });

          // 2. AKILLI SİLME MANTIĞI:
          // Sadece "pending" (onay bekleyen) ise verileri sil.
          // "approved" (onaylı) ise veriler kalsın, sadece adam engellensin.
          if (guest.status === 'pending') {
              // Medyaları Sil
              const qMedia = query(collection(db, "media"), where("deviceId", "==", guest.deviceId));
              const mediaSnaps = await getDocs(qMedia);
              mediaSnaps.forEach((doc) => batch.delete(doc.ref));

              // Mesajları Sil
              const qMessages = query(collection(db, "messages"), where("deviceId", "==", guest.deviceId));
              const messageSnaps = await getDocs(qMessages);
              messageSnaps.forEach((doc) => batch.delete(doc.ref));
          }

          await batch.commit();

      } catch(e) { 
          console.error("Banlama hatası:", e); 
          alert("İşlem sırasında hata oluştu.");
      }
  };
const approveAllGuests = async (guests: any[]) => {
      if (!guests || guests.length === 0) return;
      
      try {
          const batch = writeBatch(db);
          
          // Not: Firebase batch limiti 500'dür. Çok fazla veri varsa chunks'a bölmek gerekir.
          // Şimdilik standart kullanım için tek batch yeterli.
          
          for (const guest of guests) {
              // 1. Misafiri Onayla & Bayrağı İndir
              const guestRef = doc(db, "guests", guest.id);
              batch.update(guestRef, { status: 'approved', hasPendingContent: false });

              // 2. Medyaları (Foto/Video) Onayla
              const qMedia = query(collection(db, "media"), where("deviceId", "==", guest.deviceId), where("isApproved", "==", false));
              const mediaSnaps = await getDocs(qMedia);
              mediaSnaps.forEach((doc) => {
                  batch.update(doc.ref, { isApproved: true });
              });

              // 3. Mesajları (Defter) Onayla
              const qMessages = query(collection(db, "messages"), where("deviceId", "==", guest.deviceId), where("isApproved", "==", false));
              const messageSnaps = await getDocs(qMessages);
              messageSnaps.forEach((doc) => {
                  batch.update(doc.ref, { isApproved: true });
              });
          }

          await batch.commit();
      } catch (error) {
          console.error("Toplu onay hatası:", error);
          alert("Toplu işlem sırasında hata oluştu.");
      }
  };

  // hooks/useGuestManager.ts içinde...

  const rejectAllGuests = async (guests: any[]) => {
      if (!guests || guests.length === 0) return;

      try {
          const batch = writeBatch(db);
          
          // forEach yerine for...of kullanıyoruz ki içerde await çalışabilsin
          for (const guest of guests) {
              
              // 1. Misafiri Banla
              const guestRef = doc(db, "guests", guest.id);
              batch.update(guestRef, { status: 'banned' });

              // 2. MİSAFİRİN YÜKLEDİĞİ MEDYALARI BUL VE SİL (EKLENDİ)
              const qMedia = query(collection(db, "media"), where("deviceId", "==", guest.deviceId));
              const mediaSnaps = await getDocs(qMedia);
              mediaSnaps.forEach((doc) => {
                  batch.delete(doc.ref); 
              });

              const qMessages = query(collection(db, "messages"), where("deviceId", "==", guest.deviceId));
              const messageSnaps = await getDocs(qMessages);
              messageSnaps.forEach((doc) => {
                  batch.delete(doc.ref); 
              });
          }

          await batch.commit();
      } catch (error) {
          console.error("Toplu red hatası:", error);
          alert("İşlem başarısız.");
      }
  };

  return {
    pendingGuests,
    approvedGuests,
    bannedGuests,
    guestCount,
    guestMedias,
    unbanGuest, 
    fetchGuestHistory,
    approveGuest: handleApproveGuest, // DÜZELTİLDİ: Fonksiyonu dışarı aktarırken isimlendirme
    banGuest: handleBanGuest,
    approveAllGuests,
    rejectAllGuests
  };
}
"use client";
import { useState } from "react";
import { auth, db } from "../../../lib/firebase"; 
import { 
  createUserWithEmailAndPassword, 
  updateProfile, 
  sendEmailVerification, 
  GoogleAuthProvider, 
  signInWithPopup,
  User
} from "firebase/auth";
import { doc, setDoc, serverTimestamp, getDoc } from "firebase/firestore";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react"; // Loading ikonu için

export default function Register() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false); // E-posta doğrulama ekranı
  const [loading, setLoading] = useState(false); // E-posta loading
  const [googleLoading, setGoogleLoading] = useState(false); // Google loading

  const router = useRouter();

  // --- 🛡️ SİGORTA FONKSİYONU (IDEMPOTENT WRITE) ---
  // Bu fonksiyon, kullanıcı Auth tarafında oluşmuşsa Firestore'a yazar.
  // Eğer internet kopup veri yazılmadıysa, sonraki girişte tekrar deneyip yazar.
  const createFirestoreUser = async (user: User, customName?: string) => {
    const userRef = doc(db, "users", user.uid);
    const userSnap = await getDoc(userRef);

    // Eğer veritabanında bu kullanıcı yoksa oluştur (Varsa dokunma)
    if (!userSnap.exists()) {
      await setDoc(userRef, {
        uid: user.uid,
        name: customName || user.displayName || "Misafir",
        email: user.email,
        photoURL: user.photoURL || null, // Google profil fotosu
        plan: "free",
        createdAt: serverTimestamp(),
        lastLoginAt: serverTimestamp(),
        provider: user.providerData[0]?.providerId || "unknown"
      });
    } else {
        // Varsa sadece son giriş tarihini güncelle (İsteğe bağlı)
        await setDoc(userRef, { lastLoginAt: serverTimestamp() }, { merge: true });
    }
  };

  // --- GOOGLE İLE KAYIT/GİRİŞ ---
  const handleGoogleRegister = async () => {
    setError("");
    setGoogleLoading(true);

    try {
        const provider = new GoogleAuthProvider();
        // Popup açılır
        const result = await signInWithPopup(auth, provider);
        const user = result.user;

        // Sigorta fonksiyonunu çağır (Veritabanına yaz)
        await createFirestoreUser(user);

        // Google onaylı olduğu için direkt dashboard'a atıyoruz
        router.push("/dashboard"); 

    } catch (err: any) {
        console.error("Google Hatası:", err);
        if (err.code === 'auth/popup-closed-by-user') {
            // Kullanıcı pencereyi kapattıysa hata vermeye gerek yok
            return; 
        }
        setError("Google ile giriş yapılamadı.");
    } finally {
        setGoogleLoading(false);
    }
  };

  // --- KLASİK E-POSTA KAYIT ---
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      // 1. Kullanıcıyı oluştur
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // 2. İsmini kaydet (Auth Profili)
      await updateProfile(user, { displayName: name });

      // 3. Veritabanına Host olarak ekle (Sigorta fonksiyonu)
      await createFirestoreUser(user, name);

      // 4. Doğrulama maili gönder
      await sendEmailVerification(user);

      setSuccess(true); // Başarılı ekranını aç

    } catch (err: any) {
      console.error(err);
      if (err.code === "auth/email-already-in-use") setError("Bu e-posta zaten kullanımda.");
      else if (err.code === "auth/weak-password") setError("Şifre en az 6 karakter olmalı.");
      else setError("Kayıt sırasında bir hata oluştu.");
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
        <div className="max-w-md w-full bg-white p-8 rounded-2xl shadow-lg text-center animate-in zoom-in-95 duration-300">
          <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>
          </div>
          <h2 className="text-2xl text-gray-900 font-bold mb-2">Doğrulama Maili Gönderildi!</h2>
          <p className="text-gray-600 mb-6">
            Lütfen <strong>{email}</strong> adresine gelen kutunu kontrol et ve gönderdiğimiz linke tıkla. Hesabını doğruladıktan sonra giriş yapabilirsin.
          </p>
          <Link href="/login" className="block w-full bg-[#2167E5] text-white py-3 rounded-xl font-bold hover:bg-[#12397F] transition-colors shadow-lg shadow-blue-200">
            Giriş Sayfasına Dön
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md bg-white p-8 rounded-2xl shadow-xl border border-gray-100">
        <h1 className="text-2xl font-bold text-gray-900 text-center mb-2">Host Hesabı Oluştur</h1>
        <p className="text-center text-gray-500 mb-8 text-sm">Etkinliğini oluşturmak için hemen başla.</p>
        
        {/* --- GOOGLE LOGIN BUTTON (MODERN UX) --- */}
        <button 
            onClick={handleGoogleRegister}
            disabled={googleLoading || loading}
            className="w-full bg-white border border-slate-300 text-slate-700 py-3 rounded-xl font-bold hover:bg-blue-50 hover:border-blue-200 transition-all flex items-center justify-center gap-3 shadow-sm hover:shadow active:scale-95 disabled:opacity-70 disabled:cursor-not-allowed mb-6 relative overflow-hidden"        >
            {googleLoading ? (
                <Loader2 className="animate-spin text-gray-500" size={20} />
            ) : (
                <>
                    <img src="https://www.svgrepo.com/show/475656/google-color.svg" alt="Google" className="w-5 h-5" />
                    Google ile Devam Et
                </>
            )}
        </button>

        {/* --- DIVIDER --- */}
        <div className="relative mb-6">
            <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-200"></div>
            </div>
            <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-white text-gray-500 font-medium">veya e-posta ile</span>
            </div>
        </div>
        
        {error && <div className="bg-red-50 border border-red-100 text-red-600 p-3 rounded-xl text-sm mb-4 font-medium flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-red-500"></div>{error}</div>}
        
        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Ad Soyad</label>
            <input type="text" required className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:border-[#2167E5] focus:ring-2 focus:ring-blue-100 outline-none transition-all font-medium" placeholder="Adınız Soyadınız" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">E-Posta</label>
            <input type="email" required className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-gray-900 text-slate-900 focus:bg-white focus:border-[#2167E5] focus:ring-2 focus:ring-blue-100 outline-none transition-all font-medium" placeholder="ornek@email.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Şifre</label>
            <input type="password" required minLength={6} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:border-[#2167E5] focus:ring-2 focus:ring-blue-100 outline-none transition-all font-medium" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>

          <button type="submit" disabled={loading || googleLoading} className="w-full bg-[#2167E5] text-white py-3.5 rounded-xl font-bold hover:bg-[#12397F] transition-all shadow-lg shadow-blue-200 disabled:opacity-70 flex items-center justify-center gap-2 active:scale-95">
            {loading && <Loader2 className="animate-spin" size={18} />}
            {loading ? "Hesap Oluşturuluyor..." : "Kayıt Ol"}
          </button>
        </form>
        
        <p className="text-center mt-8 text-sm text-slate-500">
          Zaten hesabın var mı? <Link href="/login" className="text-[#2167E5] font-bold hover:underline">Giriş Yap</Link>
        </p>
      </div>
    </div>
  );
}
"use client";
import { useState } from "react";
import { auth, db } from "../../../lib/firebase"; // Yolun doğru olduğundan emin ol
import { 
  signInWithEmailAndPassword, 
  signOut, 
  GoogleAuthProvider, 
  signInWithPopup, 
  User 
} from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore"; // setDoc ve serverTimestamp eklendi
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2 } from "lucide-react"; // Loading ikonu

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [needsVerification, setNeedsVerification] = useState(false); 
  const [loading, setLoading] = useState(false); // E-posta loading
  const [googleLoading, setGoogleLoading] = useState(false); // Google loading
  const router = useRouter();

  // --- 🛡️ SİGORTA FONKSİYONU (LOGIN İÇİN) ---
  // Kullanıcı giriş yaptığında Firestore kaydını kontrol eder/oluşturur.
  const ensureFirestoreUser = async (user: User) => {
    const userRef = doc(db, "users", user.uid);
    const userSnap = await getDoc(userRef);

    if (!userSnap.exists()) {
      // Eğer kullanıcı Auth'ta var ama DB'de yoksa (İnternet kopması vb.) -> OLUŞTUR
      await setDoc(userRef, {
        uid: user.uid,
        name: user.displayName || "Misafir",
        email: user.email,
        photoURL: user.photoURL || null,
        plan: "free",
        createdAt: serverTimestamp(), // Eski tarih bilinemediği için şu anı basıyoruz
        lastLoginAt: serverTimestamp(),
        provider: "google" // veya user.providerData[0]...
      });
    } else {
      // Varsa sadece son giriş zamanını güncelle
      await setDoc(userRef, { lastLoginAt: serverTimestamp() }, { merge: true });
    }
  };

  // --- GOOGLE İLE GİRİŞ ---
  const handleGoogleLogin = async () => {
    setError("");
    setGoogleLoading(true);

    try {
        const provider = new GoogleAuthProvider();
        const result = await signInWithPopup(auth, provider);
        const user = result.user;

        // Sigorta fonksiyonunu çalıştır (DB kaydını onar/güncelle)
        await ensureFirestoreUser(user);

        router.push("/dashboard"); 

    } catch (err: any) {
        console.error("Google Login Error:", err);
        if (err.code === 'auth/popup-closed-by-user') return;
        setError("Google ile giriş yapılamadı.");
    } finally {
        setGoogleLoading(false);
    }
  };

  // --- E-POSTA İLE GİRİŞ ---
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setNeedsVerification(false);
    setLoading(true);

    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // Mail Doğrulama Kontrolü
      if (!user.emailVerified) {
        await signOut(auth); 
        setNeedsVerification(true); 
        return;
      }

      // Sigorta fonksiyonunu burada da çağır (Belki register'da DB yazılamadı)
      await ensureFirestoreUser(user);

      router.push("/dashboard");

    } catch (err: any) {
      if (err.code === "auth/invalid-credential") setError("E-posta veya şifre yanlış.");
      else if (err.code === "auth/user-not-found") setError("Böyle bir kullanıcı yok.");
      else if (err.code === "auth/wrong-password") setError("Şifre yanlış.");
      else setError("Giriş yapılamadı.");
    } finally {
        setLoading(false);
    }
  };

  const handleResendEmail = async () => {
    alert("Lütfen e-postandaki Spam/Gereksiz klasörünü kontrol et.");
  };

  return (
     <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 selection:bg-blue-100 selection:text-[#12397F]">
      <div className="w-full max-w-md bg-white p-8 rounded-2xl shadow-xl border border-gray-100">
        <h1 className="text-2xl font-bold text-gray-900 text-center mb-2">Yönetici Girişi</h1>
        <p className="text-center text-gray-500 mb-8 text-sm">Dashboard'a erişmek için giriş yap.</p>
        
        {/* --- GOOGLE LOGIN BUTTON (AYNI TASARIM) --- */}
        <button 
            onClick={handleGoogleLogin}
            disabled={googleLoading || loading}
            className="w-full bg-white border border-slate-300 text-slate-700 py-3 rounded-xl font-bold hover:bg-blue-50 hover:border-blue-200 transition-all flex items-center justify-center gap-3 shadow-sm hover:shadow active:scale-95 disabled:opacity-70 disabled:cursor-not-allowed mb-6 relative overflow-hidden"        >
            {googleLoading ? (
                <Loader2 className="animate-spin text-gray-500" size={20} />
            ) : (
                <>
                    <img src="https://www.svgrepo.com/show/475656/google-color.svg" alt="Google" className="w-5 h-5" />
                    Google ile Giriş Yap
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

        {/* Hata Mesajları */}
        {error && <div className="bg-red-50 border border-red-100 text-red-600 p-3 rounded-xl text-sm mb-4 font-medium flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-red-500"></div>{error}</div>}
        
        {/* Doğrulama Uyarısı */}
        {needsVerification && (
          <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-xl mb-6 text-center">
            <h3 className="text-yellow-800 font-bold text-sm">Hesap Doğrulanmadı</h3>
            <p className="text-yellow-700 text-xs mt-1">
              Lütfen e-posta adresine gönderilen linke tıkla.
            </p>
            <button onClick={handleResendEmail} className="mt-2 text-xs text-yellow-900 underline font-bold hover:text-yellow-950">
              Mail Gelmedi mi?
            </button>
          </div>
        )}
        
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">E-Posta</label>
            <input type="email" required className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:border-[#2167E5] focus:ring-2 focus:ring-blue-100 outline-none transition-all font-medium" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Şifre</label>
            <input type="password" required className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:border-[#2167E5] focus:ring-2 focus:ring-blue-100 outline-none transition-all font-medium" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>

          <button type="submit" disabled={loading || googleLoading} className="w-full bg-[#2167E5] text-white py-3.5 rounded-xl font-bold hover:bg-[#12397F] transition-all shadow-lg shadow-blue-200 disabled:opacity-70 flex items-center justify-center gap-2 active:scale-95">
            {loading && <Loader2 className="animate-spin" size={18} />}
            {loading ? "Giriş Yapılıyor..." : "Giriş Yap"}
          </button>
        </form>
        <p className="text-center mt-8 text-sm text-slate-500">
          Hesabın yok mu? <Link href="/register" className="text-[#2167E5] font-bold hover:underline">Kayıt Ol</Link>
        </p>
      </div>
    </div>
  );
}
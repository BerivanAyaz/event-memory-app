"use client";
import { useState } from "react";
import { auth } from "../../../lib/firebase";
import { signInWithEmailAndPassword, sendEmailVerification, signOut } from "firebase/auth";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [needsVerification, setNeedsVerification] = useState(false); // Doğrulama gerekiyor mu?
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setNeedsVerification(false);

    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // KONTROL: Mail doğrulanmış mı?
      if (!user.emailVerified) {
        await signOut(auth); // Güvenlik için oturumu kapat
        setNeedsVerification(true); // Uyarıyı göster
        return;
      }

      // Her şey tamamsa Dashboard'a git
      router.push("/dashboard");

    } catch (err: any) {
      if (err.code === "auth/invalid-credential") setError("E-posta veya şifre yanlış.");
      else setError("Giriş yapılamadı.");
    }
  };

  const handleResendEmail = async () => {
    // Burada tekrar giriş yapıp mail atma mantığı biraz karmaşık olabilir çünkü oturumu kapattık.
    // Kullanıcıya "Mail gelmediyse tekrar kayıt olmayı dene veya spam klasörüne bak" diyebiliriz.
    alert("Lütfen e-postandaki Spam/Gereksiz klasörünü kontrol et.");
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md bg-white p-8 rounded-2xl shadow-lg">
        <h1 className="text-2xl font-bold text-gray-900 text-center mb-6">Yönetici Girişi</h1>
        
        {/* Hata Mesajları */}
        {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm mb-4">{error}</div>}
        
        {/* Doğrulama Uyarısı */}
        {needsVerification && (
          <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg mb-4 text-center">
            <h3 className="text-yellow-800 font-bold text-sm">Hesap Doğrulanmadı</h3>
            <p className="text-yellow-700 text-xs mt-1">
              Lütfen e-posta adresine gönderilen linke tıkla.
            </p>
            <button onClick={handleResendEmail} className="mt-2 text-xs text-yellow-900 underline font-bold">
              Mail Gelmedi mi?
            </button>
          </div>
        )}
        
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">E-Posta</label>
            <input type="email" required className="mt-1 w-full p-3 border rounded-xl text-gray-700" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Şifre</label>
            <input type="password" required className="mt-1 w-full p-3 border rounded-xl text-gray-700" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>

          <button type="submit" className="w-full bg-black text-white py-3 rounded-xl font-bold hover:bg-gray-800 transition">
            Giriş Yap
          </button>
        </form>
        <p className="text-center mt-6 text-sm text-gray-600">
          Hesabın yok mu? <Link href="/register" className="text-indigo-600 font-bold">Kayıt Ol</Link>
        </p>
      </div>
    </div>
  );
}
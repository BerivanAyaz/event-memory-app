"use client";
import { useState } from "react";
import { auth, db } from "../../../lib/firebase"; 
import { createUserWithEmailAndPassword, updateProfile, sendEmailVerification } from "firebase/auth";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import Link from "next/link";

export default function Register() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false); // Başarılı kayıt durumu
  const [loading, setLoading] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      // 1. Kullanıcıyı oluştur
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // 2. İsmini kaydet
      await updateProfile(user, { displayName: name });

      // 3. Doğrulama maili gönder
      await sendEmailVerification(user);

      // 4. Veritabanına Host olarak ekle
      await setDoc(doc(db, "users", user.uid), {
        uid: user.uid,
        name: name,
        email: email,
        plan: "free",
        createdAt: serverTimestamp(),
      });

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
        <div className="max-w-md w-full bg-white p-8 rounded-2xl shadow-lg text-center">
          <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>
          </div>
          <h2 className="text-2xl text-gray-900 font-bold mb-2">Doğrulama Maili Gönderildi!</h2>
          <p className="text-gray-600 mb-6">
            Lütfen <strong>{email}</strong> adresine gelen kutunu kontrol et ve gönderdiğimiz linke tıkla. Hesabını doğruladıktan sonra giriş yapabilirsin.
          </p>
          <Link href="/login" className="block w-full bg-indigo-600 text-white py-3 rounded-xl font-bold hover:bg-indigo-700">
            Giriş Sayfasına Dön
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md bg-white p-8 rounded-2xl shadow-lg">
        <h1 className="text-2xl font-bold text-gray-900 text-center mb-2">Yönetici Kaydı</h1>
        <p className="text-center text-gray-500 mb-6 text-sm">Etkinliğini oluşturmak için hesap aç.</p>
        
        {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm mb-4">{error}</div>}
        
        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Ad Soyad</label>
            <input type="text" required className="mt-1 w-full p-3 border rounded-xl text-gray-700" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">E-Posta</label>
            <input type="email" required className="mt-1 w-full p-3 border rounded-xl text-gray-700" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Şifre</label>
            <input type="password" required minLength={6} className="mt-1 w-full p-3 border rounded-xl text-gray-700" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>

          <button type="submit" disabled={loading} className="w-full bg-black text-white py-3 rounded-xl font-bold hover:bg-gray-800 transition disabled:opacity-50">
            {loading ? "İşleniyor..." : "Kayıt Ol"}
          </button>
        </form>
        
        <p className="text-center mt-6 text-sm text-gray-600">
          Zaten hesabın var mı? <Link href="/login" className="text-indigo-600 font-bold">Giriş Yap</Link>
        </p>
      </div>
    </div>
  );
}
"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { createUserWithEmailAndPassword, signOut } from "firebase/auth";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";

const MESSAGES: Record<string, string> = {
  "auth/email-already-in-use": "Email ini sudah terdaftar.",
  "auth/invalid-email": "Format email tidak valid.",
  "auth/weak-password": "Password minimal 8 karakter.",
  "auth/network-request-failed": "Koneksi bermasalah. Periksa internet Anda.",
};

export default function RegisterPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError("Password minimal 8 karakter.");
      return;
    }
    setBusy(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      // Profil awal selalu 'pending' dan role 'user'. Firestore Rules menolak nilai lain.
      await setDoc(doc(db, "users", cred.user.uid), {
        email: cred.user.email,
        status: "pending",
        role: "user",
        createdAt: serverTimestamp(),
      });
      await signOut(auth);
      setDone(true);
    } catch (err) {
      const code = (err as { code?: string }).code ?? "";
      setError(MESSAGES[code] ?? "Pendaftaran gagal. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="rise w-full max-w-sm rounded-2xl border border-white/10 bg-white/[0.04] p-8 backdrop-blur">
        <h1 className="mb-1 text-lg font-semibold">Daftar akun</h1>
        <p className="mb-6 text-xs text-zinc-500">Akun baru perlu disetujui administrator sebelum bisa dipakai.</p>

        {done ? (
          <div className="space-y-4">
            <p className="text-sm text-zinc-300">Pendaftaran terkirim. Tunggu persetujuan administrator, lalu login.</p>
            <Link href="/login/" className="block rounded-lg bg-gradient-to-r from-crimson to-red-800 py-2.5 text-center font-semibold">Ke halaman login</Link>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label htmlFor="email" className="mb-1 block text-xs text-zinc-400">Email</label>
              <input id="email" type="email" autoComplete="email" required value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 outline-none focus:border-crimson/60" />
            </div>
            <div>
              <label htmlFor="password" className="mb-1 block text-xs text-zinc-400">Password (minimal 8 karakter)</label>
              <input id="password" type="password" autoComplete="new-password" required value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 outline-none focus:border-crimson/60" />
            </div>
            {error && <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}
            <button type="submit" disabled={busy}
              className="w-full rounded-lg bg-gradient-to-r from-crimson to-red-800 py-2.5 font-semibold disabled:opacity-60">
              {busy ? "Mendaftarkan..." : "Daftar"}
            </button>
          </form>
        )}

        {!done && <Link href="/login/" className="mt-5 block text-center text-xs text-zinc-400 hover:text-white">Kembali ke login</Link>}
      </div>
    </main>
  );
}

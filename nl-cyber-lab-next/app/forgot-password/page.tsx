"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { sendPasswordResetEmail } from "firebase/auth";
import { auth } from "@/lib/firebase";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch {
      // Sengaja diabaikan: pesan yang sama ditampilkan agar tidak bisa dipakai
      // untuk menebak email mana yang terdaftar.
    } finally {
      setSent(true);
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-white/[0.04] p-8 backdrop-blur">
        <h1 className="mb-2 text-lg font-semibold">Reset password</h1>
        {sent ? (
          <p className="text-sm text-zinc-300">
            Jika email terdaftar, tautan reset akan dikirim. Periksa folder spam jika tidak ada di kotak masuk.
          </p>
        ) : (
          <form onSubmit={onSubmit} className="space-y-4">
            <p className="text-sm text-zinc-400">Masukkan email akun Anda.</p>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 outline-none focus:border-crimson/60"
              placeholder="email@contoh.com"
            />
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-lg bg-gradient-to-r from-crimson to-red-800 py-2.5 font-semibold disabled:opacity-60"
            >
              {busy ? "Mengirim..." : "Kirim tautan reset"}
            </button>
          </form>
        )}
        <Link href="/login" className="mt-5 block text-center text-xs text-zinc-400 hover:text-white">
          Kembali ke login
        </Link>
      </div>
    </main>
  );
}

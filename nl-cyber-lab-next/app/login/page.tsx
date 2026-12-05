"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useAuth } from "@/lib/auth-context";

const MESSAGES: Record<string, string> = {
  "auth/invalid-credential": "Email atau password salah.",
  "auth/invalid-email": "Format email tidak valid.",
  "auth/user-disabled": "Akun ini dinonaktifkan. Hubungi administrator.",
  "auth/too-many-requests": "Terlalu banyak percobaan. Coba lagi beberapa menit lagi.",
  "auth/network-request-failed": "Koneksi bermasalah. Periksa internet Anda.",
  "auth/multi-factor-auth-required": "Akun ini memakai MFA. Tantangan MFA belum tersedia di halaman ini.",
};

export default function LoginPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && user) router.replace("/dashboard");
  }, [loading, user, router]);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      router.replace("/dashboard");
    } catch (err) {
      const code = (err as { code?: string }).code ?? "";
      setError(MESSAGES[code] ?? "Login gagal. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-white/[0.04] p-8 shadow-2xl backdrop-blur">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-crimson to-red-900 font-bold shadow-[0_0_24px_rgba(220,20,60,0.35)]">
            NL
          </div>
          <h1 className="text-lg font-semibold">
            <span className="text-crimson">NL</span> CYBER LAB
          </h1>
          <p className="mt-1 text-xs tracking-widest text-zinc-500">AKSES PRIVAT</p>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="mb-1 block text-xs text-zinc-400">Email</label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 outline-none focus:border-crimson/60 focus:ring-2 focus:ring-crimson/20"
            />
          </div>
          <div>
            <label htmlFor="password" className="mb-1 block text-xs text-zinc-400">Password</label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 outline-none focus:border-crimson/60 focus:ring-2 focus:ring-crimson/20"
            />
          </div>

          {error && (
            <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-lg bg-gradient-to-r from-crimson to-red-800 py-2.5 font-semibold shadow-[0_6px_18px_rgba(220,20,60,0.35)] transition hover:brightness-110 disabled:opacity-60"
          >
            {busy ? "Memproses..." : "Masuk"}
          </button>
        </form>

        <div className="mt-5 flex justify-between text-xs text-zinc-400">
          <Link href="/forgot-password" className="hover:text-white">Lupa password?</Link>
          <span>Tidak ada registrasi publik</span>
        </div>
      </div>
    </main>
  );
}

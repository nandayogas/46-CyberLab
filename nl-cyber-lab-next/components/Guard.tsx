"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { Spinner } from "./Spinner";

export function RequireActive({ children, requireAdmin = false }: { children: ReactNode; requireAdmin?: boolean }) {
  const { user, loading, isActive, isAdmin, profile, logout } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.replace("/login/");
  }, [loading, user, router]);

  if (loading || !user) return <Spinner />;

  if (!isActive) {
    const message =
      !profile
        ? "Profil akun belum lengkap. Hubungi administrator."
        : profile.status === "pending"
          ? "Akun Anda menunggu persetujuan administrator."
          : "Akun ini dinonaktifkan. Hubungi administrator.";
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-white/[0.04] p-8 text-center backdrop-blur">
          <div className="mx-auto mb-4 h-12 w-12 rounded-xl bg-gradient-to-br from-crimson to-red-900" />
          <h1 className="text-lg font-semibold">Akses belum aktif</h1>
          <p className="mt-2 text-sm text-zinc-400">{message}</p>
          <button
            onClick={async () => {
              await logout();
              router.replace("/login/");
            }}
            className="mt-6 w-full rounded-lg border border-white/10 py-2 text-sm hover:bg-white/5"
          >
            Keluar
          </button>
        </div>
      </div>
    );
  }

  if (requireAdmin && !isAdmin) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center p-6 text-center">
        <div>
          <p className="text-lg font-semibold">Khusus administrator</p>
          <p className="mt-2 text-sm text-zinc-400">Akun Anda tidak memiliki hak akses ke halaman ini.</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

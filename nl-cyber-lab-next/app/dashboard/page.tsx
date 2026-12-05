"use client";

import { useRouter } from "next/navigation";
import ProtectedRoute from "@/components/ProtectedRoute";
import { useAuth } from "@/lib/auth-context";

export default function DashboardPage() {
  return (
    <ProtectedRoute>
      <DashboardContent />
    </ProtectedRoute>
  );
}

function DashboardContent() {
  const { user, isAdmin, logout } = useAuth();
  const router = useRouter();

  async function onLogout() {
    await logout();
    router.replace("/login");
  }

  return (
    <main className="mx-auto max-w-3xl p-6">
      <header className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">
            <span className="text-crimson">NL</span> CYBER LAB
          </h1>
          <p className="text-xs text-zinc-500">Dashboard</p>
        </div>
        <button
          onClick={onLogout}
          className="rounded-lg border border-white/10 px-3 py-2 text-sm hover:bg-white/5"
        >
          Keluar
        </button>
      </header>

      <section className="space-y-5 rounded-2xl border border-white/10 bg-white/[0.04] p-6">
        <div>
          <p className="text-sm text-zinc-400">Masuk sebagai</p>
          <p className="mt-1 font-medium">{user?.email}</p>
          <p className="mt-3 text-sm">
            Role:{" "}
            <span className={isAdmin ? "text-crimson" : "text-zinc-300"}>
              {isAdmin ? "Administrator" : "User"}
            </span>
          </p>
        </div>

        <div className="border-t border-white/10 pt-5 text-sm text-zinc-500">
          MFA: ditunda. Akan diaktifkan sebelum aplikasi dipakai untuk data nyata.
        </div>
      </section>
    </main>
  );
}

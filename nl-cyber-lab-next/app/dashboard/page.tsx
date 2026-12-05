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
          <p className="text-xs text-zinc-500">Dashboard (Tahap 4 akan menambahkan statistik)</p>
        </div>
        <button
          onClick={onLogout}
          className="rounded-lg border border-white/10 px-3 py-2 text-sm hover:bg-white/5"
        >
          Keluar
        </button>
      </header>

      <section className="rounded-2xl border border-white/10 bg-white/[0.04] p-6">
        <p className="text-sm text-zinc-400">Masuk sebagai</p>
        <p className="mt-1 font-medium">{user?.email}</p>
        <p className="mt-3 text-sm">
          Role:{" "}
          <span className={isAdmin ? "text-crimson" : "text-zinc-300"}>
            {isAdmin ? "Administrator" : "User"}
          </span>
        </p>
        <p className="mt-2 text-xs text-zinc-500">
          Status MFA: belum dikonfigurasi (lihat catatan di README).
        </p>
      </section>
    </main>
  );
}

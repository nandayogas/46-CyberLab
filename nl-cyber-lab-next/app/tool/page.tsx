"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { RequireActive } from "@/components/Guard";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/lib/auth-context";
import { logActivity } from "@/lib/data";
import { useTools } from "@/lib/tools/useTools";
import { CATEGORIES } from "@/lib/tools/registry";
import { IMPL } from "@/components/tools/impl";
import { EXTRA } from "@/components/tools/extra";
import { CustomRunner } from "@/components/tools/CustomRunner";
import { ToolIcon } from "@/lib/tools/icons";
import { LANGUAGES } from "@/lib/tools/custom-types";

export default function ToolPage() {
  return (
    <RequireActive>
      <AppShell title="Tool">
        <ToolContent />
      </AppShell>
    </RequireActive>
  );
}

function ToolContent() {
  const { user, isAdmin } = useAuth();
  const { tools, loaded } = useTools();
  const [id, setId] = useState<string | null>(null);
  const [logged, setLogged] = useState(false);

  // Membaca ?id= di sisi klien agar kompatibel dengan static export.
  useEffect(() => {
    setId(new URLSearchParams(window.location.search).get("id"));
  }, []);

  const tool = tools.find((t) => t.id === id);

  useEffect(() => {
    if (!tool || !user || logged || !tool.enabled || !tool.available) return;
    setLogged(true);
    logActivity(user.uid, user.email, "tool.open", tool.id).catch(() => undefined);
  }, [tool, user, logged]);

  if (!loaded) return <p className="text-sm text-zinc-500">Memuat…</p>;
  if (!tool) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-zinc-300">Tool tidak ditemukan.</p>
        <Link href="/tools/" className="text-sm text-crimson hover:underline">Kembali ke daftar tools</Link>
      </div>
    );
  }

  const Impl = IMPL[tool.id] ?? EXTRA[tool.id];
  const blocked = !tool.enabled && !isAdmin;

  return (
    <div className="space-y-6">
      <div className="rise">
        <Link href="/tools/" className="text-xs text-zinc-500 hover:text-white">← Semua tools</Link>
        <div className="mt-2 flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-crimson to-red-900 text-white shadow-[0_0_24px_rgba(220,20,60,0.35)]">
            <ToolIcon icon={tool.icon} size={20} />
          </div>
          <div className="min-w-0">
            <h2 className="truncate text-2xl font-bold">{tool.name}</h2>
            <p className="mt-0.5 text-xs uppercase tracking-widest text-zinc-500">
              {CATEGORIES[tool.category]}{tool.custom ? ` · ${LANGUAGES[tool.custom.language].label}` : ""}
            </p>
          </div>
        </div>
      </div>

      <section className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 text-sm">
        <p className="text-zinc-300">{tool.description}</p>
        <p className="mt-2 text-xs text-zinc-500">{tool.docs}</p>
      </section>

      {blocked ? (
        <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
          Tool ini sedang dinonaktifkan oleh administrator.
        </p>
      ) : tool.custom ? (
        <section className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 sm:p-5">
          <CustomRunner tool={tool} />
        </section>
      ) : !tool.available || !Impl ? (
        <p className="rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-sm text-zinc-400">
          {tool.unavailableReason ?? "Tool ini belum tersedia."}
        </p>
      ) : (
        <section className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
          <Impl />
        </section>
      )}
    </div>
  );
}

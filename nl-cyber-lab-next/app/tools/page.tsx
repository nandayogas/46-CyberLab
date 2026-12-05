"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { RequireActive } from "@/components/Guard";
import { AppShell } from "@/components/AppShell";
import { Empty } from "@/components/ui";
import { useAuth } from "@/lib/auth-context";
import { useTools } from "@/lib/tools/useTools";
import { CATEGORIES, type Category } from "@/lib/tools/registry";
import { ToolIcon } from "@/lib/tools/icons";

export default function ToolsPage() {
  return (
    <RequireActive>
      <AppShell title="Tools">
        <ToolsContent />
      </AppShell>
    </RequireActive>
  );
}

function ToolsContent() {
  const { isAdmin } = useAuth();
  const { tools, loaded, error } = useTools();
  const [q, setQ] = useState("");

  // Membaca ?q= dari pencarian topbar, di sisi klien (kompatibel dengan static export).
  useEffect(() => {
    setQ(new URLSearchParams(window.location.search).get("q") ?? "");
  }, []);

  const visible = useMemo(() => {
    const term = q.trim().toLowerCase();
    return tools
      .filter((t) => isAdmin || t.enabled)
      .filter((t) => !term || `${t.name} ${t.description} ${CATEGORIES[t.category]}`.toLowerCase().includes(term));
  }, [tools, isAdmin, q]);

  if (error) return <p className="text-sm text-red-300">{error}</p>;
  if (!loaded) return <p className="text-sm text-zinc-500">Memuat…</p>;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center gap-3">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Filter tools…"
          className="w-full max-w-sm rounded-xl border border-white/10 bg-black/40 px-4 py-2 text-sm outline-none transition focus:border-crimson/60"
        />
        {q && <button onClick={() => setQ("")} className="text-xs text-zinc-400 hover:text-white">Hapus filter</button>}
      </div>

      {!visible.length && <Empty text="Tidak ada tool yang cocok dengan pencarian." />}

      {(Object.keys(CATEGORIES) as Category[]).map((cat) => {
        const items = visible.filter((t) => t.category === cat);
        if (!items.length) return null;
        return (
          <section key={cat} className="rise">
            <h2 className="mb-3 text-xs uppercase tracking-widest text-zinc-500">{CATEGORIES[cat]}</h2>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {items.map((t) => (
                <Link key={t.id} href={`/tool/?id=${t.id}`}
                  className="group flex flex-col rounded-2xl border border-white/10 bg-white/[0.035] p-5 transition duration-200 hover:-translate-y-1 hover:border-crimson/50 hover:shadow-[0_14px_40px_rgba(0,0,0,0.5)]">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-crimson/10 text-crimson transition group-hover:bg-crimson/20">
                        <ToolIcon icon={t.icon} size={16} />
                      </span>
                      <p className="truncate font-semibold group-hover:text-crimson">{t.name}</p>
                    </div>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] ${t.available ? "bg-emerald-500/15 text-emerald-300" : "bg-zinc-500/15 text-zinc-400"}`}>
                      {t.available ? "Tersedia" : "Butuh server"}
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-zinc-400">{t.description}</p>
                  {!t.enabled && isAdmin && <p className="mt-3 text-[11px] text-amber-300">Nonaktif (terlihat hanya oleh admin)</p>}
                </Link>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

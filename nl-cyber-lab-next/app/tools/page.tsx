"use client";

import Link from "next/link";
import { RequireActive } from "@/components/Guard";
import { AppShell } from "@/components/AppShell";
import { Empty } from "@/components/ui";
import { useAuth } from "@/lib/auth-context";
import { useTools } from "@/lib/tools/useTools";
import { CATEGORIES, type Category } from "@/lib/tools/registry";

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
  const visible = tools.filter((t) => isAdmin || t.enabled);

  if (error) return <p className="text-sm text-red-300">{error}</p>;
  if (!loaded) return <p className="text-sm text-zinc-500">Memuat…</p>;
  if (!visible.length) return <Empty text="Belum ada tool yang tersedia." />;

  const order = Object.keys(CATEGORIES) as Category[];
  return (
    <div className="space-y-8">
      {order.map((cat) => {
        const items = visible.filter((t) => t.category === cat);
        if (!items.length) return null;
        return (
          <section key={cat} className="rise">
            <h2 className="mb-3 text-xs uppercase tracking-widest text-zinc-500">{CATEGORIES[cat]}</h2>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {items.map((t) => (
                <Link key={t.id} href={`/tool/?id=${t.id}`}
                  className="group flex flex-col rounded-2xl border border-white/10 bg-white/[0.04] p-5 transition duration-200 hover:-translate-y-1 hover:border-crimson/50 hover:shadow-[0_14px_40px_rgba(0,0,0,0.5)]">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold group-hover:text-crimson">{t.name}</p>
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

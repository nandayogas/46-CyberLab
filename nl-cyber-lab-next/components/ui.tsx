import type { ReactNode } from "react";

export function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rise rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur transition hover:border-crimson/30">
      <p className="text-[11px] uppercase tracking-widest text-zinc-500">{label}</p>
      <p className="mt-2 text-3xl font-bold">{value}</p>
    </div>
  );
}

export function Card({ title, children, className = "" }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section className={`rise rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur ${className}`}>
      <h2 className="mb-4 text-sm font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export function Empty({ text }: { text: string }) {
  return <p className="rounded-xl border border-dashed border-white/10 p-6 text-center text-sm text-zinc-500">{text}</p>;
}

export function Row({ k, v, ok }: { k: string; v: string; ok: boolean }) {
  return (
    <div className="flex items-center justify-between py-1.5 text-sm">
      <span className="text-zinc-400">{k}</span>
      <span className={ok ? "text-emerald-400" : "text-zinc-500"}>{v}</span>
    </div>
  );
}

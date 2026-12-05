import type { ReactNode } from "react";

export function Stat({ label, value, icon }: { label: string; value: string; icon?: ReactNode }) {
  return (
    <div className="rise group relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.035] p-5 backdrop-blur transition duration-300 hover:-translate-y-0.5 hover:border-crimson/40 hover:shadow-[0_12px_40px_rgba(220,20,60,0.15)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-widest text-zinc-500">{label}</p>
          <p className="mt-2 text-3xl font-bold">{value}</p>
        </div>
        {icon && (
          <div className="rounded-xl bg-crimson/10 p-2.5 text-crimson transition group-hover:bg-crimson/20">{icon}</div>
        )}
      </div>
    </div>
  );
}

export function Card({ title, children, className = "", action }: { title: string; children: ReactNode; className?: string; action?: ReactNode }) {
  return (
    <section className={`rise rounded-2xl border border-white/10 bg-white/[0.035] p-5 backdrop-blur ${className}`}>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-semibold">{title}</h2>
        {action}
      </div>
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

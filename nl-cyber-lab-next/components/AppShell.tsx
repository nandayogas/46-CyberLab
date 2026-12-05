"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { collection, getCountFromServer, query, where } from "firebase/firestore";
import { Bell, LayoutDashboard, LogOut, Menu, Search, Shield, Wrench, X } from "lucide-react";
import { db } from "@/lib/firebase";
import { useAuth } from "@/lib/auth-context";

const NAV = [
  { href: "/dashboard/", label: "Dashboard", icon: LayoutDashboard, adminOnly: false },
  { href: "/tools/", label: "Tools", icon: Wrench, adminOnly: false },
  { href: "/admin/", label: "Admin Panel", icon: Shield, adminOnly: true },
];

export function AppShell({ title, children }: { title: string; children: ReactNode }) {
  const { isAdmin, user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const pathname = usePathname() ?? "";

  return (
    <div className="flex min-h-screen">
      {open && <div className="fixed inset-0 z-20 bg-black/60 backdrop-blur-sm md:hidden" onClick={() => setOpen(false)} />}

      <aside
        className={`fixed inset-y-0 left-0 z-30 flex w-64 flex-col border-r border-white/10 bg-[#0a0a0c]/95 p-4 backdrop-blur transition-transform duration-300 md:sticky md:top-0 md:h-screen md:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="mb-8 flex items-center justify-between px-2">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-crimson to-red-900 font-extrabold shadow-[0_0_24px_rgba(220,20,60,0.4)]">
              NL
            </div>
            <div>
              <p className="text-sm font-bold"><span className="text-crimson">NL</span> CYBER LAB</p>
              <p className="text-[10px] tracking-widest text-zinc-500">HACK • ANALYZE • PROTECT</p>
            </div>
          </div>
          <button onClick={() => setOpen(false)} className="rounded-md p-1 text-zinc-400 md:hidden" aria-label="Tutup menu">
            <X size={18} />
          </button>
        </div>

        <nav className="flex flex-col gap-1">
          {NAV.filter((n) => !n.adminOnly || isAdmin).map((n) => {
            const active = pathname.startsWith(n.href);
            const Icon = n.icon;
            return (
              <Link
                key={n.href}
                href={n.href}
                onClick={() => setOpen(false)}
                className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition duration-200 ${
                  active
                    ? "bg-gradient-to-r from-crimson/25 to-transparent text-white"
                    : "text-zinc-400 hover:bg-white/5 hover:text-white"
                }`}
              >
                {active && <span className="absolute left-0 h-6 w-1 rounded-r bg-crimson" />}
                <Icon size={18} className={active ? "text-crimson" : "text-zinc-500 group-hover:text-zinc-300"} />
                {n.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto rounded-xl border border-white/10 bg-white/[0.03] p-3">
          <p className="text-[10px] uppercase tracking-widest text-zinc-500">Masuk sebagai</p>
          <p className="mt-1 truncate text-xs text-zinc-200">{user?.email}</p>
          <p className="mt-0.5 text-[11px] text-crimson">{isAdmin ? "Administrator" : "User"}</p>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-white/10 bg-[#0b0b0d]/80 px-4 py-3 backdrop-blur md:px-6">
          <button onClick={() => setOpen(true)} className="rounded-lg border border-white/10 p-2 md:hidden" aria-label="Buka menu">
            <Menu size={18} />
          </button>
          <h1 className="shrink-0 text-base font-semibold">{title}</h1>
          <SearchBox />
          <div className="ml-auto flex items-center gap-2">
            <Bell_ />
            <button
              onClick={async () => {
                await logout();
                window.location.href = "/login/";
              }}
              className="flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs transition hover:border-crimson/40 hover:bg-white/5"
            >
              <LogOut size={14} /> Keluar
            </button>
          </div>
        </header>
        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}

// Pencarian benar-benar mencari tools; hasilnya ditampilkan di halaman Tools.
function SearchBox() {
  const [q, setQ] = useState("");
  const router = useRouter();
  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const t = q.trim();
    if (t) router.push(`/tools/?q=${encodeURIComponent(t)}`);
  }
  return (
    <form onSubmit={onSubmit} className="ml-auto hidden max-w-md flex-1 md:flex">
      <div className="flex w-full items-center gap-2 rounded-xl border border-white/10 bg-black/40 px-3 transition focus-within:border-crimson/50 focus-within:ring-2 focus-within:ring-crimson/15">
        <Search size={16} className="text-zinc-500" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Cari tools (contoh: hash, dns, jwt)"
          className="w-full bg-transparent py-2 text-sm outline-none placeholder:text-zinc-600"
        />
      </div>
    </form>
  );
}

function Bell_() {
  const { isAdmin, profile } = useAuth();
  const [pending, setPending] = useState(0);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isAdmin) return;
    getCountFromServer(query(collection(db, "users"), where("status", "==", "pending")))
      .then((s) => setPending(s.data().count))
      .catch(() => setPending(0));
  }, [isAdmin]);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const items: string[] = [];
  if (isAdmin && pending > 0) items.push(`${pending} akun menunggu persetujuan`);
  if (!isAdmin && profile) items.push(`Status akun Anda: ${profile.status}`);
  const count = isAdmin ? pending : 0;

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="relative rounded-lg border border-white/10 p-2 transition hover:border-crimson/40 hover:bg-white/5"
        aria-label="Notifikasi"
      >
        <Bell size={16} />
        {count > 0 && (
          <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-crimson px-1 text-[10px] font-bold">
            {count}
          </span>
        )}
      </button>
      {open && (
        <div className="rise absolute right-0 mt-2 w-64 rounded-xl border border-white/10 bg-[#121216] p-3 text-sm shadow-2xl">
          {items.length ? items.map((i) => <p key={i} className="py-1 text-zinc-300">{i}</p>) : <p className="text-zinc-500">Tidak ada notifikasi.</p>}
        </div>
      )}
    </div>
  );
}

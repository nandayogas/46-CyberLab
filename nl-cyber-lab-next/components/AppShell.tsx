"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { collection, getCountFromServer, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/lib/auth-context";

const NAV = [
  { href: "/dashboard/", label: "Dashboard", adminOnly: false },
  { href: "/tools/", label: "Tools", adminOnly: false },
  { href: "/admin/", label: "Admin Panel", adminOnly: true },
];

export function AppShell({ title, children }: { title: string; children: ReactNode }) {
  const { isAdmin, user, logout } = useAuth();
  const [open, setOpen] = useState(false);

  return (
    <div className="flex min-h-screen">
      {open && <div className="fixed inset-0 z-20 bg-black/60 md:hidden" onClick={() => setOpen(false)} />}

      <aside
        className={`fixed inset-y-0 left-0 z-30 flex w-64 flex-col border-r border-white/10 bg-[#0c0c0f] p-5 transition-transform duration-300 md:sticky md:top-0 md:h-screen md:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-crimson to-red-900 font-bold shadow-[0_0_20px_rgba(220,20,60,0.35)]">
            NL
          </div>
          <div>
            <p className="text-sm font-semibold">
              <span className="text-crimson">NL</span> CYBER LAB
            </p>
            <p className="text-[10px] tracking-widest text-zinc-500">PRIVATE WORKSPACE</p>
          </div>
        </div>

        <nav className="flex flex-col gap-1">
          {NAV.filter((n) => !n.adminOnly || isAdmin).map((n) => (
            <Link
              key={n.href}
              href={n.href}
              onClick={() => setOpen(false)}
              className="rounded-lg px-3 py-2.5 text-sm text-zinc-400 transition hover:translate-x-0.5 hover:bg-white/5 hover:text-white"
            >
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="mt-auto rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs text-zinc-400">
          <p className="truncate text-zinc-200">{user?.email}</p>
          <p className="mt-0.5">{isAdmin ? "Administrator" : "User"}</p>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-white/10 bg-[#0b0b0d]/80 px-4 py-3 backdrop-blur md:px-6">
          <button
            onClick={() => setOpen(true)}
            className="rounded-lg border border-white/10 px-2.5 py-1.5 text-sm md:hidden"
            aria-label="Buka menu"
          >
            ☰
          </button>
          <h1 className="text-base font-semibold">{title}</h1>
          <div className="ml-auto flex items-center gap-2">
            <Bell />
            <button
              onClick={async () => {
                await logout();
                window.location.href = "/login/";
              }}
              className="rounded-lg border border-white/10 px-3 py-1.5 text-xs hover:bg-white/5"
            >
              Keluar
            </button>
          </div>
        </header>
        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}

function Bell() {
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
        className="relative rounded-lg border border-white/10 px-2.5 py-1.5 text-sm hover:bg-white/5"
        aria-label="Notifikasi"
      >
        🔔
        {count > 0 && (
          <span className="absolute -right-1 -top-1 rounded-full bg-crimson px-1.5 text-[10px] font-bold">{count}</span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-64 rounded-xl border border-white/10 bg-[#121216] p-3 text-sm shadow-2xl">
          {items.length ? (
            items.map((i) => (
              <p key={i} className="py-1 text-zinc-300">{i}</p>
            ))
          ) : (
            <p className="text-zinc-500">Tidak ada notifikasi.</p>
          )}
        </div>
      )}
    </div>
  );
}

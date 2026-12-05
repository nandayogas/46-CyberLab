"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { collection, doc, getCountFromServer, getDoc, getDocs, limit, query, updateDoc, where, type Timestamp } from "firebase/firestore";
import { CheckCircle2, Clock, Play, Power, Wrench, Activity } from "lucide-react";
import { db } from "@/lib/firebase";
import { useAuth } from "@/lib/auth-context";
import { RequireActive } from "@/components/Guard";
import { AppShell } from "@/components/AppShell";
import { Card, Empty, Row, Stat } from "@/components/ui";
import { useTools } from "@/lib/tools/useTools";
import { CATEGORIES, type Category } from "@/lib/tools/registry";

type Act = { action: string; target: string; at: Timestamp | null };

export default function DashboardPage() {
  return (
    <RequireActive>
      <AppShell title="Dashboard">
        <DashboardContent />
      </AppShell>
    </RequireActive>
  );
}

function DashboardContent() {
  const { user, profile, refreshProfile } = useAuth();
  const { tools, loaded, error } = useTools();
  const [activity, setActivity] = useState<Act[]>([]);
  const [myCount, setMyCount] = useState<number | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [sysStatus, setSysStatus] = useState<{ ok: boolean; ms: number } | null>(null);
  const [name, setName] = useState(profile?.displayName ?? "");
  const [saveMsg, setSaveMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const snap = await getDocs(query(collection(db, "activity"), where("uid", "==", user.uid), limit(50)));
        const rows = snap.docs.map((d) => d.data() as Act);
        rows.sort((a, b) => (b.at?.toMillis?.() ?? 0) - (a.at?.toMillis?.() ?? 0));
        setActivity(rows.slice(0, 6));
        const c = await getCountFromServer(query(collection(db, "activity"), where("uid", "==", user.uid)));
        setMyCount(c.data().count);
      } catch {
        setActivity([]);
        setMyCount(0);
      }
    })();
  }, [user]);

  useEffect(() => {
    (async () => {
      const t0 = performance.now();
      try {
        const snap = await getDoc(doc(db, "system", "config"));
        setAnnouncement((snap.data()?.announcement as string | undefined) ?? "");
        setSysStatus({ ok: true, ms: Math.round(performance.now() - t0) });
      } catch {
        setSysStatus({ ok: false, ms: 0 });
      }
    })();
  }, []);

  async function saveName(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!user) return;
    setSaveMsg(null);
    try {
      await updateDoc(doc(db, "users", user.uid), { displayName: name.trim().slice(0, 60) });
      await refreshProfile();
      setSaveMsg("Nama tampilan disimpan.");
    } catch {
      setSaveMsg("Gagal menyimpan. Coba lagi.");
    }
  }

  const enabled = tools.filter((t) => t.enabled);
  const runnable = enabled.filter((t) => t.available);
  const categoryKeys = Object.keys(CATEGORIES) as Category[];
  const greeting = profile?.displayName || user?.email?.split("@")[0] || "pengguna";

  return (
    <div className="space-y-6">
      <section className="rise relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#1c0a10] via-[#0f0f13] to-[#0b0b0d] p-6 md:p-8">
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(220,20,60,0.06)_1px,transparent_1px),linear-gradient(90deg,rgba(220,20,60,0.06)_1px,transparent_1px)] bg-[size:40px_40px]" />
        <div className="pointer-events-none absolute -right-16 -top-16 h-72 w-72 rounded-full bg-crimson/25 blur-3xl" />
        <div className="relative">
          <p className="text-sm text-zinc-400">Selamat datang, {greeting}</p>
          <h2 className="mt-1 text-3xl font-extrabold md:text-4xl">
            <span className="text-crimson">NL</span> CYBER LAB
          </h2>
          <p className="mt-2 text-xs tracking-[0.3em] text-zinc-500">RESEARCH • ANALYZE • SECURE</p>
        </div>
      </section>

      {announcement && (
        <div className="rise rounded-xl border border-crimson/30 bg-crimson/10 px-4 py-3 text-sm text-red-200">{announcement}</div>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Total tools" value={loaded ? String(tools.length) : "…"} icon={<Wrench size={18} />} />
        <Stat label="Tools aktif" value={loaded ? String(enabled.length) : "…"} icon={<Power size={18} />} />
        <Stat label="Bisa dijalankan" value={loaded ? String(runnable.length) : "…"} icon={<Play size={18} />} />
        <Stat label="Aktivitas saya" value={myCount === null ? "…" : String(myCount)} icon={<Activity size={18} />} />
      </div>
      {error && <p className="text-sm text-red-300">{error}</p>}

      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Kategori tools" className="lg:col-span-2" action={<Link href="/tools/" className="text-xs text-crimson hover:underline">Lihat semua</Link>}>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {categoryKeys.map((c) => {
              const n = enabled.filter((t) => t.category === c).length;
              return (
                <Link key={c} href="/tools/" className="group rounded-xl border border-white/10 bg-black/30 p-3 transition duration-200 hover:-translate-y-0.5 hover:border-crimson/50">
                  <p className="text-xs font-semibold group-hover:text-crimson">{CATEGORIES[c]}</p>
                  <p className="mt-1 text-lg font-bold">{loaded ? n : "…"}</p>
                  <p className="text-[10px] text-zinc-500">tool aktif</p>
                </Link>
              );
            })}
          </div>
        </Card>

        <Card title="Status sistem">
          <Row k="Autentikasi" v={user ? "Terhubung" : "—"} ok={!!user} />
          <Row k="Firestore" v={sysStatus === null ? "Memeriksa…" : sysStatus.ok ? `Terhubung (${sysStatus.ms} ms)` : "Tidak terjangkau"} ok={!!sysStatus?.ok} />
          <Row k="Hosting" v="GitHub Pages" ok />
        </Card>

        <Card title="Quick access" className="lg:col-span-2">
          {runnable.length ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {runnable.slice(0, 4).map((t) => (
                <Link key={t.id} href={`/tool/?id=${t.id}`}
                  className="group flex items-center justify-between rounded-xl border border-white/10 bg-black/30 p-4 transition duration-200 hover:-translate-y-0.5 hover:border-crimson/50 hover:shadow-[0_10px_30px_rgba(0,0,0,0.5)]">
                  <div>
                    <p className="text-sm font-semibold group-hover:text-crimson">{t.name}</p>
                    <p className="mt-1 text-xs text-zinc-500">{CATEGORIES[t.category]}</p>
                  </div>
                  <Play size={16} className="text-zinc-600 transition group-hover:translate-x-0.5 group-hover:text-crimson" />
                </Link>
              ))}
            </div>
          ) : (
            <Empty text="Belum ada tool yang aktif. Administrator dapat mengaktifkannya di Admin Panel." />
          )}
        </Card>

        <Card title="Log aktivitas" className="lg:col-span-2" action={<Clock size={14} className="text-zinc-600" />}>
          {activity.length ? (
            <div className="space-y-1.5 rounded-xl border border-white/10 bg-black/60 p-4 font-mono text-xs">
              {activity.map((a, i) => (
                <div key={i} className="flex flex-wrap gap-x-3 text-zinc-300">
                  <span className="text-zinc-500">{a.at?.toDate ? a.at.toDate().toLocaleString("id-ID") : "baru saja"}</span>
                  <span className="text-crimson">{a.action}</span>
                  <span className="text-zinc-400">{a.target}</span>
                </div>
              ))}
            </div>
          ) : (
            <Empty text="Belum ada aktivitas. Membuka tool akan tercatat di sini." />
          )}
        </Card>

        <Card title="Profil">
          <p className="text-xs text-zinc-500">Email</p>
          <p className="mb-3 truncate text-sm">{user?.email}</p>
          <p className="text-xs text-zinc-500">Status</p>
          <p className="mb-4 flex items-center gap-1.5 text-sm">
            <CheckCircle2 size={14} className="text-emerald-400" /> {profile?.status ?? "—"}
          </p>
          <form onSubmit={saveName} className="space-y-2">
            <label htmlFor="dn" className="text-xs text-zinc-500">Nama tampilan</label>
            <input id="dn" value={name} maxLength={60} onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm outline-none transition focus:border-crimson/60" />
            <button className="rounded-lg border border-white/10 px-3 py-1.5 text-xs transition hover:border-crimson/40 hover:bg-white/5">Simpan</button>
            {saveMsg && <p className="text-xs text-zinc-400">{saveMsg}</p>}
          </form>
        </Card>
      </div>
    </div>
  );
}

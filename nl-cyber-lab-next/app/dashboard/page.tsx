"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { collection, doc, getCountFromServer, getDoc, getDocs, limit, query, updateDoc, where, type Timestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/lib/auth-context";
import { RequireActive } from "@/components/Guard";
import { AppShell } from "@/components/AppShell";
import { Card, Empty, Row, Stat } from "@/components/ui";
import { useTools } from "@/lib/tools/useTools";
import { CATEGORIES } from "@/lib/tools/registry";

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
        setActivity(rows.slice(0, 5));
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

  return (
    <div className="space-y-6">
      {announcement && <div className="rise rounded-xl border border-crimson/30 bg-crimson/10 px-4 py-3 text-sm text-red-200">{announcement}</div>}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Total tools" value={loaded ? String(tools.length) : "…"} />
        <Stat label="Tools aktif" value={loaded ? String(enabled.length) : "…"} />
        <Stat label="Bisa dijalankan" value={loaded ? String(runnable.length) : "…"} />
        <Stat label="Aktivitas saya" value={myCount === null ? "…" : String(myCount)} />
      </div>
      {error && <p className="text-sm text-red-300">{error}</p>}

      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Quick access" className="lg:col-span-2">
          {runnable.length ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {runnable.slice(0, 4).map((t) => (
                <Link key={t.id} href={`/tool/?id=${t.id}`}
                  className="group rounded-xl border border-white/10 bg-black/30 p-4 transition duration-200 hover:-translate-y-0.5 hover:border-crimson/50 hover:shadow-[0_10px_30px_rgba(0,0,0,0.5)]">
                  <p className="text-sm font-semibold group-hover:text-crimson">{t.name}</p>
                  <p className="mt-1 text-xs text-zinc-500">{CATEGORIES[t.category]}</p>
                </Link>
              ))}
            </div>
          ) : (
            <Empty text="Belum ada tool yang aktif. Administrator dapat mengaktifkannya di Admin Panel." />
          )}
        </Card>

        <Card title="Status sistem">
          <Row k="Autentikasi" v={user ? "Terhubung" : "—"} ok={!!user} />
          <Row k="Firestore" v={sysStatus === null ? "Memeriksa…" : sysStatus.ok ? `Terhubung (${sysStatus.ms} ms)` : "Tidak terjangkau"} ok={!!sysStatus?.ok} />
          <Row k="Hosting" v="GitHub Pages" ok />
        </Card>

        <Card title="Aktivitas terbaru" className="lg:col-span-2">
          {activity.length ? (
            <ul className="divide-y divide-white/5">
              {activity.map((a, i) => (
                <li key={i} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span className="text-zinc-300">{labelOf(a.action)} <span className="text-zinc-500">· {a.target}</span></span>
                  <span className="shrink-0 text-xs text-zinc-500">{a.at?.toDate ? a.at.toDate().toLocaleString("id-ID") : "baru saja"}</span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty text="Belum ada aktivitas. Membuka tool akan tercatat di sini." />
          )}
        </Card>

        <Card title="Profil">
          <p className="text-xs text-zinc-500">Email</p>
          <p className="mb-3 truncate text-sm">{user?.email}</p>
          <p className="text-xs text-zinc-500">Status</p>
          <p className="mb-4 text-sm">{profile?.status ?? "—"}</p>
          <form onSubmit={saveName} className="space-y-2">
            <label htmlFor="dn" className="text-xs text-zinc-500">Nama tampilan</label>
            <input id="dn" value={name} maxLength={60} onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm outline-none focus:border-crimson/60" />
            <button className="rounded-lg border border-white/10 px-3 py-1.5 text-xs hover:bg-white/5">Simpan</button>
            {saveMsg && <p className="text-xs text-zinc-400">{saveMsg}</p>}
          </form>
        </Card>
      </div>
    </div>
  );
}

function labelOf(action: string) {
  const map: Record<string, string> = {
    "tool.open": "Membuka tool",
    "admin.user.status": "Mengubah status user",
    "admin.tool.update": "Mengubah pengaturan tool",
    "admin.announcement": "Mengubah pengumuman",
  };
  return map[action] ?? action;
}

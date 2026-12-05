"use client";

import { useEffect, useState } from "react";
import { collection, doc, getCountFromServer, getDoc, getDocs, limit, orderBy, query, setDoc, updateDoc, type Timestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/lib/auth-context";
import { logActivity } from "@/lib/data";
import { RequireActive } from "@/components/Guard";
import { AppShell } from "@/components/AppShell";
import { useTools } from "@/lib/tools/useTools";
import { CATEGORIES, type Category } from "@/lib/tools/registry";

const TABS = ["Users", "Tools", "Activity", "System", "Database"] as const;
type Tab = (typeof TABS)[number];

export default function AdminPage() {
  return (
    <RequireActive requireAdmin>
      <AppShell title="Admin Panel">
        <AdminContent />
      </AppShell>
    </RequireActive>
  );
}

function AdminContent() {
  const [tab, setTab] = useState<Tab>("Users");
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`rounded-lg px-3 py-1.5 text-sm transition ${tab === t ? "bg-crimson text-white shadow-[0_6px_18px_rgba(220,20,60,0.35)]" : "border border-white/10 text-zinc-400 hover:text-white"}`}>
            {t}
          </button>
        ))}
      </div>
      <div key={tab} className="rise">
        {tab === "Users" && <UsersTab />}
        {tab === "Tools" && <ToolsTab />}
        {tab === "Activity" && <ActivityTab />}
        {tab === "System" && <SystemTab />}
        {tab === "Database" && <DatabaseTab />}
      </div>
    </div>
  );
}

type UserRow = { uid: string; email: string | null; status: string; role: string };

function UsersTab() {
  const { user } = useAuth();
  const [rows, setRows] = useState<UserRow[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  async function load() {
    const snap = await getDocs(collection(db, "users"));
    setRows(snap.docs.map((d) => ({ uid: d.id, ...(d.data() as Omit<UserRow, "uid">) })));
  }
  useEffect(() => {
    load().catch(() => setMsg("Gagal memuat daftar user."));
  }, []);

  async function setStatus(uid: string, status: "active" | "disabled") {
    setMsg(null);
    try {
      await updateDoc(doc(db, "users", uid), { status });
      if (user) await logActivity(user.uid, user.email, "admin.user.status", `${uid}:${status}`);
      await load();
    } catch {
      setMsg("Gagal mengubah status. Periksa koneksi.");
    }
  }

  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
      <p className="mb-4 text-xs text-zinc-500">
        Role admin ditetapkan lewat custom claim melalui scripts/set-role.mjs. Kolom role di bawah hanya menampilkan data profil.
      </p>
      {msg && <p className="mb-3 text-sm text-red-300">{msg}</p>}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-xs uppercase tracking-wider text-zinc-500">
            <tr><th className="py-2">Email</th><th>Status</th><th>Role</th><th className="text-right">Aksi</th></tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {rows.map((r) => (
              <tr key={r.uid} className="transition hover:bg-white/[0.03]">
                <td className="max-w-[220px] truncate py-2.5 pr-3">{r.email ?? "—"}</td>
                <td><StatusBadge status={r.status} /></td>
                <td className="text-zinc-400">{r.role}</td>
                <td className="text-right">
                  <div className="flex justify-end gap-2">
                    {r.status !== "active" && (
                      <button onClick={() => setStatus(r.uid, "active")} className="rounded-md bg-emerald-600/80 px-2.5 py-1 text-xs hover:brightness-110">
                        {r.status === "pending" ? "Setujui" : "Aktifkan"}
                      </button>
                    )}
                    {r.status === "active" && r.uid !== user?.uid && (
                      <button onClick={() => setStatus(r.uid, "disabled")} className="rounded-md border border-white/10 px-2.5 py-1 text-xs hover:bg-white/5">
                        Nonaktifkan
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p className="py-6 text-center text-sm text-zinc-500">Belum ada user terdaftar.</p>}
      </div>
    </section>
  );
}

function StatusBadge({ status }: { status: string }) {
  const cls =
    status === "active" ? "bg-emerald-500/15 text-emerald-300"
    : status === "pending" ? "bg-amber-500/15 text-amber-300"
    : "bg-zinc-500/15 text-zinc-400";
  return <span className={`rounded-full px-2 py-0.5 text-xs ${cls}`}>{status}</span>;
}

function ToolsTab() {
  const { user } = useAuth();
  const [refresh, setRefresh] = useState(0);
  const { tools, loaded, error } = useTools(refresh);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState({ name: "", description: "", category: "information" as Category });
  const [msg, setMsg] = useState<string | null>(null);

  async function toggle(id: string, enabled: boolean) {
    setMsg(null);
    try {
      await setDoc(doc(db, "toolConfig", id), { enabled }, { merge: true });
      if (user) await logActivity(user.uid, user.email, "admin.tool.update", `${id}:enabled=${enabled}`);
      setRefresh((n) => n + 1);
    } catch {
      setMsg("Gagal mengubah status tool.");
    }
  }

  async function save(id: string) {
    setMsg(null);
    if (!draft.name.trim()) {
      setMsg("Nama tool tidak boleh kosong.");
      return;
    }
    try {
      await setDoc(doc(db, "toolConfig", id), {
        name: draft.name.trim().slice(0, 80),
        description: draft.description.trim().slice(0, 300),
        category: draft.category,
      }, { merge: true });
      if (user) await logActivity(user.uid, user.email, "admin.tool.update", `${id}:metadata`);
      setEditing(null);
      setRefresh((n) => n + 1);
    } catch {
      setMsg("Gagal menyimpan. Periksa koneksi.");
    }
  }

  if (error) return <p className="text-sm text-red-300">{error}</p>;
  if (!loaded) return <p className="text-sm text-zinc-500">Memuat…</p>;

  return (
    <section className="space-y-3">
      <p className="text-xs text-zinc-500">
        Aktif/nonaktif, nama, deskripsi, dan kategori disimpan di Firestore. Menambah tool baru berupa kode dilakukan lewat repository
        (lib/tools/registry.ts dan components/tools/impl.tsx), lalu di-deploy ulang.
      </p>
      {msg && <p className="text-sm text-red-300">{msg}</p>}
      {tools.map((t) => (
        <div key={t.id} className="rounded-xl border border-white/10 bg-black/30 p-4 transition hover:border-white/20">
          <div className="flex flex-wrap items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{t.name}</p>
              <p className="text-xs text-zinc-500">{CATEGORIES[t.category]} · {t.available ? "berfungsi" : "butuh server"}</p>
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-xs text-zinc-400">
              <input type="checkbox" checked={t.enabled} onChange={(e) => toggle(t.id, e.target.checked)} className="accent-crimson" />
              {t.enabled ? "Aktif" : "Nonaktif"}
            </label>
            <button onClick={() => {
              setEditing(editing === t.id ? null : t.id);
              setDraft({ name: t.name, description: t.description, category: t.category });
            }} className="rounded-md border border-white/10 px-2.5 py-1 text-xs hover:bg-white/5">
              {editing === t.id ? "Tutup" : "Edit"}
            </button>
          </div>
          {editing === t.id && (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <input value={draft.name} maxLength={80} onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm outline-none focus:border-crimson/60" placeholder="Nama" />
              <select value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value as Category })}
                className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm outline-none">
                {(Object.keys(CATEGORIES) as Category[]).map((c) => <option key={c} value={c}>{CATEGORIES[c]}</option>)}
              </select>
              <textarea value={draft.description} maxLength={300} onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                className="min-h-[70px] rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm outline-none focus:border-crimson/60 sm:col-span-2" placeholder="Deskripsi" />
              <div className="sm:col-span-2">
                <button onClick={() => save(t.id)} className="rounded-lg bg-gradient-to-r from-crimson to-red-800 px-4 py-2 text-sm font-semibold">Simpan</button>
              </div>
            </div>
          )}
        </div>
      ))}
    </section>
  );
}

type ActRow = { uid: string; email: string | null; action: string; target: string; at: Timestamp | null };

function ActivityTab() {
  const [rows, setRows] = useState<ActRow[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    getDocs(query(collection(db, "activity"), orderBy("at", "desc"), limit(100)))
      .then((s) => setRows(s.docs.map((d) => d.data() as ActRow)))
      .catch(() => setMsg("Gagal memuat log aktivitas."));
  }, []);
  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
      {msg && <p className="mb-3 text-sm text-red-300">{msg}</p>}
      {rows.length ? (
        <ul className="divide-y divide-white/5 text-sm">
          {rows.map((r, i) => (
            <li key={i} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <span><span className="text-zinc-200">{r.email ?? r.uid}</span> <span className="text-zinc-500">· {r.action} · {r.target}</span></span>
              <span className="text-xs text-zinc-500">{r.at?.toDate ? r.at.toDate().toLocaleString("id-ID") : "—"}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-6 text-center text-sm text-zinc-500">Belum ada aktivitas tercatat.</p>
      )}
    </section>
  );
}

function SystemTab() {
  const { user } = useAuth();
  const [text, setText] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    getDoc(doc(db, "system", "config"))
      .then((s) => setText((s.data()?.announcement as string | undefined) ?? ""))
      .catch(() => setMsg("Gagal memuat konfigurasi."));
  }, []);

  async function save() {
    setMsg(null);
    try {
      await setDoc(doc(db, "system", "config"), { announcement: text.trim().slice(0, 300) }, { merge: true });
      if (user) await logActivity(user.uid, user.email, "admin.announcement", "system/config");
      setMsg("Pengumuman disimpan.");
    } catch {
      setMsg("Gagal menyimpan.");
    }
  }

  return (
    <section className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.04] p-5">
      <div>
        <p className="text-sm font-semibold">Pengumuman dashboard</p>
        <p className="text-xs text-zinc-500">Ditampilkan kepada semua user yang aktif. Kosongkan untuk menyembunyikan.</p>
      </div>
      <textarea value={text} maxLength={300} onChange={(e) => setText(e.target.value)}
        className="min-h-[90px] w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm outline-none focus:border-crimson/60" />
      <div className="flex items-center gap-3">
        <button onClick={save} className="rounded-lg bg-gradient-to-r from-crimson to-red-800 px-4 py-2 text-sm font-semibold">Simpan</button>
        {msg && <span className="text-xs text-zinc-400">{msg}</span>}
      </div>
      <p className="text-xs text-zinc-500">Project: {process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "—"}</p>
    </section>
  );
}

function DatabaseTab() {
  const [counts, setCounts] = useState<{ users: number; toolConfig: number; activity: number } | null>(null);
  const [at, setAt] = useState("");
  const [err, setErr] = useState<string | null>(null);

  async function load() {
    setErr(null);
    try {
      const [u, t, a] = await Promise.all([
        getCountFromServer(collection(db, "users")),
        getCountFromServer(collection(db, "toolConfig")),
        getCountFromServer(collection(db, "activity")),
      ]);
      setCounts({ users: u.data().count, toolConfig: t.data().count, activity: a.data().count });
      setAt(new Date().toLocaleTimeString("id-ID"));
    } catch {
      setErr("Gagal membaca jumlah dokumen.");
    }
  }
  useEffect(() => {
    load();
  }, []);

  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm font-semibold">Jumlah dokumen (Firestore)</p>
        <button onClick={load} className="rounded-md border border-white/10 px-2.5 py-1 text-xs hover:bg-white/5">Perbarui</button>
      </div>
      {err && <p className="text-sm text-red-300">{err}</p>}
      {counts && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Count label="users" value={counts.users} />
          <Count label="toolConfig" value={counts.toolConfig} />
          <Count label="activity" value={counts.activity} />
        </div>
      )}
      {at && <p className="mt-4 text-xs text-zinc-500">Diperbarui {at}</p>}
    </section>
  );
}

function Count({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-white/10 bg-black/30 p-4">
      <p className="text-xs text-zinc-500">{label}</p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
    </div>
  );
}

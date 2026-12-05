"use client";

import { useState } from "react";
import Link from "next/link";
import { doc, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/lib/auth-context";
import { logActivity } from "@/lib/data";
import { ToolIcon } from "@/lib/tools/icons";
import { deleteCustomTool, setCustomToolEnabled } from "@/lib/tools/custom";
import { LANGUAGES } from "@/lib/tools/custom-types";
import { useTools, type ResolvedTool } from "@/lib/tools/useTools";
import { CATEGORIES, type Category } from "@/lib/tools/registry";
import { CustomToolForm } from "./CustomToolForm";

const field = "rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm outline-none focus:border-crimson/60";

export function ToolsAdmin() {
  const { user } = useAuth();
  const [refresh, setRefresh] = useState(0);
  const { tools, loaded, error } = useTools(refresh);
  const [editing, setEditing] = useState<string | null>(null); // editor metadata untuk tool bawaan
  const [draft, setDraft] = useState({ name: "", description: "", category: "information" as Category });
  const [form, setForm] = useState<{ tool: ResolvedTool | null } | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const actor = user ? { uid: user.uid, email: user.email } : null;
  const customCount = tools.filter((t) => t.custom).length;

  function flash(ok: boolean, text: string) {
    setMsg({ ok, text });
  }

  async function toggle(t: ResolvedTool, enabled: boolean) {
    setMsg(null);
    if (!actor) return;
    try {
      if (t.custom) {
        await setCustomToolEnabled(t.id, enabled, actor);
      } else {
        await setDoc(doc(db, "toolConfig", t.id), { enabled }, { merge: true });
        await logActivity(actor.uid, actor.email, "admin.tool.update", `${t.id}:enabled=${enabled}`);
        setRefresh((n) => n + 1);
      }
      flash(true, `"${t.name}" ${enabled ? "diaktifkan" : "dinonaktifkan"}.`);
    } catch {
      flash(false, "Gagal mengubah status tool.");
    }
  }

  async function saveBuiltIn(id: string) {
    setMsg(null);
    if (!draft.name.trim()) {
      flash(false, "Nama tool tidak boleh kosong.");
      return;
    }
    try {
      await setDoc(doc(db, "toolConfig", id), {
        name: draft.name.trim().slice(0, 80),
        description: draft.description.trim().slice(0, 300),
        category: draft.category,
      }, { merge: true });
      if (actor) await logActivity(actor.uid, actor.email, "admin.tool.update", `${id}:metadata`);
      setEditing(null);
      setRefresh((n) => n + 1);
      flash(true, "Perubahan tool disimpan.");
    } catch {
      flash(false, "Gagal menyimpan. Periksa koneksi.");
    }
  }

  async function remove(t: ResolvedTool) {
    if (!actor || !t.custom) return;
    if (!window.confirm(`Hapus tool "${t.name}"? Kode sumber juga ikut terhapus dan tidak bisa dikembalikan.`)) return;
    setMsg(null);
    try {
      await deleteCustomTool(t.id, t.name, actor);
      flash(true, `Tool "${t.name}" dihapus.`);
    } catch {
      flash(false, "Gagal menghapus tool.");
    }
  }

  if (error) return <p className="text-sm text-red-300">{error}</p>;
  if (!loaded) return <p className="text-sm text-zinc-500">Memuat…</p>;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.035] p-4">
        <div>
          <p className="text-sm font-semibold">Kelola katalog tools</p>
          <p className="text-xs text-zinc-500">
            {tools.length} tool ({customCount} buatan admin). Tool baru langsung muncul di katalog setelah disimpan.
          </p>
        </div>
        <button onClick={() => setForm({ tool: null })}
          className="rounded-lg bg-gradient-to-r from-crimson to-red-800 px-4 py-2 text-sm font-semibold shadow-[0_6px_18px_rgba(220,20,60,0.35)] transition hover:brightness-110 active:scale-[0.98]">
          + Tambah Tool
        </button>
      </div>

      {msg && <p role="status" className={`text-sm ${msg.ok ? "text-emerald-300" : "text-red-300"}`}>{msg.text}</p>}

      {tools.map((t) => (
        <div key={t.id} className="rounded-xl border border-white/10 bg-black/30 p-4 transition hover:border-white/20">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-crimson/10 text-crimson">
                <ToolIcon icon={t.icon} size={17} />
              </div>
              <div className="min-w-0">
                <p className="truncate font-semibold">
                  {t.name}
                  {t.custom && <span className="ml-2 rounded-full bg-crimson/15 px-2 py-0.5 align-middle text-[10px] font-normal text-crimson">Custom</span>}
                </p>
                <p className="truncate text-xs text-zinc-500">
                  {CATEGORIES[t.category]} · {t.custom
                    ? `${LANGUAGES[t.custom.language].label} · v${t.custom.version}`
                    : (t.available ? "berfungsi" : "butuh server")}
                </p>
              </div>
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-xs text-zinc-400">
              <input type="checkbox" checked={t.enabled} onChange={(e) => toggle(t, e.target.checked)} className="accent-crimson" />
              {t.enabled ? "Aktif" : "Nonaktif"}
            </label>
            <div className="flex flex-wrap gap-2">
              {t.custom && (
                <Link href={`/tool/?id=${t.id}`} className="rounded-md border border-white/10 px-2.5 py-1 text-xs transition hover:border-crimson/40 hover:bg-white/5">Buka</Link>
              )}
              <button onClick={() => t.custom ? setForm({ tool: t }) : (setEditing(editing === t.id ? null : t.id), setDraft({ name: t.name, description: t.description, category: t.category }))}
                className="rounded-md border border-white/10 px-2.5 py-1 text-xs transition hover:bg-white/5">
                {editing === t.id ? "Tutup" : "Edit"}
              </button>
              {t.custom && (
                <button onClick={() => remove(t)} className="rounded-md border border-red-500/30 px-2.5 py-1 text-xs text-red-300 transition hover:bg-red-500/10">Hapus</button>
              )}
            </div>
          </div>

          {editing === t.id && !t.custom && (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <input value={draft.name} maxLength={80} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className={field} placeholder="Nama" />
              <select value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value as Category })} className={field}>
                {(Object.keys(CATEGORIES) as Category[]).map((c) => <option key={c} value={c}>{CATEGORIES[c]}</option>)}
              </select>
              <textarea value={draft.description} maxLength={300} onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                className={`${field} min-h-[70px] sm:col-span-2`} placeholder="Deskripsi" />
              <div className="sm:col-span-2">
                <button onClick={() => saveBuiltIn(t.id)} className="rounded-lg bg-gradient-to-r from-crimson to-red-800 px-4 py-2 text-sm font-semibold">Simpan</button>
              </div>
            </div>
          )}
        </div>
      ))}

      {form && (
        <CustomToolForm
          tool={form.tool}
          onClose={() => setForm(null)}
          onSaved={(text) => {
            setForm(null);
            flash(true, text);
          }}
        />
      )}
    </section>
  );
}

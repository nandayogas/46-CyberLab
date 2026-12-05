"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { X } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { ICON_OPTIONS, ToolIcon } from "@/lib/tools/icons";
import { createCustomTool, updateCustomTool, validateToolInput, type CustomToolInput } from "@/lib/tools/custom";
import { LANGUAGES, LANGUAGE_IDS, MAX_DESC, MAX_NAME, MAX_SOURCE_CHARS, type LanguageId } from "@/lib/tools/custom-types";
import { CATEGORIES, type Category } from "@/lib/tools/registry";
import type { ResolvedTool } from "@/lib/tools/useTools";

const field = "w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm outline-none transition focus:border-crimson/60";

type Props = {
  tool: ResolvedTool | null; // null = tambah tool baru
  onClose: () => void;
  onSaved: (text: string) => void;
};

export function CustomToolForm({ tool, onClose, onSaved }: Props) {
  const { user } = useAuth();
  const [name, setName] = useState(tool?.name ?? "");
  const [description, setDescription] = useState(tool?.description ?? "");
  const [category, setCategory] = useState<Category>(tool?.category ?? "dev");
  const [icon, setIcon] = useState(tool?.icon ?? "terminal");
  const [language, setLanguage] = useState<LanguageId>(tool?.custom?.language ?? "python");
  const [source, setSource] = useState(tool?.custom?.source ?? "");
  const [enabled, setEnabled] = useState(tool?.enabled ?? true);
  const [fileName, setFileName] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Upload file: isi editor dengan isi file dan pilih bahasa sesuai ekstensi.
  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (f.size > MAX_SOURCE_CHARS * 4) {
      setErr("File terlalu besar untuk diunggah.");
      return;
    }
    const text = await f.text();
    if (text.length > MAX_SOURCE_CHARS) {
      setErr(`Isi file melebihi ${MAX_SOURCE_CHARS.toLocaleString("id-ID")} karakter.`);
      return;
    }
    if (text.includes("\u0000")) {
      setErr("File tampak berisi data biner. Unggah file teks.");
      return;
    }
    setSource(text);
    setFileName(f.name);
    const ext = f.name.slice(f.name.lastIndexOf(".")).toLowerCase();
    const match = LANGUAGE_IDS.find((id) => LANGUAGES[id].ext === ext);
    if (match) setLanguage(match);
    setErr(null);
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!user) return;
    const input: CustomToolInput = { name, description, category, icon, language, source, enabled };
    const v = validateToolInput(input);
    if (v) {
      setErr(v);
      return;
    }
    setBusy(true);
    setErr(null);
    const actor = { uid: user.uid, email: user.email };
    try {
      if (tool?.custom) {
        await updateCustomTool(tool.id, input, { source: tool.custom.source, language: tool.custom.language, version: tool.custom.version }, actor);
        onSaved(`Tool "${name.trim()}" diperbarui.`);
      } else {
        await createCustomTool(input, actor);
        onSaved(`Tool "${name.trim()}" ditambahkan dan langsung tampil di katalog.`);
      }
    } catch (x) {
      setErr(`Gagal menyimpan: ${(x as Error).message}`);
      setBusy(false);
    }
  }

  const acceptExt = LANGUAGE_IDS.map((id) => LANGUAGES[id].ext).join(",");

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4" role="dialog" aria-modal="true">
      <div className="rise flex max-h-[100dvh] w-full flex-col overflow-hidden border border-white/10 bg-[#0d0d10] shadow-[0_0_60px_rgba(220,20,60,0.18)] sm:max-h-[92vh] sm:max-w-3xl sm:rounded-2xl rounded-t-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <p className="text-base font-semibold">{tool ? "Edit Tool" : "Tambah Tool Baru"}</p>
            <p className="text-xs text-zinc-500">Tool tersimpan di Firestore dan langsung tampil di katalog.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Tutup" className="rounded-lg border border-white/10 p-2 text-zinc-400 transition hover:border-crimson/40 hover:text-white">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={submit} className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="t-name" className="mb-1 block text-xs text-zinc-400">Nama tool</label>
              <input id="t-name" value={name} maxLength={MAX_NAME} onChange={(e) => setName(e.target.value)} className={field} placeholder="Contoh: Log Parser" />
            </div>
            <div>
              <label htmlFor="t-cat" className="mb-1 block text-xs text-zinc-400">Kategori</label>
              <select id="t-cat" value={category} onChange={(e) => setCategory(e.target.value as Category)} className={field}>
                {(Object.keys(CATEGORIES) as Category[]).map((c) => <option key={c} value={c}>{CATEGORIES[c]}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="t-desc" className="mb-1 block text-xs text-zinc-400">Deskripsi</label>
              <textarea id="t-desc" value={description} maxLength={MAX_DESC} onChange={(e) => setDescription(e.target.value)} className={`${field} min-h-[70px]`} placeholder="Apa yang dilakukan tool ini" />
            </div>
            <div>
              <label htmlFor="t-lang" className="mb-1 block text-xs text-zinc-400">Bahasa pemrograman</label>
              <select id="t-lang" value={language} onChange={(e) => setLanguage(e.target.value as LanguageId)} className={field}>
                {LANGUAGE_IDS.map((id) => <option key={id} value={id}>{LANGUAGES[id].label}</option>)}
              </select>
            </div>
            <label className="flex cursor-pointer items-center gap-2 self-end pb-2 text-sm text-zinc-300">
              <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} className="accent-crimson" />
              Aktifkan setelah disimpan
            </label>
          </div>

          <div>
            <p className="mb-2 text-xs text-zinc-400">Ikon</p>
            <div className="grid grid-cols-6 gap-2 sm:grid-cols-8">
              {ICON_OPTIONS.map((o) => (
                <button key={o.id} type="button" onClick={() => setIcon(o.id)} title={o.label} aria-label={o.label} aria-pressed={icon === o.id}
                  className={`flex aspect-square items-center justify-center rounded-lg border transition ${icon === o.id ? "border-crimson bg-crimson/15 text-crimson shadow-[0_0_14px_rgba(220,20,60,0.3)]" : "border-white/10 text-zinc-400 hover:border-white/25 hover:text-white"}`}>
                  <ToolIcon icon={o.id} size={18} />
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="t-src" className="text-xs text-zinc-400">Source code</label>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-white/10 px-3 py-1.5 text-xs text-zinc-300 transition hover:border-crimson/40 hover:bg-white/5">
                Upload file
                <input type="file" accept={acceptExt} onChange={onFile} className="sr-only" />
              </label>
            </div>
            {fileName && <p className="text-[11px] text-zinc-500">Dimuat dari {fileName}</p>}
            <textarea id="t-src" value={source} onChange={(e) => setSource(e.target.value)} spellCheck={false}
              className={`${field} min-h-[260px] font-mono text-xs leading-relaxed`} placeholder="Tempel kode di sini, atau upload file." />
            <p className="text-right text-[11px] text-zinc-500">
              {source.length.toLocaleString("id-ID")} / {MAX_SOURCE_CHARS.toLocaleString("id-ID")} karakter
            </p>
          </div>

          {err && <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">{err}</p>}

          <div className="flex flex-col-reverse gap-2 border-t border-white/10 pt-4 sm:flex-row sm:justify-end">
            <button type="button" onClick={onClose} className="rounded-lg border border-white/10 px-4 py-2 text-sm hover:bg-white/5">Batal</button>
            <button type="submit" disabled={busy}
              className="rounded-lg bg-gradient-to-r from-crimson to-red-800 px-5 py-2 text-sm font-semibold shadow-[0_6px_18px_rgba(220,20,60,0.3)] transition hover:brightness-110 disabled:opacity-60">
              {busy ? "Menyimpan…" : tool ? "Simpan perubahan" : "Simpan tool"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { LANGUAGES, MAX_INPUT_CHARS } from "@/lib/tools/custom-types";
import { RUNTIME_CONFIGURED, runCustomTool, type RunResult } from "@/lib/tools/runtime";
import type { ResolvedTool } from "@/lib/tools/useTools";

const field = "w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm outline-none transition focus:border-crimson/60";

// Halaman eksekusi untuk tool buatan admin. Kode berjalan di backend, bukan di browser.
export function CustomRunner({ tool }: { tool: ResolvedTool }) {
  const { user } = useAuth();
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [result, setResult] = useState<RunResult | null>(null);

  if (!tool.custom) return null;
  const { language, source, version } = tool.custom;

  async function run() {
    if (!user || busy) return;
    if (input.length > MAX_INPUT_CHARS) {
      setErr(`Input maksimal ${MAX_INPUT_CHARS.toLocaleString("id-ID")} karakter.`);
      return;
    }
    setBusy(true);
    setErr(null);
    setResult(null);
    try {
      const token = await user.getIdToken();
      setResult(await runCustomTool(tool.id, input, token));
    } catch (x) {
      setErr((x as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2 text-[11px]">
        <span className="rounded-full bg-crimson/15 px-2.5 py-1 text-crimson">{LANGUAGES[language].label}</span>
        <span className="rounded-full bg-white/5 px-2.5 py-1 text-zinc-400">v{version}</span>
        <span className="rounded-full bg-white/5 px-2.5 py-1 text-zinc-400">Sandbox · tanpa jaringan</span>
      </div>

      {!RUNTIME_CONFIGURED && (
        <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
          Runtime belum dikonfigurasi. Administrator perlu mengatur NEXT_PUBLIC_BACKEND_URL.
        </p>
      )}

      <div className="space-y-2">
        <label htmlFor="stdin" className="block text-xs text-zinc-400">Input (stdin)</label>
        <textarea id="stdin" value={input} onChange={(e) => setInput(e.target.value)}
          className={`${field} min-h-[120px] font-mono`} placeholder="Teks yang dikirim ke program lewat stdin" />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[11px] text-zinc-500">{LANGUAGES[language].hint}</p>
          <button onClick={run} disabled={busy || !RUNTIME_CONFIGURED}
            className="rounded-lg bg-gradient-to-r from-crimson to-red-800 px-5 py-2 text-sm font-semibold shadow-[0_6px_18px_rgba(220,20,60,0.3)] transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60">
            {busy ? "Menjalankan…" : "Jalankan"}
          </button>
        </div>
      </div>

      {err && <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">{err}</p>}

      {result && (
        <div className="rise space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <span className={`rounded-full px-2.5 py-1 ${result.exitCode === 0 ? "bg-emerald-500/15 text-emerald-300" : "bg-red-500/15 text-red-300"}`}>
              exit {result.exitCode}
            </span>
            <span className="rounded-full bg-white/5 px-2.5 py-1 text-zinc-400">{result.durationMs} ms</span>
            {result.timedOut && <span className="rounded-full bg-amber-500/15 px-2.5 py-1 text-amber-300">Waktu habis</span>}
            {result.truncated && <span className="rounded-full bg-amber-500/15 px-2.5 py-1 text-amber-300">Output dipotong</span>}
          </div>
          <div>
            <p className="mb-1 text-xs text-zinc-400">stdout</p>
            <pre className="max-h-[360px] overflow-auto whitespace-pre-wrap break-all rounded-lg border border-white/10 bg-black/50 p-3 font-mono text-xs leading-relaxed text-zinc-200">
              {result.stdout || "(kosong)"}
            </pre>
          </div>
          {result.stderr && (
            <div>
              <p className="mb-1 text-xs text-red-300">stderr</p>
              <pre className="max-h-[260px] overflow-auto whitespace-pre-wrap break-all rounded-lg border border-red-500/25 bg-red-950/30 p-3 font-mono text-xs leading-relaxed text-red-200">
                {result.stderr}
              </pre>
            </div>
          )}
        </div>
      )}

      <details className="group rounded-xl border border-white/10 bg-black/30">
        <summary className="cursor-pointer select-none px-4 py-3 text-xs text-zinc-400 transition hover:text-white">
          Lihat kode sumber
        </summary>
        <pre className="max-h-[420px] overflow-auto whitespace-pre border-t border-white/10 p-4 font-mono text-xs leading-relaxed text-zinc-300">
          {source}
        </pre>
      </details>
    </div>
  );
}

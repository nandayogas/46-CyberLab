// Bahasa yang didukung runtime. Id harus sama dengan LANGUAGES di frontend (lib/tools/custom-types.ts).
// Image harus sudah tersedia di server (lihat scripts/pull-sandbox-images.sh).
export const SANDBOX_LANGUAGES = {
  python: { image: "python:3.12-alpine", file: "main.py", cmd: ["python3", "-I", "-u", "/app/main.py"] },
  javascript: { image: "node:22-alpine", file: "main.js", cmd: ["node", "/app/main.js"] },
  bash: { image: "alpine:3.20", file: "main.sh", cmd: ["sh", "/app/main.sh"] },
  ruby: { image: "ruby:3.3-alpine", file: "main.rb", cmd: ["ruby", "/app/main.rb"] },
} as const;

export type LanguageId = keyof typeof SANDBOX_LANGUAGES;

export function isLanguageId(v: unknown): v is LanguageId {
  return typeof v === "string" && Object.prototype.hasOwnProperty.call(SANDBOX_LANGUAGES, v);
}

// Dibaca saat dipakai (bukan saat modul dimuat), karena ConfigModule memuat .env setelah itu.
export function limits() {
  const num = (v: string | undefined, d: number) => {
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? n : d;
  };
  return {
    maxSourceChars: 200_000,
    maxInputChars: 20_000,
    maxOutputBytes: 64 * 1024,
    timeoutMs: num(process.env.SANDBOX_TIMEOUT_MS, 10_000),
    memory: process.env.SANDBOX_MEMORY || "256m",
    cpus: process.env.SANDBOX_CPUS || "0.5",
    pidsLimit: num(process.env.SANDBOX_PIDS_LIMIT, 64),
    maxConcurrent: num(process.env.SANDBOX_MAX_CONCURRENT, 4),
    runsPerMinute: num(process.env.SANDBOX_RUNS_PER_MINUTE, 20),
  };
}

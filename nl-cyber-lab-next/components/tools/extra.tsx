"use client";

import { useState, type FormEvent, type ReactElement, type ReactNode } from "react";

const field = "w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm outline-none transition focus:border-crimson/60";
const primary = "rounded-lg bg-gradient-to-r from-crimson to-red-800 px-4 py-2 text-sm font-semibold transition hover:brightness-110 active:scale-[0.98]";

function Label({ children, htmlFor }: { children: ReactNode; htmlFor?: string }) {
  return <label htmlFor={htmlFor} className="mb-1 block text-xs text-zinc-400">{children}</label>;
}
function Output({ text }: { text: string }) {
  if (!text) return null;
  return <pre className="rise mt-4 whitespace-pre-wrap break-all rounded-lg border border-white/10 bg-black/50 p-3 font-mono text-xs leading-relaxed text-zinc-200">{text}</pre>;
}
function ErrorBox({ text }: { text: string | null }) {
  if (!text) return null;
  return <p role="alert" className="mt-3 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">{text}</p>;
}

// ---------- Subnet Calculator (IPv4) ----------

function ipToInt(ip: string): number | null {
  const parts = ip.trim().split(".");
  if (parts.length !== 4) return null;
  let n = 0;
  for (const p of parts) {
    if (!/^\d{1,3}$/.test(p) || Number(p) > 255) return null;
    n = n * 256 + Number(p);
  }
  return n;
}

const intToIp = (n: number) => [24, 16, 8, 0].map((s) => Math.floor(n / 2 ** s) % 256).join(".");

function SubnetTool() {
  const [v, setV] = useState("192.168.1.0/24");
  const [out, setOut] = useState("");
  const [err, setErr] = useState<string | null>(null);

  function run(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr(null);
    setOut("");
    const [ipPart, prefPart = ""] = v.trim().split("/");
    const ip = ipToInt(ipPart);
    const prefix = Number(prefPart);
    if (ip === null || !/^\d{1,2}$/.test(prefPart) || prefix > 32) {
      setErr("Format harus IPv4/prefix, contoh 192.168.1.0/24");
      return;
    }
    const size = 2 ** (32 - prefix);
    const network = Math.floor(ip / size) * size;
    const broadcast = network + size - 1;
    const point = prefix >= 31;
    const usable = point ? size : Math.max(size - 2, 0);
    setOut([
      `Network         : ${intToIp(network)}/${prefix}`,
      `Subnet mask     : ${intToIp(2 ** 32 - size)}`,
      `Broadcast       : ${intToIp(broadcast)}`,
      `Host pertama    : ${intToIp(point ? network : network + 1)}`,
      `Host terakhir   : ${intToIp(point ? broadcast : broadcast - 1)}`,
      `Jumlah host     : ${usable.toLocaleString("id-ID")}`,
    ].join("\n"));
  }

  return (
    <form onSubmit={run} className="space-y-3">
      <div>
        <Label htmlFor="cidr">IPv4 / prefix</Label>
        <input id="cidr" className={`${field} font-mono`} value={v} onChange={(e) => setV(e.target.value)} />
      </div>
      <button className={primary}>Hitung</button>
      <ErrorBox text={err} />
      <Output text={out} />
    </form>
  );
}

// ---------- URL Encoder/Decoder ----------

function UrlCodecTool() {
  const [v, setV] = useState("");
  const [out, setOut] = useState("");
  const [err, setErr] = useState<string | null>(null);

  function encode() {
    setErr(null);
    setOut(encodeURIComponent(v));
  }
  function decode() {
    setErr(null);
    try {
      setOut(decodeURIComponent(v));
    } catch {
      setOut("");
      setErr("Input berisi escape % yang tidak valid.");
    }
  }

  return (
    <div className="space-y-3">
      <div>
        <Label htmlFor="uc">Input</Label>
        <textarea id="uc" className={`${field} min-h-[110px] font-mono`} value={v} onChange={(e) => setV(e.target.value)} />
      </div>
      <div className="flex gap-2">
        <button className={primary} onClick={encode}>Encode</button>
        <button className="rounded-lg border border-white/10 px-4 py-2 text-sm hover:bg-white/5" onClick={decode}>Decode</button>
      </div>
      <ErrorBox text={err} />
      <Output text={out} />
    </div>
  );
}

// ---------- Hex Encoder/Decoder ----------

function HexTool() {
  const [v, setV] = useState("");
  const [out, setOut] = useState("");
  const [err, setErr] = useState<string | null>(null);

  function encode() {
    setErr(null);
    const bytes = new TextEncoder().encode(v);
    setOut(Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join(" "));
  }
  function decode() {
    setErr(null);
    setOut("");
    const h = v.replace(/[\s:]/g, "");
    if (!/^[0-9a-fA-F]*$/.test(h) || h.length % 2 !== 0) {
      setErr("Hex harus berisi karakter 0-9 dan a-f dengan jumlah digit genap.");
      return;
    }
    const bytes = Uint8Array.from({ length: h.length / 2 }, (_, i) => parseInt(h.slice(i * 2, i * 2 + 2), 16));
    try {
      setOut(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    } catch {
      setErr("Hasil bukan teks UTF-8 yang valid.");
    }
  }

  return (
    <div className="space-y-3">
      <div>
        <Label htmlFor="hx">Input</Label>
        <textarea id="hx" className={`${field} min-h-[110px] font-mono`} value={v} onChange={(e) => setV(e.target.value)} placeholder="Teks, atau hex seperti 48 65 6c 6c 6f" />
      </div>
      <div className="flex gap-2">
        <button className={primary} onClick={encode}>Teks → Hex</button>
        <button className="rounded-lg border border-white/10 px-4 py-2 text-sm hover:bg-white/5" onClick={decode}>Hex → Teks</button>
      </div>
      <ErrorBox text={err} />
      <Output text={out} />
    </div>
  );
}

// ---------- UUID Generator ----------

function UuidTool() {
  const [count, setCount] = useState(5);
  const [out, setOut] = useState("");
  const [err, setErr] = useState<string | null>(null);

  function gen() {
    setErr(null);
    if (typeof crypto === "undefined" || typeof crypto.randomUUID !== "function") {
      setOut("");
      setErr("Browser ini tidak mendukung crypto.randomUUID. Buka lewat HTTPS.");
      return;
    }
    setOut(Array.from({ length: count }, () => crypto.randomUUID()).join("\n"));
  }

  return (
    <div className="space-y-3">
      <div>
        <Label htmlFor="cnt">Jumlah: {count}</Label>
        <input id="cnt" type="range" min={1} max={50} value={count} onChange={(e) => setCount(Number(e.target.value))} className="w-full accent-crimson" />
      </div>
      <button className={primary} onClick={gen}>Buat UUID</button>
      <ErrorBox text={err} />
      <Output text={out} />
    </div>
  );
}

// ---------- Regex Tester ----------

function RegexTool() {
  const [pattern, setPattern] = useState("");
  const [flags, setFlags] = useState("g");
  const [text, setText] = useState("");
  const [out, setOut] = useState("");
  const [err, setErr] = useState<string | null>(null);

  function run() {
    setErr(null);
    setOut("");
    if (!pattern) {
      setErr("Pola regex kosong.");
      return;
    }
    if (text.length > 5000) {
      setErr("Teks maksimal 5000 karakter.");
      return;
    }
    const safeFlags = flags.replace(/[^gimsu]/g, "");
    const re = new RegExp(pattern, safeFlags.includes("g") ? safeFlags : safeFlags + "g");
    let matches: RegExpMatchArray[];
    try {
      matches = [...text.matchAll(re)];
    } catch (x) {
      setErr(`Regex tidak valid: ${(x as Error).message}`);
      return;
    }
    if (!matches.length) {
      setOut("Tidak ada kecocokan.");
      return;
    }
    const lines = matches.slice(0, 200).map((m, i) => {
      const groups = m.slice(1).map((g) => g ?? "(kosong)");
      return `#${i + 1} [${m.index ?? -1}] "${m[0]}"${groups.length ? "  grup: " + groups.join(" | ") : ""}`;
    });
    setOut(`Jumlah kecocokan: ${matches.length}\n\n${lines.join("\n")}`);
  }

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-[1fr_120px]">
        <div>
          <Label htmlFor="rx">Pola</Label>
          <input id="rx" className={`${field} font-mono`} value={pattern} onChange={(e) => setPattern(e.target.value)} placeholder="[a-z0-9._-]+@[a-z]+\.[a-z]{2,}" />
        </div>
        <div>
          <Label htmlFor="rf">Flags</Label>
          <input id="rf" className={`${field} font-mono`} value={flags} onChange={(e) => setFlags(e.target.value)} placeholder="gi" />
        </div>
      </div>
      <div>
        <Label htmlFor="rt">Teks</Label>
        <textarea id="rt" className={`${field} min-h-[120px] font-mono`} value={text} onChange={(e) => setText(e.target.value)} />
      </div>
      <button className={primary} onClick={run}>Uji</button>
      <ErrorBox text={err} />
      <Output text={out} />
    </div>
  );
}

// ---------- Text Diff ----------

function DiffTool() {
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [out, setOut] = useState("");
  const [err, setErr] = useState<string | null>(null);

  function run() {
    setErr(null);
    setOut("");
    const A = a.split("\n");
    const B = b.split("\n");
    if (A.length > 500 || B.length > 500) {
      setErr("Maksimal 500 baris per teks.");
      return;
    }
    const n = A.length;
    const m = B.length;
    const dp: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
    for (let i = n - 1; i >= 0; i--) {
      for (let j = m - 1; j >= 0; j--) {
        dp[i][j] = A[i] === B[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
    const lines: string[] = [];
    let i = 0;
    let j = 0;
    while (i < n && j < m) {
      if (A[i] === B[j]) {
        lines.push(`  ${A[i]}`);
        i++;
        j++;
      } else if (dp[i + 1][j] >= dp[i][j + 1]) {
        lines.push(`- ${A[i]}`);
        i++;
      } else {
        lines.push(`+ ${B[j]}`);
        j++;
      }
    }
    while (i < n) lines.push(`- ${A[i++]}`);
    while (j < m) lines.push(`+ ${B[j++]}`);
    const added = lines.filter((l) => l.startsWith("+ ")).length;
    const removed = lines.filter((l) => l.startsWith("- ")).length;
    setOut(`Ditambahkan: ${added}   Dihapus: ${removed}\n\n${lines.join("\n")}`);
  }

  return (
    <div className="space-y-3">
      <div className="grid gap-3 md:grid-cols-2">
        <div>
          <Label htmlFor="da">Teks A (lama)</Label>
          <textarea id="da" className={`${field} min-h-[140px] font-mono`} value={a} onChange={(e) => setA(e.target.value)} />
        </div>
        <div>
          <Label htmlFor="db">Teks B (baru)</Label>
          <textarea id="db" className={`${field} min-h-[140px] font-mono`} value={b} onChange={(e) => setB(e.target.value)} />
        </div>
      </div>
      <button className={primary} onClick={run}>Bandingkan</button>
      <ErrorBox text={err} />
      <Output text={out} />
    </div>
  );
}

export const EXTRA: Record<string, () => ReactElement> = {
  subnet: SubnetTool,
  urlcodec: UrlCodecTool,
  hexcodec: HexTool,
  uuid: UuidTool,
  regex: RegexTool,
  diff: DiffTool,
};

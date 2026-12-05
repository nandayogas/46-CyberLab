"use client";

import { useState, type FormEvent, type ReactElement, type ReactNode } from "react";

const field = "w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm outline-none transition focus:border-crimson/60";
const primary = "rounded-lg bg-gradient-to-r from-crimson to-red-800 px-4 py-2 text-sm font-semibold transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60";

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

const enc = new TextEncoder();
const dec = new TextDecoder();
const bs = (u: Uint8Array) => u as BufferSource;
const toB64 = (bytes: Uint8Array) => {
  let s = "";
  bytes.forEach((b) => (s += String.fromCharCode(b)));
  return btoa(s);
};
const fromB64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const hex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

function DnsTool() {
  const [domain, setDomain] = useState("");
  const [type, setType] = useState("A");
  const [out, setOut] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr(null);
    setOut("");
    const d = domain.trim().toLowerCase().replace(/^https?:\/\//, "").split("/")[0];
    if (!/^(?=.{1,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(d)) {
      setErr("Nama domain tidak valid. Contoh: example.com");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`https://dns.google/resolve?name=${encodeURIComponent(d)}&type=${type}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const j = (await res.json()) as { Status: number; Answer?: { name: string; TTL: number; data: string }[] };
      if (j.Status === 3) {
        setOut("Domain tidak ditemukan (NXDOMAIN).");
        return;
      }
      const ans = j.Answer ?? [];
      setOut(ans.length ? ans.map((a) => `${a.name}  TTL ${a.TTL}  ${a.data}`).join("\n") : `Tidak ada record ${type} untuk ${d}.`);
    } catch (x) {
      setErr(`Gagal mengambil data DNS: ${(x as Error).message}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={run} className="space-y-3">
      <div>
        <Label htmlFor="dom">Domain</Label>
        <input id="dom" className={field} value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="example.com" />
      </div>
      <div>
        <Label htmlFor="typ">Tipe record</Label>
        <select id="typ" className={field} value={type} onChange={(e) => setType(e.target.value)}>
          {["A", "AAAA", "MX", "TXT", "NS"].map((t) => <option key={t}>{t}</option>)}
        </select>
      </div>
      <button className={primary} disabled={busy}>{busy ? "Mengambil…" : "Lookup"}</button>
      <ErrorBox text={err} />
      <Output text={out} />
    </form>
  );
}

function UrlTool() {
  const [v, setV] = useState("");
  const [out, setOut] = useState("");
  const [err, setErr] = useState<string | null>(null);

  function run(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr(null);
    let u: URL;
    try {
      u = new URL(v.trim());
    } catch {
      setOut("");
      setErr("URL tidak valid. Contoh: https://contoh.com/path?x=1");
      return;
    }
    const flags: string[] = [];
    if (u.protocol !== "https:") flags.push("Tidak memakai HTTPS");
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(u.hostname)) flags.push("Host berupa alamat IP");
    if (u.hostname.includes("xn--")) flags.push("Host memakai punycode (bisa meniru domain lain)");
    if (u.username || u.password) flags.push("URL memuat kredensial (user:pass@)");
    if (u.hostname.split(".").length > 4) flags.push("Subdomain sangat banyak");
    if (v.trim().length > 200) flags.push("URL sangat panjang");
    const query = [...u.searchParams].map(([k, val]) => `${k}=${val}`).join(" & ") || "(kosong)";
    setOut([
      `Protokol : ${u.protocol}`,
      `Host     : ${u.hostname}`,
      `Port     : ${u.port || "(default)"}`,
      `Path     : ${u.pathname}`,
      `Query    : ${query}`,
      `Fragment : ${u.hash || "(kosong)"}`,
      "",
      flags.length ? "Peringatan:" : "Tidak ada pola mencurigakan dari pemeriksaan ini.",
      ...flags.map((f) => `- ${f}`),
    ].join("\n"));
  }

  return (
    <form onSubmit={run} className="space-y-3">
      <div>
        <Label htmlFor="url">URL</Label>
        <input id="url" className={field} value={v} onChange={(e) => setV(e.target.value)} placeholder="https://contoh.com/login?next=/" />
      </div>
      <button className={primary}>Analisis</button>
      <p className="text-xs text-zinc-500">Analisis hanya membaca teks URL. URL tidak dibuka.</p>
      <ErrorBox text={err} />
      <Output text={out} />
    </form>
  );
}

function Base64Tool() {
  const [v, setV] = useState("");
  const [out, setOut] = useState("");
  const [err, setErr] = useState<string | null>(null);

  function encode() {
    setErr(null);
    setOut(toB64(enc.encode(v)));
  }
  function decode() {
    setErr(null);
    try {
      setOut(new TextDecoder("utf-8", { fatal: true }).decode(fromB64(v.replace(/\s/g, ""))));
    } catch {
      setOut("");
      setErr("Input bukan Base64 UTF-8 yang valid.");
    }
  }

  return (
    <div className="space-y-3">
      <div>
        <Label htmlFor="b64">Input</Label>
        <textarea id="b64" className={`${field} min-h-[110px] font-mono`} value={v} onChange={(e) => setV(e.target.value)} />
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

function HashTool() {
  const [v, setV] = useState("");
  const [out, setOut] = useState("");
  const [busy, setBusy] = useState(false);

  async function run() {
    setBusy(true);
    try {
      const data = bs(enc.encode(v));
      const rows: string[] = [];
      for (const algo of ["SHA-1", "SHA-256", "SHA-384", "SHA-512"]) {
        rows.push(`${algo.padEnd(8)} ${hex(await crypto.subtle.digest(algo, data))}`);
      }
      setOut(rows.join("\n"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <div>
        <Label htmlFor="hin">Teks (UTF-8)</Label>
        <textarea id="hin" className={`${field} min-h-[110px]`} value={v} onChange={(e) => setV(e.target.value)} />
      </div>
      <button className={primary} onClick={run} disabled={busy}>Hitung hash</button>
      <Output text={out} />
    </div>
  );
}

function HashIdTool() {
  const [v, setV] = useState("");
  const [out, setOut] = useState("");

  function run() {
    const s = v.trim();
    if (!s) {
      setOut("Masukkan nilai hash.");
      return;
    }
    let c: string[] = [];
    if (/^[a-fA-F0-9]+$/.test(s)) {
      const map: Record<number, string[]> = {
        32: ["MD5", "NTLM"], 40: ["SHA-1", "RIPEMD-160"], 56: ["SHA-224"],
        64: ["SHA-256", "BLAKE2s"], 96: ["SHA-384"], 128: ["SHA-512", "BLAKE2b"],
      };
      c = map[s.length] ?? [];
    } else if (/^\$2[aby]\$/.test(s)) c = ["bcrypt"];
    else if (/^\$argon2/.test(s)) c = ["Argon2"];
    else if (/^\$6\$/.test(s)) c = ["SHA-512 crypt"];
    setOut(c.length ? `Kemungkinan: ${c.join(", ")}\nPanjang: ${s.length}\nCatatan: identifikasi berdasarkan pola, bisa keliru.` : `Format tidak dikenali.\nPanjang: ${s.length}`);
  }

  return (
    <div className="space-y-3">
      <div>
        <Label htmlFor="hid">Nilai hash</Label>
        <input id="hid" className={`${field} font-mono`} value={v} onChange={(e) => setV(e.target.value)} />
      </div>
      <button className={primary} onClick={run}>Identifikasi</button>
      <Output text={out} />
    </div>
  );
}

async function deriveKey(pass: string, salt: Uint8Array) {
  const base = await crypto.subtle.importKey("raw", bs(enc.encode(pass)), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: bs(salt), iterations: 150000, hash: "SHA-256" },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

function AesTool() {
  const [mode, setMode] = useState<"encrypt" | "decrypt">("encrypt");
  const [pass, setPass] = useState("");
  const [text, setText] = useState("");
  const [out, setOut] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function run() {
    setErr(null);
    setOut("");
    if (pass.length < 8) {
      setErr("Passphrase minimal 8 karakter.");
      return;
    }
    setBusy(true);
    try {
      if (mode === "encrypt") {
        const salt = crypto.getRandomValues(new Uint8Array(16));
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const key = await deriveKey(pass, salt);
        const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: bs(iv) }, key, bs(enc.encode(text))));
        const packed = new Uint8Array(salt.length + iv.length + ct.length);
        packed.set(salt, 0);
        packed.set(iv, salt.length);
        packed.set(ct, salt.length + iv.length);
        setOut(toB64(packed));
      } else {
        const packed = fromB64(text.trim());
        if (packed.length < 29) throw new Error("data terlalu pendek");
        const salt = packed.slice(0, 16);
        const iv = packed.slice(16, 28);
        const ct = packed.slice(28);
        const key = await deriveKey(pass, salt);
        setOut(dec.decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: bs(iv) }, key, bs(ct))));
      }
    } catch {
      setErr(mode === "decrypt" ? "Dekripsi gagal. Periksa passphrase dan data." : "Enkripsi gagal.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        {(["encrypt", "decrypt"] as const).map((m) => (
          <button key={m} onClick={() => setMode(m)}
            className={`rounded-lg px-3 py-1.5 text-xs ${mode === m ? "bg-crimson text-white" : "border border-white/10 text-zinc-400"}`}>
            {m === "encrypt" ? "Enkripsi" : "Dekripsi"}
          </button>
        ))}
      </div>
      <div>
        <Label htmlFor="pp">Passphrase</Label>
        <input id="pp" type="password" className={field} value={pass} onChange={(e) => setPass(e.target.value)} />
      </div>
      <div>
        <Label htmlFor="at">{mode === "encrypt" ? "Teks" : "Data (Base64)"}</Label>
        <textarea id="at" className={`${field} min-h-[100px] font-mono`} value={text} onChange={(e) => setText(e.target.value)} />
      </div>
      <button className={primary} onClick={run} disabled={busy}>{busy ? "Memproses…" : "Jalankan"}</button>
      <p className="text-xs text-zinc-500">Hasil enkripsi berisi salt dan IV. Passphrase tidak disimpan di mana pun.</p>
      <ErrorBox text={err} />
      <Output text={out} />
    </div>
  );
}

const COMMON = ["password", "123456", "12345678", "qwerty", "admin", "letmein", "iloveyou", "111111", "abc123", "password1", "welcome", "monkey", "dragon", "passw0rd", "1234567890"];

function analyzePassword(p: string) {
  let pool = 0;
  if (/[a-z]/.test(p)) pool += 26;
  if (/[A-Z]/.test(p)) pool += 26;
  if (/\d/.test(p)) pool += 10;
  if (/[^A-Za-z0-9]/.test(p)) pool += 33;
  const entropy = p.length * Math.log2(Math.max(pool, 1));
  const issues: string[] = [];
  if (p.length < 12) issues.push("Panjang kurang dari 12 karakter");
  if (COMMON.includes(p.toLowerCase())) issues.push("Termasuk daftar password umum");
  if (/(.)\1{2,}/.test(p)) issues.push("Mengandung karakter berulang");
  if (/(012|123|234|345|456|567|678|789|abc|bcd|cde|qwe|asd)/i.test(p)) issues.push("Mengandung pola berurutan");
  const level = entropy < 40 ? "Lemah" : entropy < 60 ? "Sedang" : entropy < 80 ? "Kuat" : "Sangat kuat";
  return { pool, entropy, level, issues };
}

function PwCheckTool() {
  const [p, setP] = useState("");
  const r = p ? analyzePassword(p) : null;
  return (
    <div className="space-y-3">
      <div>
        <Label htmlFor="pw">Password</Label>
        <input id="pw" type="password" className={field} value={p} onChange={(e) => setP(e.target.value)} />
      </div>
      <p className="text-xs text-zinc-500">Diproses lokal. Password tidak dikirim ke mana pun. Daftar password umum di sini kecil, bukan daftar kebocoran.</p>
      {r && (
        <Output text={`Ukuran karakter : ${r.pool}\nEntropi        : ${r.entropy.toFixed(1)} bit\nPenilaian      : ${r.level}\n${r.issues.length ? "Masalah:\n" + r.issues.map((i) => "- " + i).join("\n") : "Tidak ada masalah dari pemeriksaan ini."}`} />
      )}
    </div>
  );
}

const SETS = { lower: "abcdefghijkmnopqrstuvwxyz", upper: "ABCDEFGHJKLMNPQRSTUVWXYZ", digit: "23456789", symbol: "!@#$%^&*-_=+?" };

function randInt(max: number) {
  const limit = Math.floor(0x100000000 / max) * max;
  const b = new Uint32Array(1);
  let x: number;
  do {
    crypto.getRandomValues(b);
    x = b[0];
  } while (x >= limit);
  return x % max;
}

function PwGenTool() {
  const [len, setLen] = useState(20);
  const [sym, setSym] = useState(true);
  const [out, setOut] = useState("");
  const [copied, setCopied] = useState(false);

  function gen() {
    const pool = SETS.lower + SETS.upper + SETS.digit + (sym ? SETS.symbol : "");
    let s = "";
    for (let i = 0; i < len; i++) s += pool[randInt(pool.length)];
    setOut(s);
    setCopied(false);
  }

  async function copy() {
    if (!out) return;
    await navigator.clipboard.writeText(out);
    setCopied(true);
  }

  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor="len">Panjang: {len}</Label>
        <input id="len" type="range" min={8} max={64} value={len} onChange={(e) => setLen(Number(e.target.value))} className="w-full accent-crimson" />
      </div>
      <label className="flex items-center gap-2 text-sm text-zinc-300">
        <input type="checkbox" checked={sym} onChange={(e) => setSym(e.target.checked)} className="accent-crimson" />
        Sertakan simbol
      </label>
      <div className="flex gap-2">
        <button className={primary} onClick={gen}>Buat password</button>
        {out && <button className="rounded-lg border border-white/10 px-4 py-2 text-sm hover:bg-white/5" onClick={copy}>{copied ? "Tersalin" : "Salin"}</button>}
      </div>
      <Output text={out} />
    </div>
  );
}

function FileHashTool() {
  const [info, setInfo] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onFile(f: File | undefined) {
    setErr(null);
    setInfo("");
    if (!f) return;
    if (f.size > 500 * 1024 * 1024) {
      setErr("File lebih dari 500 MB. Batas ini mencegah browser kehabisan memori.");
      return;
    }
    setBusy(true);
    try {
      const digest = await crypto.subtle.digest("SHA-256", await f.arrayBuffer());
      setInfo(`Nama    : ${f.name}\nUkuran  : ${f.size} byte\nTipe    : ${f.type || "(tidak diketahui)"}\nDiubah  : ${new Date(f.lastModified).toLocaleString("id-ID")}\nSHA-256 : ${hex(digest)}`);
    } catch {
      setErr("Gagal membaca file.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <input type="file" disabled={busy} onChange={(e) => onFile(e.target.files?.[0])}
        className="block w-full text-sm text-zinc-400 file:mr-3 file:rounded-lg file:border-0 file:bg-crimson/80 file:px-3 file:py-2 file:text-white" />
      <p className="text-xs text-zinc-500">File dibaca di browser dan tidak diunggah ke server.</p>
      <ErrorBox text={err} />
      <Output text={info} />
    </div>
  );
}

const b64urlDecode = (s: string) => {
  let t = s.replace(/-/g, "+").replace(/_/g, "/");
  while (t.length % 4) t += "=";
  return dec.decode(fromB64(t));
};

function JwtTool() {
  const [v, setV] = useState("");
  const [out, setOut] = useState("");
  const [err, setErr] = useState<string | null>(null);

  function run() {
    setErr(null);
    setOut("");
    const parts = v.trim().split(".");
    if (parts.length !== 3) {
      setErr("Format JWT harus tiga bagian dipisah titik.");
      return;
    }
    try {
      const header = JSON.parse(b64urlDecode(parts[0])) as Record<string, unknown>;
      const payload = JSON.parse(b64urlDecode(parts[1])) as Record<string, unknown>;
      const lines = [`HEADER\n${JSON.stringify(header, null, 2)}`, `PAYLOAD\n${JSON.stringify(payload, null, 2)}`];
      if (typeof payload.exp === "number") {
        const exp = new Date(payload.exp * 1000);
        lines.push(`Kadaluarsa: ${exp.toLocaleString("id-ID")}${exp.getTime() < Date.now() ? " (sudah lewat)" : ""}`);
      }
      lines.push("Tanda tangan: TIDAK diverifikasi.");
      setOut(lines.join("\n\n"));
    } catch {
      setErr("Header atau payload bukan JSON yang valid.");
    }
  }

  return (
    <div className="space-y-3">
      <div>
        <Label htmlFor="jwt">Token</Label>
        <textarea id="jwt" className={`${field} min-h-[100px] font-mono`} value={v} onChange={(e) => setV(e.target.value)} placeholder="eyJhbGciOi..." />
      </div>
      <button className={primary} onClick={run}>Decode</button>
      <ErrorBox text={err} />
      <Output text={out} />
    </div>
  );
}

function JsonTool() {
  const [v, setV] = useState("");
  const [out, setOut] = useState("");
  const [err, setErr] = useState<string | null>(null);

  function run() {
    setErr(null);
    setOut("");
    try {
      setOut(JSON.stringify(JSON.parse(v), null, 2));
    } catch (x) {
      setErr(`JSON tidak valid: ${(x as Error).message}`);
    }
  }

  return (
    <div className="space-y-3">
      <textarea className={`${field} min-h-[140px] font-mono`} value={v} onChange={(e) => setV(e.target.value)} placeholder='{"contoh": true}' />
      <button className={primary} onClick={run}>Validasi & rapikan</button>
      <ErrorBox text={err} />
      <Output text={out} />
    </div>
  );
}

function TimeTool() {
  const [v, setV] = useState("");
  const [out, setOut] = useState("");
  const [err, setErr] = useState<string | null>(null);

  function convert(input: string) {
    setErr(null);
    const s = input.trim();
    let d: Date | null = null;
    if (/^-?\d+(\.\d+)?$/.test(s)) {
      const n = Number(s);
      d = new Date(Math.abs(n) > 1e12 ? n : n * 1000);
    } else {
      const t = Date.parse(s);
      if (!Number.isNaN(t)) d = new Date(t);
    }
    if (!d || Number.isNaN(d.getTime())) {
      setOut("");
      setErr("Masukkan timestamp Unix atau tanggal ISO, contoh 2026-01-01T00:00:00Z.");
      return;
    }
    setOut(`ISO (UTC)  : ${d.toISOString()}\nLokal      : ${d.toLocaleString("id-ID")}\nUnix detik : ${Math.floor(d.getTime() / 1000)}\nUnix ms    : ${d.getTime()}`);
  }

  return (
    <div className="space-y-3">
      <input className={field} value={v} onChange={(e) => setV(e.target.value)} placeholder="1767225600 atau 2026-01-01T00:00:00Z" />
      <div className="flex gap-2">
        <button className={primary} onClick={() => convert(v)}>Konversi</button>
        <button className="rounded-lg border border-white/10 px-4 py-2 text-sm hover:bg-white/5" onClick={() => { const n = String(Math.floor(Date.now() / 1000)); setV(n); convert(n); }}>Sekarang</button>
      </div>
      <ErrorBox text={err} />
      <Output text={out} />
    </div>
  );
}

export const IMPL: Record<string, () => ReactElement> = {
  dns: DnsTool,
  url: UrlTool,
  base64: Base64Tool,
  hashgen: HashTool,
  hashid: HashIdTool,
  aes: AesTool,
  pwcheck: PwCheckTool,
  pwgen: PwGenTool,
  filehash: FileHashTool,
  jwt: JwtTool,
  json: JsonTool,
  time: TimeTool,
};

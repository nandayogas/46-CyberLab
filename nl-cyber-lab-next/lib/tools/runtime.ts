// Klien untuk runtime sandbox di backend NestJS. Backend memuat kode dari Firestore sendiri,
// jadi klien hanya mengirim id tool, input (stdin), dan ID token pengguna.
export type RunResult = {
  stdout: string;
  stderr: string;
  exitCode: number;
  timedOut: boolean;
  truncated: boolean;
  durationMs: number;
};

const BACKEND_URL = (process.env.NEXT_PUBLIC_BACKEND_URL ?? "").replace(/\/+$/, "");

export const RUNTIME_CONFIGURED = BACKEND_URL.length > 0;

export async function runCustomTool(id: string, input: string, idToken: string): Promise<RunResult> {
  if (!RUNTIME_CONFIGURED) {
    throw new Error("Runtime belum dikonfigurasi. Atur NEXT_PUBLIC_BACKEND_URL lalu deploy ulang.");
  }
  let res: Response;
  try {
    res = await fetch(`${BACKEND_URL}/tools/${encodeURIComponent(id)}/run`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
      body: JSON.stringify({ input }),
    });
  } catch {
    throw new Error("Tidak dapat menghubungi server runtime. Periksa koneksi atau status backend.");
  }
  const body = (await res.json().catch(() => ({}))) as { message?: string | string[] };
  if (!res.ok) {
    const msg = Array.isArray(body.message) ? body.message.join(", ") : body.message;
    throw new Error(msg ?? `Gagal menjalankan tool (HTTP ${res.status}).`);
  }
  return body as RunResult;
}

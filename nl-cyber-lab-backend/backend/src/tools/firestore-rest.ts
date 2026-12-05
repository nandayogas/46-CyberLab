// Membaca dokumen Firestore lewat REST memakai ID token pengguna. Aturan keamanan Firestore
// (isActive) tetap berlaku, jadi backend tidak memerlukan service account.

export class UpstreamError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
    this.name = "UpstreamError";
  }
}

type FsValue = {
  stringValue?: string;
  booleanValue?: boolean;
  integerValue?: string;
  doubleValue?: number;
  timestampValue?: string;
  nullValue?: string;
  mapValue?: { fields?: Record<string, FsValue> };
  arrayValue?: { values?: FsValue[] };
};

export function decodeFsValue(v: FsValue): unknown {
  if (v.stringValue !== undefined) return v.stringValue;
  if (v.booleanValue !== undefined) return v.booleanValue;
  if (v.integerValue !== undefined) return Number(v.integerValue);
  if (v.doubleValue !== undefined) return v.doubleValue;
  if (v.timestampValue !== undefined) return v.timestampValue;
  if (v.nullValue !== undefined) return null;
  if (v.mapValue) return decodeFsFields(v.mapValue.fields);
  if (v.arrayValue) return (v.arrayValue.values ?? []).map(decodeFsValue);
  return undefined;
}

export function decodeFsFields(fields?: Record<string, FsValue>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(fields ?? {})) out[k] = decodeFsValue(v);
  return out;
}

// Mengembalikan null jika dokumen tidak ada. Melempar UpstreamError(403) jika aturan menolak.
export async function fetchCustomToolDoc(
  projectId: string,
  toolId: string,
  idToken: string,
  timeoutMs = 8000
): Promise<Record<string, unknown> | null> {
  const url =
    `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}` +
    `/databases/(default)/documents/customTools/${encodeURIComponent(toolId)}`;
  let res: Response;
  try {
    res = await fetch(url, {
      headers: { Authorization: `Bearer ${idToken}` },
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch {
    throw new UpstreamError(503, "Firestore tidak dapat dihubungi.");
  }
  if (res.status === 404) return null;
  if (res.status === 401 || res.status === 403) throw new UpstreamError(403, "Akses ditolak.");
  if (!res.ok) throw new UpstreamError(503, `Firestore mengembalikan HTTP ${res.status}.`);
  const json = (await res.json()) as { fields?: Record<string, FsValue> };
  return decodeFsFields(json.fields);
}

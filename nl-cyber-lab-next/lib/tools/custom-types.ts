import { CATEGORIES, type Category } from "./registry";

// Bahasa yang didukung. Id ini harus sama dengan SANDBOX_LANGUAGES di backend.
export const LANGUAGES = {
  python: { label: "Python 3.12", ext: ".py", hint: "Input pengguna dikirim lewat stdin. Contoh: print(input())" },
  javascript: { label: "JavaScript (Node.js 22)", ext: ".js", hint: "Input pengguna dikirim lewat stdin (process.stdin)." },
  bash: { label: "Shell (sh)", ext: ".sh", hint: "Dijalankan dengan sh di Alpine. Input lewat stdin (cat, read)." },
  ruby: { label: "Ruby 3.3", ext: ".rb", hint: "Input pengguna dikirim lewat stdin (STDIN.read)." },
} as const;

export type LanguageId = keyof typeof LANGUAGES;
export const LANGUAGE_IDS = Object.keys(LANGUAGES) as LanguageId[];

export const isLanguageId = (v: unknown): v is LanguageId =>
  typeof v === "string" && (LANGUAGE_IDS as string[]).includes(v);

export const isCategory = (v: unknown): v is Category =>
  typeof v === "string" && Object.prototype.hasOwnProperty.call(CATEGORIES, v);

export const CUSTOM_COLLECTION = "customTools";
export const MAX_NAME = 80;
export const MAX_DESC = 300;
// Batas ini juga dijaga di Firestore Rules dan backend. Dokumen Firestore dibatasi 1 MiB.
export const MAX_SOURCE_CHARS = 200_000;
export const MAX_INPUT_CHARS = 20_000;

export type CustomMeta = {
  language: LanguageId;
  source: string;
  version: number;
};

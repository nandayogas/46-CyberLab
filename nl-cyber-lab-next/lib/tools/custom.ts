import { addDoc, collection, deleteDoc, doc, serverTimestamp, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { logActivity } from "@/lib/data";
import type { Category } from "./registry";
import {
  CUSTOM_COLLECTION, MAX_DESC, MAX_NAME, MAX_SOURCE_CHARS, isCategory, isLanguageId, type LanguageId,
} from "./custom-types";
import { ICON_OPTIONS } from "./icons";

export type CustomToolInput = {
  name: string;
  description: string;
  category: Category;
  icon: string;
  language: LanguageId;
  source: string;
  enabled: boolean;
};

type Actor = { uid: string; email: string | null | undefined };

// Validasi sisi klien. Firestore Rules dan backend memeriksa ulang aturan yang sama.
export function validateToolInput(i: CustomToolInput): string | null {
  const name = i.name.trim();
  if (!name) return "Nama tool wajib diisi.";
  if (name.length > MAX_NAME) return `Nama maksimal ${MAX_NAME} karakter.`;
  if (i.description.trim().length > MAX_DESC) return `Deskripsi maksimal ${MAX_DESC} karakter.`;
  if (!isCategory(i.category)) return "Kategori tidak valid.";
  if (!ICON_OPTIONS.some((o) => o.id === i.icon)) return "Ikon tidak valid.";
  if (!isLanguageId(i.language)) return "Bahasa pemrograman tidak valid.";
  if (!i.source.trim()) return "Source code wajib diisi.";
  if (i.source.length > MAX_SOURCE_CHARS) return `Source code maksimal ${MAX_SOURCE_CHARS.toLocaleString("id-ID")} karakter.`;
  return null;
}

function payload(i: CustomToolInput) {
  return {
    name: i.name.trim(),
    description: i.description.trim(),
    category: i.category,
    icon: i.icon,
    language: i.language,
    source: i.source,
    enabled: i.enabled,
  };
}

export async function createCustomTool(input: CustomToolInput, actor: Actor): Promise<string> {
  const err = validateToolInput(input);
  if (err) throw new Error(err);
  const ref = await addDoc(collection(db, CUSTOM_COLLECTION), {
    ...payload(input),
    version: 1,
    createdBy: actor.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  await logActivity(actor.uid, actor.email, "admin.tool.create", `${ref.id}:${input.name.trim()}`);
  return ref.id;
}

// Versi naik hanya jika kode atau bahasa berubah. Perubahan metadata saja tidak menaikkan versi.
export async function updateCustomTool(
  id: string,
  input: CustomToolInput,
  prev: { source: string; language: LanguageId; version: number },
  actor: Actor
): Promise<void> {
  const err = validateToolInput(input);
  if (err) throw new Error(err);
  const codeChanged = input.source !== prev.source || input.language !== prev.language;
  await updateDoc(doc(db, CUSTOM_COLLECTION, id), {
    ...payload(input),
    version: codeChanged ? prev.version + 1 : prev.version,
    updatedAt: serverTimestamp(),
  });
  await logActivity(actor.uid, actor.email, "admin.tool.update", `${id}:${codeChanged ? "code" : "metadata"}`);
}

export async function setCustomToolEnabled(id: string, enabled: boolean, actor: Actor): Promise<void> {
  await updateDoc(doc(db, CUSTOM_COLLECTION, id), { enabled, updatedAt: serverTimestamp() });
  await logActivity(actor.uid, actor.email, "admin.tool.update", `${id}:enabled=${enabled}`);
}

export async function deleteCustomTool(id: string, name: string, actor: Actor): Promise<void> {
  await deleteDoc(doc(db, CUSTOM_COLLECTION, id));
  await logActivity(actor.uid, actor.email, "admin.tool.delete", `${id}:${name}`);
}

import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "./firebase";

export type ToolOverride = { enabled?: boolean; name?: string; description?: string; category?: string };

// Mencatat aktivitas nyata ke Firestore. Hanya dipanggil dari aksi yang benar-benar terjadi.
export async function logActivity(uid: string, email: string | null | undefined, action: string, target: string) {
  await addDoc(collection(db, "activity"), {
    uid,
    email: email ?? null,
    action,
    target,
    at: serverTimestamp(),
  });
}

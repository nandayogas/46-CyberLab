import * as admin from "firebase-admin";

// Verifikasi ID token hanya membutuhkan projectId. Tidak perlu service account
// di server ini, sehingga kunci admin tidak perlu disimpan di repository.
export function firebaseAdmin(): typeof admin {
  if (!admin.apps.length) {
    const projectId = process.env.FIREBASE_PROJECT_ID;
    if (!projectId) throw new Error("FIREBASE_PROJECT_ID belum diatur");
    admin.initializeApp({ projectId });
  }
  return admin;
}

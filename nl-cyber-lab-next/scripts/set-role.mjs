// Dijalankan di komputer ADMIN, bukan di browser. Membutuhkan service account
// yang disimpan di luar repository dan tidak pernah di-commit.
//
// Pemakaian:
//   export GOOGLE_APPLICATION_CREDENTIALS=/path/ke/service-account.json
//   node scripts/set-role.mjs user@contoh.com admin
//   node scripts/set-role.mjs user@contoh.com user
//
// Setelah role diubah, user harus logout lalu login ulang agar token baru berisi claim terbaru.

import admin from "firebase-admin";
import { FieldValue } from "firebase-admin/firestore";

const [, , email, role] = process.argv;

if (!email || !["admin", "user"].includes(role)) {
  console.error("Pemakaian: node scripts/set-role.mjs <email> <admin|user>");
  process.exit(1);
}

admin.initializeApp({ credential: admin.credential.applicationDefault() });

const user = await admin.auth().getUserByEmail(email);
await admin.auth().setCustomUserClaims(user.uid, { admin: role === "admin" });
await admin.firestore().collection("users").doc(user.uid).set(
  { email, role, updatedAt: FieldValue.serverTimestamp() },
  { merge: true }
);

console.log(`OK: ${email} sekarang berperan sebagai ${role}.`);
console.log("User harus logout lalu login ulang agar perubahan berlaku.");
process.exit(0);

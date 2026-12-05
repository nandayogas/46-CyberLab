# NL CYBER LAB — Tahap 1 & 2

## 1. Persiapan Firebase (sekali saja)

1. Buka https://console.firebase.google.com lalu buat proyek baru.
2. **Build → Authentication → Get started**. Aktifkan **Email/Password**.
   Jangan aktifkan Google sign-in dulu (opsional, bisa ditambahkan nanti).
3. **Authentication → Settings → User actions**: matikan pendaftaran publik jika tersedia.
   Akun dibuat manual oleh admin lewat **Users → Add user**.
4. **Build → Firestore Database → Create database**, lalu salin isi `firestore.rules` ke tab **Rules** dan publish.
5. **Project settings → General → Your apps → Web app**. Salin nilai config ke `.env.local`.

## 2. Menjalankan lokal

```bash
cp .env.example .env.local   # lalu isi nilainya
npm install
npm run dev                  # buka http://localhost:3000
```

## 3. Menetapkan role admin

```bash
# Unduh service account dari Firebase: Project settings → Service accounts → Generate new private key.
# Simpan di luar folder proyek, lalu:
export GOOGLE_APPLICATION_CREDENTIALS=$HOME/keys/nl-cyber-lab-sa.json
npm run set-role -- admin@contoh.com admin
```

## 4. Catatan keamanan yang harus dipahami

- **Proteksi halaman di browser (`ProtectedRoute`) hanya untuk tampilan.** Data yang sebenarnya dilindungi adalah Firestore Rules dan Admin SDK di server. Halaman statis tetap bisa dibuka, tetapi datanya tidak bisa dibaca tanpa login.
- **MFA belum aktif.** Untuk MFA berbasis email/password, Firebase mensyaratkan Identity Platform, dan alur enrollment TOTP perlu dibangun sebagai halaman terpisah. Ini menjadi pekerjaan lanjutan di Tahap 2.
- **Google login belum dipasang.** Opsional sesuai spesifikasi.
- **Jangan commit** file `.env.local` atau service account JSON. `.gitignore` sudah mengecualikannya, tetapi tetap periksa sebelum `git push`.
- **Repository harus Private** sampai MFA dan proteksi server selesai.

## 5. Yang belum ada

- Halaman MFA enrollment dan challenge.
- Proteksi server-side (session cookie + Admin SDK di middleware).
- Tools keamanan dan backend NestJS (Tahap 3 ke atas).

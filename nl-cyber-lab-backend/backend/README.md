# NL CYBER LAB — Backend (Tahap 3)

## 1. Jalankan database dan Redis (Codespaces)
```bash
cd /workspaces/46-CyberLab/nl-cyber-lab-backend   # sesuaikan dengan lokasi folder
docker compose up -d
```

## 2. Siapkan backend
```bash
cd backend
cp .env.example .env        # isi FIREBASE_PROJECT_ID
npm install
npx prisma migrate dev --name init
npm run build
npm start
```

## 3. Uji
- `curl http://localhost:4000/health` → harus `"status":"ok"`
- `/me` dan `/admin/audit` membutuhkan header `Authorization: Bearer <ID token>`. Token diambil dari halaman dashboard setelah login.
- `/admin/audit` hanya bisa diakses akun dengan role admin, selain itu balasannya 403.

## Catatan keamanan
- Backend hanya memverifikasi token. Kunci service account tidak dipakai di sini.
- Port database dan Redis hanya terbuka di `127.0.0.1`.
- Jangan commit file `.env`.

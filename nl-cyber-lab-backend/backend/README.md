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

## 4. Runtime sandbox untuk tool buatan admin

Endpoint `POST /tools/:id/run` (header `Authorization: Bearer <ID token>`, body `{"input": "..."}`).
Kode diambil dari Firestore `customTools` memakai token pengguna, jadi aturan Firestore (`isActive`) tetap berlaku.
Setiap eksekusi berjalan di container Docker baru dengan:

- tanpa jaringan (`--network none`), filesystem root read-only, `/tmp` noexec
- user `nobody`, `--cap-drop ALL`, `no-new-privileges`
- memori 256 MB, CPU 0.5, 64 PID, batas timeout 10 detik, output maksimal 64 KB
- `--pull never`: image harus sudah ada

Langkah di server:

```bash
sh scripts/pull-sandbox-images.sh   # python, node, alpine (sh), ruby
docker info                          # Docker daemon harus berjalan
```

Catatan keamanan:
- Backend membutuhkan akses ke Docker (`/var/run/docker.sock`). Akses ini setara dengan hak root pada host.
  Jalankan backend dan sandbox di VM khusus, jangan di mesin yang juga menyimpan data lain.
- Jika backend berjalan di dalam container, folder sementara (`os.tmpdir()`) harus berada di path yang sama
  dengan host agar bind mount berfungsi.
- Pembatas per pengguna (`SANDBOX_RUNS_PER_MINUTE`) memakai Redis. Jika Redis mati, eksekusi ditolak.

Variabel opsional: `SANDBOX_TIMEOUT_MS`, `SANDBOX_MEMORY`, `SANDBOX_CPUS`, `SANDBOX_PIDS_LIMIT`,
`SANDBOX_MAX_CONCURRENT`, `SANDBOX_RUNS_PER_MINUTE` (lihat `.env.example`).

## Catatan keamanan
- Backend hanya memverifikasi token. Kunci service account tidak dipakai di sini.
- Port database dan Redis hanya terbuka di `127.0.0.1`.
- Jangan commit file `.env`.

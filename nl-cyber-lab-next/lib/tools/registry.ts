import type { CustomMeta } from "./custom-types";

export type Category =
  | "information"
  | "network"
  | "web"
  | "crypto"
  | "password"
  | "forensics"
  | "dev";

export const CATEGORIES: Record<Category, string> = {
  information: "Information Gathering",
  network: "Network Diagnostics",
  web: "Web Security",
  crypto: "Encryption & Encoding",
  password: "Password Security",
  forensics: "Digital Forensics",
  dev: "Developer Utilities",
};

export type ToolDef = {
  id: string;
  name: string;
  category: Category;
  description: string;
  docs: string;
  // false = tool butuh server; tidak ditampilkan sebagai berfungsi.
  available: boolean;
  unavailableReason?: string;
  // Nama ikon dari ICON_OPTIONS (lib/tools/icons.tsx). Kosong = ikon bawaan.
  icon?: string;
  // Hanya untuk tool buatan admin yang disimpan di Firestore (koleksi customTools).
  custom?: CustomMeta;
};

// Setiap tool yang available=true punya implementasi di components/tools/impl.tsx
// atau components/tools/extra.tsx dengan id yang sama.
export const TOOLS: ToolDef[] = [
  { id: "dns", name: "DNS Lookup", category: "information", available: true,
    description: "Cek record A, AAAA, MX, TXT, dan NS lewat DNS-over-HTTPS.",
    docs: "Mengirim permintaan ke dns.google. Hanya membaca data DNS publik. Butuh koneksi internet." },
  { id: "url", name: "URL Analyzer", category: "information", available: true,
    description: "Membedah struktur URL dan menandai pola yang mencurigakan.",
    docs: "Analisis lokal tanpa mengakses URL. Hasilnya indikasi awal, bukan vonis." },
  { id: "whois", name: "WHOIS", category: "information", available: false,
    description: "Informasi registrasi domain.",
    docs: "Memerlukan server karena protokol WHOIS tidak bisa diakses langsung dari browser.",
    unavailableReason: "Butuh server (WHOIS tidak bisa diakses dari browser)." },
  { id: "headers", name: "HTTP Security Headers", category: "web", available: false,
    description: "Memeriksa header keamanan HTTP sebuah situs.",
    docs: "Browser memblokir pembacaan header lintas-domain (CORS). Perlu proxy di server.",
    unavailableReason: "Butuh server (CORS memblokir pembacaan header dari browser)." },
  { id: "ssl", name: "SSL/TLS Checker", category: "network", available: false,
    description: "Memeriksa sertifikat dan konfigurasi TLS.",
    docs: "Memerlukan koneksi TLS langsung dari server.",
    unavailableReason: "Butuh server untuk membuka koneksi TLS." },
  { id: "ports", name: "Port Scanner", category: "network", available: false,
    description: "Memeriksa port terbuka pada target yang diizinkan.",
    docs: "Hanya untuk sistem milik sendiri atau yang sudah mendapat izin tertulis.",
    unavailableReason: "Butuh server dan validasi scope target." },
  { id: "subnet", name: "Subnet Calculator", category: "network", available: true,
    description: "Menghitung network, broadcast, host pertama dan terakhir, serta jumlah host dari IPv4/prefix.",
    docs: "Perhitungan murni di browser. Hanya IPv4." },
  { id: "hashgen", name: "Hash Generator", category: "crypto", available: true,
    description: "SHA-1, SHA-256, SHA-384, dan SHA-512 dari teks.",
    docs: "Menggunakan Web Crypto API di browser." },
  { id: "hashid", name: "Hash Identifier", category: "crypto", available: true,
    description: "Menebak jenis hash dari panjang dan format.",
    docs: "Berdasarkan pola panjang. Beberapa algoritma memakai panjang yang sama." },
  { id: "base64", name: "Base64", category: "crypto", available: true,
    description: "Encode dan decode Base64 dengan dukungan UTF-8.",
    docs: "Encoding, bukan enkripsi." },
  { id: "urlcodec", name: "URL Encoder/Decoder", category: "crypto", available: true,
    description: "Encode dan decode komponen URL (percent-encoding).",
    docs: "Encoding, bukan enkripsi. Diproses lokal." },
  { id: "hexcodec", name: "Hex Encoder/Decoder", category: "crypto", available: true,
    description: "Mengubah teks UTF-8 menjadi hex dan sebaliknya.",
    docs: "Encoding, bukan enkripsi. Diproses lokal." },
  { id: "aes", name: "AES Encryption Playground", category: "crypto", available: true,
    description: "Enkripsi dan dekripsi AES-256-GCM dengan passphrase.",
    docs: "Kunci diturunkan dari passphrase dengan PBKDF2 (150.000 iterasi). Passphrase tidak disimpan." },
  { id: "pwcheck", name: "Password Analyzer", category: "password", available: true,
    description: "Estimasi entropi dan kelemahan password.",
    docs: "Diproses lokal. Tidak mengirim password ke mana pun. Tidak memakai daftar kebocoran." },
  { id: "pwgen", name: "Password Generator", category: "password", available: true,
    description: "Membuat password acak dengan crypto.getRandomValues.",
    docs: "Pemilihan karakter tanpa bias modulo." },
  { id: "filehash", name: "File Hash", category: "forensics", available: true,
    description: "SHA-256 dan ukuran dari file yang dipilih.",
    docs: "File dibaca di browser dan tidak diunggah." },
  { id: "jwt", name: "JWT Decoder", category: "dev", available: true,
    description: "Membaca header dan payload JWT, serta masa berlaku.",
    docs: "Tanda tangan TIDAK diverifikasi." },
  { id: "json", name: "JSON Formatter", category: "dev", available: true,
    description: "Validasi dan rapikan JSON.",
    docs: "Diproses lokal." },
  { id: "time", name: "Unix Time Converter", category: "dev", available: true,
    description: "Konversi timestamp Unix dan tanggal ISO.",
    docs: "Diproses lokal dengan zona waktu perangkat." },
  { id: "uuid", name: "UUID Generator", category: "dev", available: true,
    description: "Membuat UUID v4 acak dengan crypto.randomUUID.",
    docs: "Dibuat di browser. Membutuhkan koneksi HTTPS (atau localhost)." },
  { id: "regex", name: "Regex Tester", category: "dev", available: true,
    description: "Menguji pola regular expression dan menampilkan kecocokan beserta grup.",
    docs: "Diproses lokal. Pola yang rumit bisa lambat pada teks panjang; teks dibatasi 5000 karakter." },
  { id: "diff", name: "Text Diff", category: "dev", available: true,
    description: "Membandingkan dua teks baris demi baris.",
    docs: "Diproses lokal. Maksimal 500 baris per teks." },
];

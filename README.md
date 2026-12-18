# Aplikasi Web Tanda Tangan Digital Dokumen (SHA-256 + ECDSA P-256)

Prototipe aplikasi web edukatif untuk pembangkitan pasangan kunci ECDSA P-256, penandatanganan dokumen (*detached signature* JSON v1.0), verifikasi tanda tangan, dan inspeksi nilai kriptografi aktual. **Seluruh operasi kriptografi dan pemrosesan dokumen berjalan di browser menggunakan Web Crypto API (`SubtleCrypto`).** Backend hanya berfungsi sebagai direktori *public key* (Express + SQLite).

- **Live Demo Frontend (HTTPS):** https://kripto-proyek-uas.vercel.app/
- **Video Demo:** https://youtu.be/n-26RmBx6r4

---

## 1. Persyaratan Sistem

- **Node.js:** v22.6+ atau **LTS v24** (diuji pada Node.js `v24.10.0` dengan `npm` `11.6.1`; `backend` memakai *native TypeScript execution* pada `npm run dev`, sedangkan pada Node v20 gunakan `npm run build && npm start`)
- **Git** (opsional, untuk *clone* repositori)
- **Browser target:** Chrome, Edge, atau Firefox versi stabil terbaru dalam *secure context* (`https://` atau `http://localhost`)

---

## 2. Struktur Repositori

```text
.
├─ frontend/    # SPA React + TypeScript + Vite + Tailwind CSS + Web Crypto (src/crypto/)
├─ backend/     # REST API Express + TypeScript + better-sqlite3 (hanya data publik)
├─ fixtures/    # Dokumen uji, kunci uji (HANYA UNTUK UJI), dan sample.sig.json
├─ docs/        # Dokumen spesifikasi, rencana implementasi, pelacak progres, laporan teknis (.md & .docx)
└─ README.md
```

---

## 3. Instalasi & Variabel Lingkungan

### Langkah 1 — Clone Repositori

```bash
git clone https://github.com/imnayeon03/Kripto-Proyek-Uas.git
cd Kripto-Proyek-Uas
```

### Langkah 2 — Instal Dependensi (`frontend` & `backend`)

Instal seluruh dependensi memakai lockfile (`npm ci`) di masing-masing direktori:

**Linux / macOS / Git Bash:**

```bash
cd frontend && npm ci
cd ../backend && npm ci
cd ..
```

**Windows PowerShell** *(jika `npm.ps1` diblokir oleh ExecutionPolicy, gunakan `npm.cmd`)*:

```powershell
npm.cmd --prefix frontend ci
npm.cmd --prefix backend ci
```

### Langkah 3 — Siapkan Berkas Konfigurasi (`.env`)

Salin berkas contoh konfigurasi lingkungan sebelum menjalankan aplikasi:

**Linux / macOS / Git Bash:**

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

**Windows PowerShell:**

```powershell
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
```

### Backend (`backend/.env.example` → `backend/.env`)

| Variabel | Fungsi | Default / Contoh |
|---|---|---|
| `NODE_ENV` | Mode runtime Node | `development` |
| `PORT` | Port HTTP backend | `3000` |
| `DATABASE_PATH` | Lokasi berkas SQLite | `./data/directory.sqlite` |
| `FRONTEND_ORIGIN` | Satu origin frontend untuk CORS (bukan `*`) | `http://localhost:5173` |
| `RATE_LIMIT_READ_PER_MIN` | Batas request baca per IP per menit | `60` |
| `RATE_LIMIT_WRITE_PER_MIN` | Batas request tulis per IP per menit | `10` |
| `TRUST_PROXY` | Jumlah hop reverse proxy tepercaya | `0` |

### Frontend (`frontend/.env.example` → `frontend/.env`)

| Variabel | Fungsi | Default / Contoh |
|---|---|---|
| `VITE_API_BASE_URL` | URL dasar API direktori | `http://localhost:3000/api/v1` |

---

## 4. Menjalankan Aplikasi (Lokal)

1. Jalankan backend API (terminal 1 — folder `backend/`):
   ```bash
   cd backend
   npm run dev
   ```
   *(Di Windows PowerShell gunakan `npm.cmd run dev`. Jika memakai Node v20, jalankan `npm run build && npm start`.)*
   Endpoint *health check* akan aktif di `http://localhost:3000/api/v1/health`, dan basis data SQLite otomatis dibuat di `backend/data/directory.sqlite`.

2. Jalankan frontend SPA (terminal 2 — folder `frontend/`):
   ```bash
   cd frontend
   npm run dev
   ```
   *(Di Windows PowerShell gunakan `npm.cmd run dev`.)*

3. Buka **`http://localhost:5173`** di browser (`http://localhost` termasuk *secure context* sehingga Web Crypto aktif penuh).

Build produksi:

```bash
cd backend && npm run build
cd ../frontend && npm run build
```

---

## 5. Menjalankan Pengujian & Pemeriksaan Statis

Jalankan pada masing-masing direktori `frontend/` dan `backend/`:

```bash
npm run typecheck   # tsc --noEmit (strict)
npm run lint        # eslint .
npm test            # vitest run
```

Ringkasan cakupan uji otomatis:
- **Frontend (`vitest`):** test vector CS §14 (`VEC-01`…`VEC-08`), KAT SHA-256, kanonikalitas payload byte-per-byte (`333` dan `348` byte), spy `subtle.sign` (tanpa pra-hash dokumen), 81 kombinasi `deriveStatus()`, kasus negatif (signature non-kanonis, P-384/RSA, field ekstra, timestamp tidak valid), serta pemindaian statis larangan istilah UX §9.9 dan keamanan UI.
- **Backend (`vitest` + `supertest`):** endpoint `POST/GET /api/v1/public-keys`, `by-fingerprint/:fp`, `/:id`, `/health`, status `201/409/400/404/413/415/429`, CORS origin tunggal, penolakan `PRIVATE KEY`, escape wildcard `LIKE`, injeksi SQL, persistensi skema DR-02, serta verifikasi silang `node:crypto` (`dsaEncoding: "ieee-p1363"`).

---

## 6. Fixture Demo (`fixtures/`)

> **PERINGATAN:** Kunci di `fixtures/` berlabel **HANYA UNTUK UJI** dan dilarang digunakan untuk dokumen nyata.

| Berkas | Keterangan |
|---|---|
| `fixtures/original.txt` | Dokumen asli (51 byte, LF), SHA-256: `e83421d09097ceda4cb574a9601f5fd49c1162bfc588cc1b59812292342a071d` |
| `fixtures/tampered.txt` | Dokumen diubah 1 karakter (`.` → `,`, 51 byte, LF), SHA-256: `2db8172786d21bdf3b2dff59d245be8135fab15521a52986274ab8ac11550520` |
| `fixtures/other.txt` | Dokumen kedua (30 byte, LF), SHA-256: `625d20982ff0848cc2c262d4ba69fd1f196dffb908bfc2aef88b35c9fbf4f0e1` |
| `fixtures/alice.private.pem` | Private key uji Alice (PKCS#8 ECDSA P-256) |
| `fixtures/alice.public.pem` | Public key uji Alice (SPKI, fingerprint `7e4ad5a8…93e4`) |
| `fixtures/charlie.public.pem` | Public key uji Charlie (SPKI, fingerprint `c4ddc33a…2d01`) |
| `fixtures/sample.sig.json` | Detached signature v1.0 untuk `original.txt` oleh Alice (`VEC-05`) |

Urutan demo yang disarankan (≤ 5 menit):
1. Buka `/kunci` → **Generate key pair** → unduh private key & publikasikan ke direktori.
2. Buka `/tanda-tangan` → pilih `original.txt` → **Tanda tangani** → unduh `.sig.json` & tunjukkan Panel Inspeksi.
3. Buka `/verifikasi` → uji **S1** (`original.txt` + signature + kunci Alice → **VALID**), **S2** (`tampered.txt` → **TIDAK VALID**, `HashDiff`), dan **S3a** (kunci Charlie → **TIDAK VALID**).

---

## 7. Keputusan Arsitektur yang Ditetapkan (OA-01 & OA-02)

- **OA-01 (Opsi A — Aktif & Normatif):** Pada proses verifikasi, field `documentHash` dan `publicKeyFingerprint` pada rekonstruksi *canonical payload* diambil dari **hasil hitung ulang verifikator** (bukan disalin dari nilai JSON signature). Konsekuensinya, pada Skenario 2 (dokumen termodifikasi), pemeriksaan `HASH` gagal (`ERR-06`) **dan** pemeriksaan `ECDSA` ikut gagal (`ERR-14`).
- **OA-02 (Serialisasi Kanonis v1.0):** *Canonical payload* dirakit secara eksplisit sebagai satu baris JSON ringkas (tanpa spasi/newline tambahan, UTF-8 tanpa BOM) dengan urutan tepat 8 field: `formatVersion`, `documentHash` (string hex), `hashAlgorithm`, `signatureAlgorithm`, `curve`, `timestamp`, `signerDisplayName`, `publicKeyFingerprint`.

---

## 8. Keterbatasan Sistem

- **Bukan tanda tangan elektronik tersertifikasi:** Aplikasi adalah prototipe edukatif tanpa otoritas sertifikat (CA/X.509) dan tidak membuktikan identitas hukum penandatangan.
- **Direktori bersifat *self-asserted*:** Siapa pun dapat memublikasikan *public key* dengan nama tampilan apa saja tanpa autentikasi akun; pencocokan *fingerprint* harus dilakukan melalui kanal independen.
- **Timestamp merupakan klaim:** Waktu pada signature diambil dari jam browser penandatangan, bukan *Trusted Timestamp Authority* (TSA).
- **Tanpa revokasi & tanpa anti-replay:** Tidak ada pencabutan kunci dan tidak ada pencegahan penggunaan ulang signature atas dokumen yang sama.
- **Batas proteksi memori browser:** `CryptoKey` bertipe `non-extractable` mencegah JavaScript membaca byte private key, tetapi **tidak mencegah** kode berbahaya di halaman yang sama memanggil `sign()` selama sesi berlangsung; aplikasi tidak mengklaim penghapusan memori secara aman (*secure memory erasure*).
- **Ketergantungan kunci lokal:** Kehilangan private key tidak dapat dipulihkan oleh aplikasi.

---

## 9. Catatan Deploy Produksi (Opsional — Fase 8b)

Bila aplikasi di-deploy ke internet (selain demo lokal `http://localhost`):
- **Frontend:** jalankan `npm run build` (`vite build`), sajikan `dist/` lewat hosting statis/CDN **HTTPS** dengan fallback SPA ke `index.html`, dan tanam `VITE_API_BASE_URL` saat build.
- **Backend:** jalankan satu instans Node (`npm run build && npm start`) dengan berkas SQLite pada volume persisten (`DATABASE_PATH`), set `FRONTEND_ORIGIN` persis ke origin HTTPS frontend, dan konfigurasikan `TRUST_PROXY` sesuai topologi reverse proxy.

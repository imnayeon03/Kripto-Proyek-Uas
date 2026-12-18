# Implementation Plan — Aplikasi Web Tanda Tangan Digital Dokumen (SHA-256 + ECDSA P-256)

> Rencana implementasi ringkas untuk proyek akademik. Sumber: `project-overview.md` (Ov), `requirements.md` (Req), `architecture.md` (Arch), `cryptography-specification.md` (CS). Rencana ini **tidak mengubah** keputusan di dokumen tersebut; hanya mengurutkan dan memangkas pekerjaan.

## 1. Prinsip Eksekusi

1. **Kripto dulu, UI belakangan.** Modul `frontend/src/crypto/` diselesaikan dan lulus test vector CS §14 sebelum ada halaman React.
2. **Hanya Must.** Item Should/Could dikerjakan hanya bila murah (ditandai ★ di bawah). Daftar yang dipangkas ada di §5.
3. **Backend kecil dan independen.** Bisa dikerjakan paralel dengan crypto core.
4. **Satu sumber kebenaran test:** vektor VEC-01…VEC-08 dari CS §14 dijadikan fixture otomatis.
5. **Tanpa pustaka tambahan** di luar daftar Arch §3.2 (react-router-dom, better-sqlite3, cors, express-rate-limit, helmet, vitest, eslint).

## 2. Keputusan yang Harus Ditetapkan Sebelum Mulai

Kedua item berikut membatalkan semua signature jika berubah setelah implementasi. **Default yang dipakai rencana ini** (selaras Req/Arch/CS); cukup konfirmasi ke pengampu atau catat di README bahwa asumsi diterima.

| ID | Keputusan | Default |
|---|---|---|
| OA-01 | Payload verifikasi dibangun dari hash dan fingerprint **hasil hitung verifikator** (Opsi A) | Opsi A (memenuhi Ov §11 "ECDSA gagal" pada Skenario 2) |
| OA-02 | Serialisasi payload: JSON ringkas, urutan 8 field tetap, UTF-8 tanpa BOM | Sesuai CS §8 |

Catatan deploy: Web Crypto butuh secure context. `http://localhost` sudah dianggap secure, sehingga **pengembangan dan demo lokal tidak perlu HTTPS**. Namun Ov §12/§14.8 menyebut aplikasi ter-deploy via HTTPS sebagai deliverable; bila tugas Anda benar-benar hanya lokal, konfirmasi ke pengampu dan lewati Fase 8b.

## 3. Struktur Repositori

```
digital-signature/
├─ frontend/   (Vite + React + TS + Tailwind)  → struktur Arch §6.1
├─ backend/    (Express + TS + better-sqlite3) → struktur Arch §7.1
├─ fixtures/   original.txt, tampered.txt, other.txt, alice.*.pem (HANYA UNTUK UJI), sample.sig.json
└─ README.md
```

Gunakan struktur folder Arch apa adanya; jangan menambah lapisan baru.

## 4. Fase Pengerjaan

Estimasi untuk satu orang; satuan hari kerja kasar.

### Fase 0 — Setup (0,5 hari)

- [ ] Init `frontend` (Vite React-TS, Tailwind) dan `backend` (Express TS), TypeScript `strict`, ESLint, Vitest.
- [ ] Aturan lint: larang `Math.random` dan `console.*` di `src/crypto/**`, larang `dangerouslySetInnerHTML`.
- [ ] `.env.example` (backend: `PORT`, `DATABASE_PATH`, `FRONTEND_ORIGIN`, `RATE_LIMIT_*`; frontend: `VITE_API_BASE_URL`).
- [ ] Salin fixture dari CS §14 (kunci Alice/Charlie, tiga dokumen uji, nilai hash).

**Selesai bila:** `tsc --noEmit` dan `vitest` berjalan (kosong) di kedua paket.

### Fase 1 — Crypto Core (2–3 hari) ⟵ **kritis**

Urutan modul (setiap modul ditulis bersama unit test-nya):

| # | Modul | Isi inti | Rujukan |
|---|---|---|---|
| 1 | `constants.ts`, `errors.ts` | Allowlist, regex, `CryptoError`, `mapDomException` | CS §13, Req §9 |
| 2 | `encoding.ts` | hex ketat (lowercase), Base64url ketat (tanpa `=`, bit sisa nol, 86 → 64 byte) | CS §15.2, CR-23 |
| 3 | `pem.ts` | `derToPem` / `pemToDer` (tepat satu blok, toleran CRLF, ≤ 4096 byte) | CR-08 |
| 4 | `hash.ts` | `sha256Hex(bytes)` | CS §5 |
| 5 | `keys.ts` | generate, ekspor PEM, re-import non-extractable, `importPublicKey` kanonis (91 byte + re-ekspor identik), fingerprint | CS §4, §9 |
| 6 | `payload.ts` | `buildCanonicalPayload` (perakitan eksplisit 8 field) | CS §8 |
| 7 | `signatureFile.ts` | tipe, validator skema ketat (tolak field tak dikenal), validator nilai, builder JSON | CS §7 |
| 8 | `sign.ts` | `signDocument` + verifikasi mandiri (ERR-03) | CS §6 |
| 9 | `verify.ts` | `verifyDocument` (Opsi A), `deriveStatus` | CS §10 |
| 10 | `inspect.ts` | `splitRS`, `toInspectionData` | Req FR-07 |
| 11 | `support.ts` | cek secure context + probe P-256 (ERR-18) | NFR-SEC-02 |

Aturan yang tidak boleh dilanggar: `sign()`/`verify()` selalu menerima **byte payload**, bukan digest dokumen; validasi panjang signature **sebelum** `verify()`; builder payload satu-satunya dipakai sign dan verify.

**Test wajib (otomatis, Vitest + `crypto.webcrypto` Node):**
- KAT SHA-256 (VEC-03), fingerprint Alice = `7e4ad5a8…93e4` (VEC-01).
- Payload VEC-04 dan VEC-04b sama byte-per-byte (333 dan 348 byte).
- Verifikasi signature referensi VEC-02/VEC-06 → `true`; kunci Charlie → `false`.
- Skenario S1, S2, S3a, S3b sesuai tabel VEC-08 (Opsi A).
- Spy `subtle.sign`: argumen data = byte payload, hasil 64 byte.
- `deriveStatus`: VALID ⇔ empat pemeriksaan lulus (uji semua 3⁴ kombinasi).
- Negatif ringkas: signature 63/65 byte / huruf akhir bukan `A Q g w`, hex uppercase, timestamp `2026-02-30`, field ekstra, versi 2.0, `P-384`.

**Selesai bila:** seluruh test di atas hijau. Setelah ini, kripto dianggap selesai dan dibekukan.

### Fase 2 — Backend Direktori (1–1,5 hari) · paralel dengan Fase 1

- [ ] `config.ts`, `db/migrate.ts` (tabel `public_keys` sesuai DR-02, `UNIQUE(fingerprint)`, `CHECK`).
- [ ] `validation/`: body tepat 5 field, aturan `displayName`, tolak `PRIVATE KEY`, parse SPKI P-256 via `node:crypto` (91 byte, re-ekspor identik), hitung ulang fingerprint.
- [ ] Endpoint: `POST /api/v1/public-keys`, `GET /api/v1/public-keys?q=&page=&pageSize=`, `GET .../by-fingerprint/:fp`, `GET /api/v1/health`. ★ `GET .../:id`.
- [ ] Middleware: helmet, CORS satu origin, rate limit (60 baca / 10 tulis per menit), Content-Type 415, body 16 KB → 413, error handler JSON tanpa stack, log tanpa body.
- [ ] Repository: SQL parameterized, `LIKE … ESCAPE`, hanya `status='active'`.

**Test (Vitest + supertest, SQLite sementara):** 201 / 409 duplikat / 400 untuk PEM rusak, P-384, blok private key, fingerprint salah, key ekstra; pencarian + wildcard ter-escape; 404; 429; 413; injeksi SQL tidak berefek.

**Selesai bila:** TC-DIR-01…12 (subset Must) hijau.

### Fase 3 — Frontend: Kerangka + Halaman Kunci (1 hari)

- [ ] `App.tsx`: Router, `KeySessionContext`, `ErrorBoundary`, `CryptoGate` (ERR-18).
- [ ] `lib/`: `fileGuard`, `download`, `apiClient` (timeout 10 s, pemetaan error), `errors` (katalog ERR), `displayName`.
- [ ] `KeysPage`: generate, impor private key (PEM) + public key (PEM), unduh kedua PEM, **dua peringatan wajib**, fingerprint. PEM private key tidak dirender.
- [ ] `PublishDialog`: tampilkan 5 data yang dikirim + konfirmasi sebelum POST; tangani 409.
- [ ] ★ `beforeunload` bila private key belum diunduh; ★ tombol "Hapus kunci dari sesi".

### Fase 4 — Halaman Tanda Tangan (1 hari)

- [ ] `SignForm`: pilih dokumen, nama tampilan, kunci (sesi atau impor), public key pasangan.
- [ ] `useSigning` (reducer: idle → working → done/error; tombol nonaktif saat working).
- [ ] `SignResult`: panel inspeksi + unduh `<nama>.sig.json`.
- [ ] Hasil dibersihkan bila input berubah (FR-08.08).

### Fase 5 — Halaman Verifikasi + Panel Inspeksi (1,5 hari)

- [ ] `VerifyForm` + `PublicKeySourcePicker` (berkas lokal / direktori / tertanam; label sumber; peringatan kunci tertanam).
- [ ] `useVerification` → `VerifyOutcome` (report vs input-error tanpa status).
- [ ] `StatusBadge` (teks + ikon), `CheckList` (METADATA/HASH/FINGERPRINT/ECDSA), pernyataan makna VALID (FR-06.15).
- [ ] `InspectionPanel`: nama/ukuran, SHA-256 (diharapkan vs hitung), fingerprint, algoritma, timestamp berlabel "klaim penandatangan", signature Base64url, `r`/`s` hex, payload kanonis, status + kode ERR. ★ `HashDiff` (sorotan karakter beda) — murah dan menjadi demo avalanche Skenario 2.
- [ ] Semua data tak tepercaya dirender sebagai teks.

### Fase 6 — Direktori di UI + Integrasi (0,5–1 hari)

- [ ] `DirectoryPage`/`DirectorySearch`/`KeyRecordCard`: pencarian nama, hasil dengan peringatan "nama self-asserted", jangan pakai kata "terverifikasi/terpercaya/resmi".
- [ ] Klien menghitung ulang fingerprint rekaman direktori (ERR-24 bila beda).
- [ ] Kegagalan direktori (ERR-16) tidak memblokir alur berkas lokal.

### Fase 7 — Pengujian Penerimaan (1 hari)

Dilakukan secukupnya untuk tugas akademik: unit/integrasi otomatis sudah ada dari Fase 1–2; sisanya **checklist manual** di Chrome, Edge, Firefox.

| Cek | Cara |
|---|---|
| Tiga skenario wajib (TC-SC-01/02/03) | Jalankan manual dengan `fixtures/`; ambil tangkapan layar untuk laporan |
| Private key tidak keluar | DevTools Network: tidak ada `PRIVATE KEY` / byte dokumen pada request apa pun |
| Tidak ada penyimpanan | DevTools Application: Local/Session Storage, IndexedDB, Cookies kosong dari kunci |
| Lintas browser | Sign di browser A, verify di browser B (minimal Chrome ↔ Firefox) |
| Interoperabilitas | Verifikasi satu signature dengan `node:crypto` (`dsaEncoding: "ieee-p1363"`) dan fingerprint dengan `openssl` |
| Lint/TS | `tsc --noEmit`, `eslint` bersih |

### Fase 8 — Deliverable (1–1,5 hari)

**8a. Wajib**
- [ ] `README.md`: persyaratan, instalasi, env, menjalankan, menjalankan test, keterbatasan (bukan tanda tangan tersertifikasi; direktori self-asserted; timestamp bukan tepercaya; tanpa klaim secure erasure).
- [ ] Fixture demo: dokumen asli, dokumen termodifikasi, pasangan kunci uji berlabel "HANYA UNTUK UJI", detached signature.
- [ ] Video demo ≤ 5 menit (urutan: generate → publish → sign → verify VALID → tampered → kunci salah).
- [ ] Laporan teknis ≤ 5 halaman: arsitektur (ambil dari Arch §4–5), tangkapan layar 3 skenario, analisis keamanan (ringkas dari Arch §12.6 / CS §12, §16).

**8b. Deploy (lewati bila pengampu menyetujui demo lokal)**
- [ ] Frontend: `vite build` → hosting statis HTTPS dengan fallback SPA.
- [ ] Backend: satu instans Node + volume persisten untuk SQLite; set `FRONTEND_ORIGIN`, `TRUST_PROXY`.

## 5. Pemangkasan Sengaja (untuk menjaga efisiensi)

Tidak dikerjakan kecuali ada waktu sisa; semuanya Should/Could dan tidak memengaruhi Ov §14:

- Web Worker untuk hashing (hanya jika Long Task > 200 ms pada berkas 10 MB; antarmuka `sha256Hex` tidak berubah).
- Pencarian prefix fingerprint, pembanding fingerprint manual, tombol salin, digest payload (FR-03.14/15, FR-07.14/15).
- Pemberitahuan timestamp masa depan (FR-06.18).
- Playwright E2E otomatis lintas browser (diganti checklist manual Fase 7).
- Pemindai aksesibilitas, pilot kegunaan, pengukuran performa p95, cakupan ≥ 90%.
- CSP/HSTS di lokal (wajib hanya saat deploy).
- Penolakan key JSON duplikat (OA-13) dan isolasi karakter bidi (OA-14).

Yang **tidak boleh** dipangkas karena Must: validasi ketat, verifikasi mandiri pasca-signing, `deriveStatus` murni, larangan transmisi/penyimpanan private key, rate limit dan CORS, DB hanya data publik, pernyataan makna VALID, peringatan kunci tertanam.

## 6. Ringkasan Jadwal

| Fase | Durasi | Dapat paralel |
|---|---|---|
| 0 Setup | 0,5 | — |
| 1 Crypto core | 2–3 | dengan Fase 2 |
| 2 Backend | 1–1,5 | dengan Fase 1 |
| 3 Kerangka + Kunci | 1 | setelah 1 |
| 4 Signing | 1 | setelah 3 |
| 5 Verifikasi + Inspeksi | 1,5 | setelah 3 |
| 6 Direktori UI | 0,5–1 | setelah 2, 3 |
| 7 Pengujian | 1 | — |
| 8 Deliverable | 1–1,5 | — |
| **Total** | **≈ 9–12 hari** (≈ 7–9 bila 1 dan 2 paralel) | |

## 7. Risiko Utama dan Penanganan

| Risiko | Penanganan |
|---|---|
| Payload tidak identik sign vs verify | Satu `buildCanonicalPayload`; test byte-per-byte VEC-04 |
| Hashing ganda keliru | Spy test `subtle.sign`; jangan pernah memberi digest dokumen sebagai data |
| Perbedaan impor PKCS#8/SPKI antar-browser | Uji kunci buatan OpenSSL + matriks sign/verify lintas browser |
| `better-sqlite3` gagal build | Alternatif `node:sqlite` bila Node target mendukung |
| Perubahan OA-01/OA-02 di tengah jalan | Hanya `payload.ts` dan pemanggil di `verify.ts` yang berubah; semua signature lama batal |

## 8. Kriteria Selesai (ringkas, dari Ov §14)

1. Empat modul berfungsi (kunci, signing, verifikasi, inspeksi).
2. Seluruh test Fase 1–2 hijau; tiga skenario wajib menghasilkan **VALID / TIDAK VALID / TIDAK VALID** di tiga browser.
3. Network capture membuktikan private key, dokumen, dan signature tidak pernah dikirim.
4. Signature `.sig.json` dapat diverifikasi di sesi baru.
5. README, fixture demo, video, dan laporan tersedia (dan deploy HTTPS bila disyaratkan).

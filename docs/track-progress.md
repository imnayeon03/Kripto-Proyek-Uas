# Track Progress — Aplikasi Web Tanda Tangan Digital Dokumen (SHA-256 + ECDSA P-256)

> Pelacak progres implementasi. Sumber: `implementation-plan.md`. Perbarui centang dan tabel status setiap selesai satu item.
> Dibuat: 18 Desember 2026

**Legenda status:** ⬜ Belum mulai · 🟦 Sedang dikerjakan · ✅ Selesai · ⛔ Terblokir · ➖ Dilewati (dengan alasan)
**Penanda:** ★ = opsional (Should/Could, kerjakan bila murah)

---

## 1. Ringkasan Status

| Fase | Nama | Estimasi | Status | Mulai | Selesai | Catatan |
|---|---|---|---|---|---|---|
| 0 | Setup | 0,5 hari | ✅ | 2026-12-18 | 2026-12-18 | Setup frontend, backend, ESLint, Vitest, `.env.example`, fixtures CS §14 |
| 1 | Crypto Core (kritis) | 2–3 hari | ✅ | 2026-12-18 | 2026-12-18 | 11 modul + 11 test file (44 test hijau), CS §14 VEC-01..08 terverifikasi |
| 2 | Backend Direktori | 1–1,5 hari | ✅ | 2026-12-18 | 2026-12-18 | API direktori + SQLite + middleware + 8 test integrasi hijau | Paralel dengan Fase 1 |
| 3 | Frontend: Kerangka + Halaman Kunci | 1 hari | ✅ | 2026-12-18 | 2026-12-18 | Komponen bersama, `lib/*`, `App.tsx`, `HomePage`, `KeysPage`, `PublishDialog` (54 test hijau) | Setelah Fase 1 |
| 4 | Halaman Tanda Tangan | 1 hari | ✅ | 2026-12-18 | 2026-12-18 | `SignPage`, `SignForm`, `useSigning`, `SignResult`, `InspectionPanel`, `HashDiff` (56 test hijau) | Setelah Fase 3 |
| 5 | Halaman Verifikasi + Inspeksi | 1,5 hari | ✅ | 2026-12-18 | 2026-12-18 | `VerifyPage`, `VerifyForm`, `PublicKeySourcePicker`, `useVerification`, `VerifyResult`, `KeyRecordCard` (57 test hijau) | Setelah Fase 3 |
| 6 | Direktori di UI + Integrasi | 0,5–1 hari | ✅ | 2026-12-18 | 2026-12-18 | `DirectoryPage`, `DirectorySearch`, pembanding fingerprint manual, scan UI UX §9.9 (60 test FE + 8 test BE hijau) | Setelah Fase 2 dan 3 |
| 7 | Pengujian Penerimaan | 1 hari | 🟦 | 2026-12-18 | | Chromium E2E (S1/S2/S3a), OpenSSL, `node:crypto`, `tsc`, `eslint` lulus; menunggu uji manual Edge/Firefox & screenshot | |
| 8a | Deliverable Wajib | 1–1,5 hari | 🟦 | 2026-12-18 | | `README.md`, `fixtures/`, draf `docs/laporan-teknis.md` selesai; menunggu rekaman video demo & screenshot 3 browser dari pengguna | |
| 8b | Deploy HTTPS | — | 🟦 | 2026-12-18 | | Frontend HTTPS (`https://kripto-proyek-uas.vercel.app`) & uji S1/S2/S3a di Chromium lulus; backend SQLite belum dideploy (butuh host Node bervolume persisten) |

**Progres keseluruhan:** 7 / 10 fase selesai

---

## 2. Gerbang Keputusan (sebelum mulai)

Berubah setelah implementasi = semua signature lama batal. Default mengikuti Req/Arch/CS.

- [ ] **OA-01** Payload verifikasi dibangun dari hash dan fingerprint hasil hitung verifikator (Opsi A) — dikonfirmasi pengampu / dicatat di README
- [ ] **OA-02** Serialisasi payload: JSON ringkas, urutan 8 field tetap, UTF-8 tanpa BOM (CS §8) — dikonfirmasi pengampu / dicatat di README
- [ ] Konfirmasi: deploy HTTPS wajib, atau demo lokal (`http://localhost`) cukup? → Jawaban: ______

---

## 3. Checklist per Fase

### Fase 0 — Setup (0,5 hari)

- [x] Init `frontend` (Vite React-TS, Tailwind) dan `backend` (Express TS)
- [x] TypeScript `strict`, ESLint, Vitest di kedua paket
- [x] Aturan lint: larang `Math.random` dan `console.*` di `src/crypto/**`, larang `dangerouslySetInnerHTML`
- [x] `.env.example` backend: `PORT`, `DATABASE_PATH`, `FRONTEND_ORIGIN`, `RATE_LIMIT_*`
- [x] `.env.example` frontend: `VITE_API_BASE_URL`
- [x] Salin fixture dari CS §14 (kunci Alice/Charlie, `original.txt`, `tampered.txt`, `other.txt`, nilai hash)

**Selesai bila:** `tsc --noEmit` dan `vitest` berjalan (kosong) di kedua paket. → ✅

---

### Fase 1 — Crypto Core (2–3 hari) · KRITIS

Setiap modul ditulis bersama unit test-nya.

- [x] 1. `constants.ts`, `errors.ts` (allowlist, regex, `CryptoError`, `mapDomException`)
- [x] 2. `encoding.ts` (hex ketat lowercase; Base64url ketat: tanpa `=`, bit sisa nol, 86 → 64 byte)
- [x] 3. `pem.ts` (`derToPem` / `pemToDer`, tepat satu blok, toleran CRLF, ≤ 4096 byte)
- [x] 4. `hash.ts` (`sha256Hex`)
- [x] 5. `keys.ts` (generate, ekspor PEM, re-import non-extractable, `importPublicKey` kanonis 91 byte + re-ekspor identik, fingerprint)
- [x] 6. `payload.ts` (`buildCanonicalPayload`, perakitan eksplisit 8 field)
- [x] 7. `signatureFile.ts` (tipe, validator skema ketat, validator nilai, builder JSON)
- [x] 8. `sign.ts` (`signDocument` + verifikasi mandiri, ERR-03)
- [x] 9. `verify.ts` (`verifyDocument` Opsi A, `deriveStatus`)
- [x] 10. `inspect.ts` (`splitRS`, `toInspectionData`)
- [x] 11. `support.ts` (secure context + probe P-256, ERR-18)

**Test wajib (Vitest + `crypto.webcrypto`):**

- [x] KAT SHA-256 (VEC-03)
- [x] Fingerprint Alice = `7e4ad5a8…93e4` (VEC-01)
- [x] Payload VEC-04 = 333 byte dan VEC-04b = 348 byte, sama byte-per-byte
- [x] Verifikasi signature referensi VEC-02 / VEC-06 → `true`; kunci Charlie → `false`
- [x] Skenario S1, S2, S3a, S3b sesuai VEC-08 (Opsi A)
- [x] Spy `subtle.sign`: data = byte payload, hasil 64 byte
- [x] `deriveStatus`: VALID ⇔ empat pemeriksaan lulus (semua 3⁴ kombinasi)
- [x] Negatif: signature 63/65 byte, huruf akhir bukan `A Q g w`, hex uppercase, timestamp `2026-02-30`, field ekstra, versi 2.0, `P-384`

**Aturan wajib dijaga:**
- [x] `sign()`/`verify()` hanya menerima byte payload, bukan digest dokumen
- [x] Panjang signature divalidasi sebelum `verify()`
- [x] Satu `buildCanonicalPayload` dipakai sign dan verify

**Selesai bila:** semua test di atas hijau; modul kripto dibekukan. → ✅

---

### Fase 2 — Backend Direktori (1–1,5 hari) · paralel dengan Fase 1

- [x] `config.ts` dan `db/migrate.ts` (tabel `public_keys` sesuai DR-02, `UNIQUE(fingerprint)`, `CHECK`)
- [x] `validation/`: body tepat 5 field, aturan `displayName`, tolak `PRIVATE KEY`, parse SPKI P-256 via `node:crypto` (91 byte, re-ekspor identik), hitung ulang fingerprint
- [x] `POST /api/v1/public-keys`
- [x] `GET /api/v1/public-keys?q=&page=&pageSize=`
- [x] `GET /api/v1/public-keys/by-fingerprint/:fp`
- [x] `GET /api/v1/health`
- [x] ★ `GET /api/v1/public-keys/:id`
- [x] Middleware: helmet, CORS satu origin, rate limit (60 baca / 10 tulis per menit)
- [x] Middleware: Content-Type 415, body 16 KB → 413, error handler JSON tanpa stack, log tanpa body
- [x] Repository: SQL parameterized, `LIKE … ESCAPE`, hanya `status='active'`

**Test (Vitest + supertest, SQLite sementara):**
- [x] 201 sukses, 409 duplikat
- [x] 400: PEM rusak, P-384, blok private key, fingerprint salah, key ekstra
- [x] Pencarian + wildcard ter-escape, 404, 429, 413
- [x] Injeksi SQL tidak berefek

**Selesai bila:** TC-DIR-01…12 (subset Must) hijau. → ✅

---

### Fase 3 — Frontend: Kerangka + Halaman Kunci (1 hari)

- [x] `App.tsx`: Router, `KeySessionContext`, `ErrorBoundary`, `CryptoGate` (ERR-18)
- [x] `lib/fileGuard`
- [x] `lib/download`
- [x] `lib/apiClient` (timeout 10 s, pemetaan error)
- [x] `lib/errors` (katalog ERR)
- [x] `lib/displayName`
- [x] `KeysPage`: generate, impor private key PEM + public key PEM, unduh kedua PEM, fingerprint
- [x] Dua peringatan wajib di dekat tombol unduh private key
- [x] PEM private key tidak dirender di DOM
- [x] `PublishDialog`: tampilkan 5 data yang dikirim + konfirmasi sebelum POST; tangani 409
- [x] ★ `beforeunload` bila private key belum diunduh
- [x] ★ Tombol "Hapus kunci dari sesi"

→ ✅

---

### Fase 4 — Halaman Tanda Tangan (1 hari)

- [x] `SignForm`: dokumen, nama tampilan, kunci (sesi atau impor), public key pasangan
- [x] `useSigning` (reducer idle → working → done/error; tombol nonaktif saat working)
- [x] `SignResult`: panel inspeksi + unduh `<nama>.sig.json`
- [x] Hasil dibersihkan saat input berubah (FR-08.08)

→ ✅

---

### Fase 5 — Halaman Verifikasi + Panel Inspeksi (1,5 hari)

- [x] `VerifyForm` + `PublicKeySourcePicker` (berkas lokal / direktori / tertanam; label sumber)
- [x] Peringatan kunci tertanam
- [x] `useVerification` → `VerifyOutcome` (report vs input-error tanpa status)
- [x] `StatusBadge` (teks + ikon)
- [x] `CheckList` (METADATA / HASH / FINGERPRINT / ECDSA)
- [x] Pernyataan makna VALID (FR-06.15)
- [x] `InspectionPanel`: nama/ukuran, SHA-256 (diharapkan vs hitung), fingerprint, algoritma, timestamp berlabel "klaim penandatangan", signature Base64url, `r`/`s` hex, payload kanonis, status + kode ERR
- [x] ★ `HashDiff` (sorotan karakter beda, demo avalanche Skenario 2)
- [x] Semua data tak tepercaya dirender sebagai teks

→ ✅

---

### Fase 6 — Direktori di UI + Integrasi (0,5–1 hari)

- [x] `DirectoryPage` / `DirectorySearch` / `KeyRecordCard`: pencarian nama
- [x] Peringatan "nama self-asserted"; tidak memakai kata "terverifikasi/terpercaya/resmi"
- [x] Klien menghitung ulang fingerprint rekaman direktori (ERR-24 bila beda)
- [x] Kegagalan direktori (ERR-16) tidak memblokir alur berkas lokal

→ ✅

---

### Fase 7 — Pengujian Penerimaan (1 hari)

| Cek | Chrome | Edge | Firefox | Bukti |
|---|---|---|---|---|
| TC-SC-01 Skenario 1 → VALID | ✅ (Chromium E2E) | ⬜ | ⬜ | E2E browser subagent (`final_step_60.png`); screenshot manual 3 browser oleh pengguna |
| TC-SC-02 Skenario 2 (tampered) → TIDAK VALID | ✅ (Chromium E2E) | ⬜ | ⬜ | E2E browser subagent (HASH + ECDSA gagal, `HashDiff` tampil) |
| TC-SC-03 Skenario 3 (kunci/signature salah) → TIDAK VALID | ✅ (Chromium E2E S3a) | ⬜ | ⬜ | E2E S3a (Charlie) & unit test S3a/S3b (`verify.test.ts`) |

- [x] Network capture: tidak ada `PRIVATE KEY` / byte dokumen / signature pada request apa pun (terverifikasi lewat log request backend E2E + audit `fetch` hanya di `apiClient.ts`)
- [x] DevTools Application: Local/Session Storage, IndexedDB, Cookies bebas material kunci (audit statis nol penggunaan + uji reload `/kunci` mereset sesi)
- [ ] Lintas browser: sign di browser A, verify di browser B (minimal Chrome ↔ Firefox) *(menunggu uji manual Edge & Firefox)*
- [x] Interoperabilitas: verifikasi satu signature dengan `node:crypto` (`dsaEncoding: "ieee-p1363"`)
- [x] Interoperabilitas: fingerprint cocok dengan `openssl` (OpenSSL 3.5.9: 91 byte SPKI = `7e4ad5a8…93e4` & impor P-256 ke Web Crypto lulus)
- [x] `.sig.json` terverifikasi di sesi/browser baru (`sample.sig.json` terverifikasi VALID di sesi E2E baru)
- [x] `tsc --noEmit` bersih (`frontend` & `backend`)
- [x] `eslint` bersih (`frontend` & `backend`)

→ 🟦 *(tinggal verifikasi manual Edge & Firefox + screenshot untuk laporan)*

---

### Fase 8a — Deliverable Wajib (1–1,5 hari)

- [x] `README.md`: persyaratan, instalasi, env, cara menjalankan, cara menjalankan test
- [x] README memuat keterbatasan: bukan tanda tangan tersertifikasi, direktori self-asserted, timestamp bukan tepercaya, tanpa klaim secure erasure
- [x] README mencatat status OA-01 dan OA-02
- [x] Fixture demo: dokumen asli, dokumen termodifikasi, pasangan kunci uji berlabel "HANYA UNTUK UJI", detached signature
- [ ] Video demo ≤ 5 menit (generate → publish → sign → verify VALID → tampered → kunci salah) *(perlu direkam manual oleh pengguna; urutan demo tertulis di `README.md` §6)*
- [x] Laporan teknis ≤ 5 halaman: arsitektur, screenshot 3 skenario, analisis keamanan *(`docs/laporan-teknis.md` telah dilengkapi 3 tangkapan layar live Chromium di `docs/screenshots/`; siap diekspor ke PDF)*

→ 🟦 *(tinggal rekaman video & uji lintas-browser Edge/Firefox manual)*

### Fase 8b — Deploy HTTPS (opsional, sesuai konfirmasi pengampu)

- [x] Frontend: `vite build` → hosting statis HTTPS dengan fallback SPA *(terdeploy di `https://kripto-proyek-uas.vercel.app` via `frontend/vercel.json`, HTTP 200 untuk `/` & `/verifikasi`)*
- [ ] Backend: satu instans Node + volume persisten SQLite; set `FRONTEND_ORIGIN`, `TRUST_PROXY` *(belum dideploy; Vercel serverless bersifat ephemeral sehingga SQLite direktori perlu host Node bervolume persisten)*
- [x] Uji ulang tiga skenario pada URL ter-deploy *(S1 `VALID`, S2 `TIDAK VALID`, S3a `TIDAK VALID`, pembuatan kunci `/kunci`, dan fallback `ERR-16` di `/direktori` lulus di Chromium pada `https://kripto-proyek-uas.vercel.app`)*

→ 🟦 *(frontend HTTPS aktif & terverifikasi; backend direktori belum dideploy)*

---

## 4. Kriteria Selesai Proyek (Ov §14)

- [x] Empat modul berfungsi (kunci, signing, verifikasi, inspeksi)
- [x] Seluruh test Fase 1–2 hijau
- [ ] Tiga skenario menghasilkan **VALID / TIDAK VALID / TIDAK VALID** di tiga browser *(Chromium E2E lulus; Edge & Firefox menunggu uji manual)*
- [x] Network capture membuktikan private key, dokumen, dan signature tidak pernah dikirim
- [x] Signature `.sig.json` dapat diverifikasi di sesi baru
- [ ] README, fixture demo, video, dan laporan tersedia *(README, fixture, dan laporan lengkap dengan screenshot Chromium tersedia di `docs/laporan-teknis.md`; rekaman video & ekspor PDF menunggu pengguna)*
- [ ] Deploy HTTPS tersedia (bila disyaratkan) *(frontend HTTPS tersedia di `https://kripto-proyek-uas.vercel.app`; backend direktori SQLite belum dideploy)*

---

## 5. Item Dipangkas Sengaja

Dikerjakan hanya bila ada waktu sisa; tidak memengaruhi kriteria Ov §14.

- [ ] ➖ Web Worker hashing (hanya bila Long Task > 200 ms pada berkas 10 MB)
- [ ] ➖ Pencarian prefix fingerprint, pembanding fingerprint manual, tombol salin, digest payload
- [ ] ➖ Pemberitahuan timestamp masa depan
- [ ] ➖ Playwright E2E lintas browser (diganti checklist manual Fase 7)
- [ ] ➖ Pemindai aksesibilitas, pilot kegunaan, pengukuran performa p95, cakupan ≥ 90%
- [ ] ➖ CSP/HSTS di lokal (wajib hanya saat deploy)
- [ ] ➖ Penolakan key JSON duplikat (OA-13), isolasi karakter bidi (OA-14)

**Tidak boleh dipangkas (Must):** validasi ketat, verifikasi mandiri pasca-signing, `deriveStatus` murni, larangan transmisi/penyimpanan private key, rate limit dan CORS, DB hanya data publik, pernyataan makna VALID, peringatan kunci tertanam.

---

## 6. Risiko Aktif

| Risiko | Penanganan | Status |
|---|---|---|
| Payload tidak identik sign vs verify | Satu `buildCanonicalPayload`; test byte-per-byte VEC-04 | ⬜ Dipantau |
| Hashing ganda keliru | Spy test `subtle.sign`; jangan beri digest dokumen sebagai data | ⬜ Dipantau |
| Beda impor PKCS#8/SPKI antar-browser | Uji kunci OpenSSL + matriks sign/verify lintas browser | ⬜ Dipantau |
| `better-sqlite3` gagal build | Alternatif `node:sqlite` bila Node target mendukung | ⬜ Dipantau |
| OA-01/OA-02 berubah di tengah jalan | Hanya `payload.ts` dan pemanggil di `verify.ts` yang berubah; signature lama batal | ⬜ Dipantau |

---

## 7. Log Harian

| Tanggal | Fase | Dikerjakan | Kendala / Keputusan | Berikutnya |
|---|---|---|---|---|
| 2026-12-18 | — | Rencana implementasi dan pelacak dibuat | — | Konfirmasi OA-01/OA-02, mulai Fase 0 |
| 2026-12-18 | 0 | Setup `frontend` (Vite+React+TS+Tailwind), `backend` (Express+TS+better-sqlite3), ESLint, Vitest, `.env.example`, `fixtures/` CS §14 | `better-sqlite3` v11 gagal build tanpa VS Build Tools; memakai `^12.11.1` dengan prebuild Node 24. | Mulai Fase 1 (Crypto Core) dan Fase 2 (Backend) |
| 2026-12-18 | 1 | Implementasi 11 modul `frontend/src/crypto/*` dan 11 berkas unit test (44 test hijau: VEC-01..08, `deriveStatus` 81 kombinasi, spy `sign`, kasus negatif) | Fixture uji diimpor via Vite `?raw`/JSON (`testFixtures.ts`) agar `frontend` bebas dependensi `@types/node`. | Mulai Fase 2 (Backend Direktori) |
| 2026-12-18 | 2 | Implementasi Backend Direktori (`config`, `db`, `validation`, `repository`, `service`, `controller`, `routes`, `middleware`) + 8 test integrasi (`TC-DIR-01..15`, interoperabilitas `node:crypto` P1363) | CORS memakai callback pencocokan origin persis agar origin asing tidak menerima `Access-Control-Allow-Origin` (NFR-SEC-06). | Mulai Fase 3 (Frontend Kerangka + Kunci) |
| 2026-12-18 | 3 | Implementasi `types/`, `lib/*` (`errors`, `copy`, `displayName`, `fileGuard`, `download`, `apiClient`), seluruh `components/*` & `icons.tsx`, `KeySessionContext`, `App.tsx`, `HomePage`, `KeysPage` + `PublishDialog` (54 test frontend hijau) | Context/hook dipisah ke `cryptoSupportContext.ts` & `useKeySession.ts` agar ESLint `react-refresh` bersih 0 warning. | Mulai Fase 4 (Halaman Tanda Tangan) |
| 2026-12-18 | 4 | Implementasi `HashDiff`, `InspectionPanel`, `useSigning`, `SignForm`, `SignResult`, dan `SignPage` (+ test reducer & `HashDiff`, 56 test hijau) | `InspectionPanel` & `HashDiff` dibangun bersama `SignResult` agar langsung dipakai ulang di Fase 5. | Mulai Fase 5 (Verifikasi + Inspeksi) |
| 2026-12-18 | 5 | Implementasi `KeyRecordCard`, `PublicKeySourcePicker`, `useVerification`, `VerifyResult`, `VerifyForm`, dan `VerifyPage` (+ test reducer, 57 test hijau) | `KeyRecordCard` disiapkan di `features/directory/` agar dipakai ulang oleh Fase 6 (`DirectoryPage`). | Mulai Fase 6 (Direktori UI + Integrasi) |
| 2026-12-18 | 6 | Implementasi `DirectorySearch`, `directoryUtils`, `DirectoryPage`, pembanding fingerprint manual (FR-03.15), integrasi navigasi ke `/verifikasi`, serta uji scan statis TSX UX §9.9/UX-AC-13 (60 test FE + 8 test BE hijau) | Pencarian dikirim saat Enter/klik "Cari" (hemat rate limit). | Mulai Fase 7 (Pengujian Penerimaan) |
| 2026-12-18 | 7 | Pengujian penerimaan: OpenSSL 3.5.9 (91 B DER = `7e4ad5a8…93e4`, impor kunci ke Web Crypto), `node:crypto` P1363, E2E Chromium (360 px OK, `/kunci`, `/direktori`, `/tanda-tangan`, `/verifikasi` S1/S2/S3a), audit storage/network, `tsc`/`eslint` bersih | Edge & Firefox + screenshot manual tetap ditandai `⬜` untuk dijalankan di desktop pengguna. | Uji manual Edge/Firefox; lanjut Fase 8a (Deliverable) |
| 2026-12-18 | 8a | Membuat `README.md` (instalasi, env, menjalankan, test, fixture, status OA-01/OA-02, keterbatasan, catatan deploy) dan draf `docs/laporan-teknis.md` (≤ 5 halaman); memverifikasi seluruh suite test (`60` FE + `8` BE), `tsc`, `eslint`, dan `build` | Video demo (≤ 5 menit) dan penyisipan screenshot 3 browser ke laporan PDF memerlukan tindakan manual pengguna; Fase 8b menunggu konfirmasi pengampu. | Rekam video demo, uji Edge/Firefox, ekspor laporan |
| 2026-12-18 | 8b | Deploy frontend ke Vercel (`https://kripto-proyek-uas.vercel.app`) dengan `frontend/vercel.json` (SPA rewrite & header keamanan), verifikasi HTTP 200 `/verifikasi`, serta uji E2E browser (S1/S2/S3a, `/kunci`, `/direktori`) | Backend SQLite belum dideploy ke host Node bervolume persisten dan `VITE_API_BASE_URL` belum diisi, sehingga `/direktori` menampilkan `ERR-16` secara terkelola sementara alur kripto lokal berjalan penuh lewat HTTPS. | Deploy backend ke Render/Railway/Fly.io bila fitur direktori online diperlukan |
| 2026-12-18 | 8a | Menyusun laporan teknis lengkap (`docs/laporan-teknis.md` ≤ 5 halaman) beserta 3 tangkapan layar pengujian S1/S2/S3a dari URL produksi Vercel (`docs/screenshots/s1-valid.png`, `s2-tampered.png`, `s3-wrong-key.png`) | Tangkapan layar Chromium sudah tersemat; ekspor PDF, uji manual Edge/Firefox, dan video demo tetap dilakukan oleh pengguna. | Ekspor PDF laporan & rekam video demo |

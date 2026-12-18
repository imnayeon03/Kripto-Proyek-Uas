# AGENTS.md — Aplikasi Web Tanda Tangan Digital Dokumen (SHA-256 + ECDSA P-256)

Panduan untuk AI coding agent. Baca seluruhnya sebelum menulis kode. Singkat dan bersifat mengikat; detail ada di dokumen sumber.

## 1. Ringkasan Proyek

Aplikasi web edukatif: generate kunci ECDSA P-256, tanda tangan dokumen (detached signature JSON), verifikasi, dan panel inspeksi kripto. **Semua kripto dan pemrosesan dokumen di browser (Web Crypto).** Backend hanya direktori public key (Express + SQLite). Bukan tanda tangan elektronik tersertifikasi.

Stack tetap (jangan diganti): React + TS + Vite + Tailwind · Node + Express + TS · SQLite · Web Crypto API.

## 2. Dokumen Sumber (hierarki kebenaran)

Letakkan di `docs/`. Bila ada konflik, yang lebih atas menang:

1. `project-overview.md` (Ov): baseline keputusan
2. `requirements.md` (Req): FR/NFR/CR/ERR/BR/DR, test case
3. `architecture.md` (Arch): struktur folder, layer, kontrak API
4. `cryptography-specification.md` (CS): **acuan tunggal kripto + test vector (§14)**
5. `ui-ux-specification.md` (UX): **acuan tunggal tampilan, teks UI normatif, dan pola interaksi**
6. `implementation-plan.md`: urutan fase kerja
7. `track-progress.md`: pelacak status

Untuk perilaku kripto/keamanan, CS/Req menang atas UX. Untuk tata letak, redaksi teks, dan interaksi, UX menang.

Jangan baca semua dokumen penuh setiap tugas. Buka hanya bagian yang relevan:

| Tugas | Baca |
|---|---|
| Modul `crypto/*` | CS §4–10, §14, §15; Arch §8.6 |
| Backend | Arch §7, §9, §10; Req DR-02, DR-07, ERR-12…25 |
| Halaman/komponen/hook | UX bagian halaman (§8) + §7 komponen + §9 teks wajib; Arch §6, §8.A–D; Req FR terkait |
| Komponen bersama (`components/`) | UX §6 token, §7 katalog, §12 aksesibilitas |
| Teks UI, peringatan, pesan | UX §9 (salin persis), §10; Req §9 untuk ERR |
| Pemeriksaan UI akhir | UX §14 (kriteria penerimaan) |
| Error/pesan | Req §9 (katalog ERR); CS §13 |
| Test | CS §14; Req §10 |

Jangan mengubah keputusan di dokumen sumber. Bila menemukan konflik atau celah, **berhenti dan tanya** (lihat §9), jangan memutuskan diam-diam.

## 3. Aturan Mutlak (pelanggaran = cacat)

**Kripto**
1. Hanya `crypto.subtle` (SHA-256, ECDSA P-256). Tanpa pustaka kripto pihak ketiga, tanpa `Math.random()` di jalur kripto.
2. `sign()`/`verify()` selalu menerima **byte payload kanonis**, bukan digest dokumen. Parameter `{name:"ECDSA", hash:"SHA-256"}`.
3. Satu fungsi `buildCanonicalPayload(fields)` dipakai signing **dan** verifikasi. Perakitan 8 field eksplisit dalam urutan: `formatVersion, documentHash, hashAlgorithm, signatureAlgorithm, curve, timestamp, signerDisplayName, publicKeyFingerprint`. JSON ringkas, UTF-8 tanpa BOM. **Dilarang** `JSON.stringify(obj)` yang bergantung urutan properti. `documentHash` di payload = string hex, bukan objek.
4. Verifikasi memakai **Opsi A**: `documentHash` dan `publicKeyFingerprint` pada payload diambil dari hasil hitung verifikator, bukan dari JSON.
5. Signature = 64 byte P1363 (`r‖s`), Base64url tanpa padding, 86 karakter, karakter akhir ∈ `A Q g w`. Validasi panjang/encoding **sebelum** memanggil `verify()`.
6. Parsing ketat, tolak jangan koreksi: hex lowercase saja, timestamp regex + round-trip `toISOString()`, field JSON tak dikenal → FORMAT TIDAK DIDUKUNG.
7. Public key: DER harus 91 byte dan re-ekspor `exportKey("spki")` identik byte (CS-03).
8. Signing wajib diikuti verifikasi mandiri; gagal → ERR-03, tanpa unduhan.
9. Status diturunkan oleh `deriveStatus()` murni: VALID ⇔ METADATA, HASH, FINGERPRINT, ECDSA semuanya lulus. Tidak pernah menetapkan VALID manual.

**Private key & data**
10. Private key tidak boleh ada di: request jaringan, Web Storage/IndexedDB/cookie, DOM, `console`, log, pesan error. `signingKey` = `CryptoKey` non-extractable (`["sign"]`).
11. Dokumen, signature JSON, hasil verifikasi, `documentHash` tidak pernah dikirim ke backend. Body publikasi tepat 5 field.
12. DB hanya tabel `public_keys` (DR-02). Backend menolak body yang memuat `PRIVATE KEY`. Tidak ada endpoint signing/verifikasi/multipart.

**UI**
13. Data tak tepercaya (nama, JSON, respons direktori) dirender sebagai teks. Dilarang `dangerouslySetInnerHTML`.
14. Dilarang kata "terverifikasi", "terpercaya", "resmi" untuk record direktori. Jangan klaim secure memory erasure, identitas hukum, atau trusted timestamp.
15. Label status persis: `VALID`, `TIDAK VALID`, `FORMAT TIDAK DIDUKUNG` (teks + ikon, bukan warna saja). UI berbahasa Indonesia.
16. Teks wajib di UX §9 (dua peringatan private key, pernyataan makna VALID, peringatan kunci tertanam, banner self-asserted, pengungkapan publikasi, batasan) **disalin persis**, selalu terlihat, tidak di balik tooltip/accordion. Jangan memparafrase atau mengarang redaksi baru.
17. `StatusBadge` hanya untuk hasil verifikasi (`kind: "report"`). Error input tampil sebagai `Alert` tanpa status.
18. Tidak ada pratinjau dokumen (`<img>`, `<iframe>`, object URL untuk dokumen) dan tidak ada PEM private key di DOM.
19. Kata terlarang di UI (UX §9.9) nol temuan, termasuk "mengenkripsi hash", "mendekripsi signature", "terverifikasi/terpercaya/resmi" untuk direktori.

## 4. Struktur Repo

Ikuti Arch §6.1 dan §7.1 apa adanya; jangan menambah layer.

```
digital-signature/
├─ frontend/   src/{pages,features,crypto,lib,components,types}
├─ backend/    src/{routes,controllers,services,repositories,validation,middleware,db,errors}
├─ fixtures/   original.txt tampered.txt other.txt alice.*.pem sample.sig.json
├─ docs/
└─ README.md
```

- `frontend/src/crypto/` **tanpa** React/DOM/`fetch`/Web Storage/`console`. Fungsi murni/async yang bisa diuji tanpa render.
- `fetch` hanya di `lib/apiClient.ts`. Hook fitur tidak menyentuh `crypto.subtle` langsung.
- Halaman tipis; alur multi-langkah di hook `use*` dengan `useReducer`. Tanpa Redux/Zod/ORM/React Query.
- Satu file test `*.test.ts` bersebelahan dengan modulnya.
- `components/` memuat komponen bersama dari UX §7 (`Button`, `Field`, `FilePicker`, `Alert`, `StatusBadge`, `CheckList`, `HexValue`, `ErrorBoundary`, `CryptoGate`) dan `icons.tsx` (SVG inline). Bangun komponen ini lebih dulu (awal Fase 3), lalu pakai ulang di semua halaman.
- Gaya hanya dengan kelas Tailwind sesuai token UX §6. Tanpa atribut `style` inline (CSP), tanpa CSS-in-JS, tanpa pustaka ikon/UI.

## 5. Dependensi

Hanya yang tercantum di Arch §3.2: `react-router-dom`, `better-sqlite3`, `cors`, `express-rate-limit`, `helmet`, `vitest`, `supertest`, `eslint`, `typescript` (+ Playwright bila waktu ada). **Jangan menambah dependensi baru** tanpa persetujuan. Komponen UI dan ikon dibuat sendiri (UX §6.4, §7); tidak ada pustaka UI, ikon, atau font eksternal. Gunakan lockfile (`npm ci`).

## 6. Perintah

Sesuaikan bila skrip berbeda; perbarui bagian ini saat Fase 0 selesai.

```bash
# di frontend/ dan backend/
npm ci
npm run dev           # server dev
npm test              # vitest
npx tsc --noEmit      # wajib bersih
npx eslint .          # wajib bersih
npm run build
```

Konfigurasi lewat env (lihat `.env.example`): backend `PORT, DATABASE_PATH, FRONTEND_ORIGIN, RATE_LIMIT_READ_PER_MIN, RATE_LIMIT_WRITE_PER_MIN, TRUST_PROXY`; frontend `VITE_API_BASE_URL`. Jangan hard-code.

## 7. Alur Kerja

**Urutan fase** (detail di `implementation-plan.md`): 0 Setup → 1 Crypto core (**kritis, bekukan setelah hijau**) ∥ 2 Backend → 3 Kerangka + Kunci → 4 Signing → 5 Verifikasi + Inspeksi → 6 Direktori UI → 7 Pengujian penerimaan → 8 Deliverable.

Prinsip:
- **Kripto dulu, UI belakangan.** Jangan membuat halaman React sebelum Fase 1 lulus test vector.
- **Hanya Must.** Item ★/Should/Could dan daftar pemangkasan (Plan §5) dikerjakan hanya bila murah dan tidak mengganggu Must.
- Kerjakan **satu modul/satu fase per langkah**; tulis kode + unit test bersamaan; jalankan test sebelum lanjut.
- Perubahan kecil dan terfokus; jangan refactor di luar tugas.
- Sebelum selesai: `tsc --noEmit`, `eslint`, `vitest` hijau.
- Setelah selesai satu item: **centang di `track-progress.md`** dan tambah baris log harian. Jangan mencentang bila test belum hijau.

Untuk Fase 3–6 (UI): kerjakan komponen bersama dulu, lalu halaman sesuai UX §8 (kunci → tanda tangan → verifikasi → direktori). Setiap halaman mencakup keadaan kosong, sibuk, hasil, dan error. Jangan menambah layar, wizard, atau animasi di luar UX.

**Definition of done per tugas:** requirement terkait terpenuhi · test otomatis ada dan hijau · lint/tsc bersih · tidak ada pelanggaran §3 · progres diperbarui. Untuk tugas UI, tambahkan: butir UX §14 yang relevan terpenuhi (navigasi keyboard, status teks+ikon, tanpa scroll horizontal pada 360 px) dan teks wajib identik dengan UX §9.

## 8. Testing

Fixture otomatis dari CS §14 (VEC-01…08). Nilai kunci yang sering dipakai:

- Fingerprint Alice: `7e4ad5a8beb683eceade0e4b4d596a3f2bb4e200119de4b538cdd5c00daa93e4`
- SHA-256 `original.txt` (52 byte, berakhir LF): `e83421d09097ceda4cb574a9601f5fd49c1162bfc588cc1b59812292342a071d`
- Payload VEC-04 = 333 byte; VEC-04b (`Alice "A" \ Ünï`) = 348 byte, harus sama byte-per-byte dengan CS §8.5/8.6.
- Skenario yang wajib: S1 → **VALID**; S2 (`tampered.txt`) → **TIDAK VALID** (HASH gagal, ECDSA false); S3a (kunci Charlie) dan S3b (signature `other.txt`) → **TIDAK VALID**.

Aturan uji:
- Signature ECDSA tidak deterministik: **verifikasi**, jangan bandingkan byte antar-eksekusi.
- Wajib: spy `subtle.sign` (data = byte payload, hasil 64 byte); uji semua 3⁴ kombinasi `deriveStatus`; kasus negatif (signature 63/65 byte, huruf akhir bukan `A Q g w`, hex uppercase, timestamp `2026-02-30`, field ekstra, versi 2.0, P-384).
- Backend: Vitest + supertest + SQLite sementara; 201/409/400/404/413/415/429; wildcard `LIKE` ter-escape; injeksi SQL tidak berefek.
- Kunci fixture berlabel "HANYA UNTUK UJI"; jangan dipakai di luar test.

## 9. Kapan Harus Bertanya

Berhenti dan tanya sebelum melanjutkan bila:
- Dokumen sumber saling bertentangan atau tidak menentukan perilaku yang dibutuhkan.
- Perlu menambah dependensi, endpoint, kolom DB, atau kode ERR baru.
- Perlu mengubah serialisasi payload, urutan field, atau Opsi A (OA-01/OA-02): perubahan membatalkan seluruh signature lama.
- Ada ketidakpastian perilaku Web Crypto antar-browser yang tidak tercakup CS.

Bila tidak ada hambatan, buat asumsi terkecil yang aman, catat satu baris di log `track-progress.md`, dan lanjut. Jangan bertanya untuk hal yang sudah dijawab dokumen sumber.

## 10. Gaya Kode

- TypeScript `strict`; tanpa `any` kecuali dijustifikasi komentar.
- Nama berkas/fungsi/kode dalam bahasa Inggris sesuai Arch; teks UI, pesan error, komentar dan README dalam bahasa Indonesia.
- Pesan error memakai katalog ERR (Req §9): kode + pesan + petunjuk; tanpa `error.message` mentah, PEM, stack trace, atau isi dokumen. `DOMException` dipetakan lewat `mapDomException`.
- Hasil verifikasi gagal adalah **nilai** (`VerificationReport`), bukan eksepsi. Error input = `input-error` tanpa status.
- SQL hanya di `repositories/`, selalu parameterized.
- Komentar hanya untuk "mengapa", terutama alasan keamanan/kripto dengan rujukan (mis. `// CS-03`).
- Lint wajib melarang: `Math.random` dan `console.*` di `src/crypto/**`, `dangerouslySetInnerHTML`.

**UI/UX (ringkas; detail di UX)**
- Rute dan judul `h1` tetap: `/` · `/kunci` · `/tanda-tangan` · `/verifikasi` · `/direktori` · `*` (UX §4).
- Semua status dan hasil pemeriksaan = teks + ikon; kontras teks ≥ 4,5:1; fokus selalu terlihat; target klik ≥ 44 px.
- Setiap input berubah → kirim `INPUT_CHANGED` dan kosongkan hasil, inspeksi, serta tombol unduh.
- Tombol aksi menunjukkan keadaan sibuk (`aria-busy`, input `disabled`); klik ganda tidak boleh menghasilkan dua operasi.
- Nilai kripto: `font-mono break-all`; fingerprint boleh dikelompokkan secara visual, tetapi nilai data, salin, dan perbandingan tanpa pemisah.
- Konfirmasi destruktif dibuat inline atau dialog sendiri, bukan `window.confirm`. Dialog: fokus terkunci, `Esc` = batal.
- Nama tampilan dari sumber tak tepercaya dibungkus `<bdi dir="auto">` dan dirender sebagai teks.
- Setelah hasil atau error muncul, pindahkan fokus ke judul hasil atau `Alert`.
- Halaman Sign/Verify memuat catatan privasi "Dokumen diproses di browser Anda dan tidak diunggah." (UX §9.8).

## 11. Efisiensi untuk Agent

- Mulai tiap sesi dengan membuka `track-progress.md`, lanjutkan item belum selesai berikutnya sesuai urutan fase.
- Gunakan rujukan ID (`FR-04.09`, `CR-10`, `ERR-03`, `TC-SIGN-07`) untuk menemukan persyaratan dan test; jangan mencari dengan membaca ulang seluruh dokumen.
- Satu perubahan, satu verifikasi: jalankan test terkait, bukan seluruh suite, sampai akhir tugas.
- Untuk teks UI, salin dari UX §9 dan label tombol dari UX §9.10; jangan menulis ulang. Buat satu berkas konstanta teks (mis. `lib/copy.ts`) agar mudah diuji dengan grep/snapshot (UX-AC-12).
- Jangan membuat dokumentasi, abstraksi, atau fitur yang tidak diminta. Jangan "memperbaiki" dokumen sumber.
- Laporan akhir tugas: apa yang diubah, test yang dijalankan beserta hasilnya, asumsi yang dibuat, dan item progres yang dicentang. Singkat.

## 12. Deliverable (Fase 8)

README (instalasi, env, menjalankan, test, keterbatasan, status OA-01/OA-02), fixture demo, video ≤ 5 menit, laporan ≤ 5 halaman. Deploy HTTPS (8b) dilewati bila pengampu menyetujui demo lokal (`http://localhost` sudah secure context).

Keterbatasan yang harus tertulis di README/UI: bukan tanda tangan tersertifikasi; nama direktori self-asserted; timestamp = klaim jam browser; tanpa revokasi/anti-replay; non-extractable tidak mencegah penyalahgunaan `sign()` oleh kode berbahaya di halaman.

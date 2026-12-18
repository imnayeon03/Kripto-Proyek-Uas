# Software Architecture Document — Aplikasi Web Tanda Tangan Digital Dokumen (SHA-256 + ECDSA P-256)

## 1. Document Information

| Atribut | Nilai |
|---|---|
| Nama dokumen | Software Architecture Document (`architecture.md`) |
| Produk | Aplikasi Web Tanda Tangan Digital Dokumen (SHA-256 + ECDSA P-256) |
| Versi | 1.0 (Draft untuk review) |
| Tanggal | 11 Desember 2026 |
| Pembaca sasaran | AI coding agent, developer, penguji, pengampu tugas |
| Bahasa | Indonesia formal; istilah teknis baku dipertahankan |

### 1.1 Tujuan

Dokumen ini menjelaskan bagaimana sistem dibangun: komponen, tanggung jawab, interaksi, aliran data, batas kepercayaan, dan mekanisme yang mewujudkan requirement. Dokumen ini adalah pedoman struktur sebelum implementasi kode dimulai. Dokumen ini **tidak** berisi source code aplikasi dan **tidak** mengubah keputusan teknologi maupun spesifikasi kriptografi yang telah ditetapkan.

### 1.2 Referensi dokumen

| Kode | Dokumen | Cara dirujuk |
|---|---|---|
| Ov | `project-overview.md` v1.0 (10 Desember 2026) | "Ov §6.3" |
| Req | `requirements.md` v1.0 (11 Desember 2026) | ID langsung: `FR-04.08`, `CR-10`, `ERR-14`, `A-04`, `OI-02` |
| Std | NIST FIPS 186-5; NIST SP 800-186; W3C Web Cryptography API; RFC 4648 §5; RFC 7468; RFC 5958; RFC 5480; IEEE P1363; OWASP File Upload Cheat Sheet | — |

### 1.3 Hierarki sumber kebenaran

1. Ketentuan eksplisit dokumen tugas (sebagaimana dirujuk Ov).
2. Keputusan baseline Ov.
3. Req (turunan, asumsi `A-nn`, open issue `OI-nn`).
4. Dokumen ini. Keputusan arsitektur tambahan ditandai **[AD-nn]** (lihat ADR, Bagian 15) atau **[OA-nn]** bila masih perlu validasi (Bagian 17).

### 1.4 Hasil analisis konsistensi Ov dan Req

Sesuai instruksi, ketidakkonsistenan **tidak diselesaikan diam-diam**. Tabel berikut mencatat temuan, dampak, dan perlakuan di arsitektur. Temuan K-01 s.d. K-05 dan K-08 berdampak pada implementasi.

| ID | Temuan | Dampak pada arsitektur | Perlakuan |
|---|---|---|---|
| K-01 | Ov §5.4 langkah 6 ("rekonstruksi payload dari field yang telah divalidasi") dan Ov §11 Skenario 2 ("ECDSA verification gagal") hanya konsisten bila payload verifikasi dibangun dari hash hasil hitung ulang verifikator. Bila payload dibangun dari `documentHash` di JSON, ECDSA justru `true` pada dokumen termodifikasi dan hanya pemeriksaan HASH yang gagal. Req telah mencatat ini sebagai `A-04`/`OI-02`. | Menentukan masukan modul `verify` dan isi tampilan Skenario 2 | Arsitektur mengadopsi **A-04**: `documentHash` dan `publicKeyFingerprint` pada payload verifikasi diambil dari hasil hitung verifikator. Status akhir (TIDAK VALID) identik pada kedua opsi. Builder payload dibuat menerima field eksplisit sehingga perubahan opsi hanya mengubah pemanggil, bukan builder. **Perlu persetujuan (OA-01).** |
| K-02 | Ov §6.3 melarang field tambahan, tetapi Ov §5.3 langkah 6 menyebut "aturan serialisasi kanonis proyek" tanpa sintaks. Req `A-01` mengisinya (JSON ringkas, urutan tetap, UTF-8 tanpa BOM). | Mengubah semua signature bila berubah | Mengadopsi A-01 (bukan RFC 8785/JCS, karena urutan key tetap, bukan terurut leksikografis). **Perlu persetujuan (OA-02).** |
| K-03 | Ov §5.2 menyatakan kunci "hanya di memori selama proses yang diperlukan" dan referensi key extractable dilepas setelah ekspor. Req FR-04.12 (kunci sesi dipakai langsung) dan FR-01.05 (unduhan private key setelah generate) mengharuskan material tertentu bertahan sampai pengguna mengunduh. | Menentukan masa hidup `CryptoKey` non-extractable dan Blob PEM di state sesi | `CryptoKey` non-extractable bertahan selama sesi. Blob PEM private key bertahan **hanya sampai diunduh atau dihapus** (Bagian 8.A). Keterbatasan dicatat **(OA-03)**. |
| K-04 | Req merujuk "Ov §2.5" (FR-07.11, matriks 11.1) dan "aturan 10 tugas" (FR-08.08), yang tidak ada di Ov (Bagian 2 Ov berisi daftar tujuan bernomor, bukan sub-bagian 2.5). | Hanya traceability | Dicatat sebagai salah rujuk; kebutuhan tetap dipenuhi. Tidak berdampak pada desain. |
| K-05 | Req FR-08.07 dan DR-05 mencantumkan HTTP **415**, serta rute tidak dikenal akan menghasilkan 404, tetapi katalog ERR-01…ERR-25 tidak memiliki kode untuk keduanya. | Respons error backend perlu kode untuk dua kondisi ini | Usulan penambahan: `UNSUPPORTED_MEDIA_TYPE` (415) dan `ROUTE_NOT_FOUND` (404). Ditandai sebagai perluasan katalog **(OA-06)**; tidak mengubah kode ERR yang ada. |
| K-06 | Penomoran Req memiliki celah: `TC-VER-17` dan `A-20` tidak ada. | Tidak ada | Diabaikan; tidak berdampak. |
| K-07 | Urutan key pada contoh JSON signature Ov §6.6 (`signatureAlgorithm` sebelum `hashAlgorithm`) berbeda dengan urutan payload kanonis Ov §6.3 (`hashAlgorithm` sebelum `signatureAlgorithm`); `documentHash` berupa objek di JSON tetapi string di payload. | Jebakan implementasi | Bukan konflik. Urutan berkas JSON tidak berpengaruh (FR-05.04). Pembangun payload memakai urutan Ov §6.3 secara eksplisit, bukan urutan berkas. |
| K-08 | Req CR-22 mewajibkan "hanya Web Crypto untuk SHA-256/ECDSA", sedangkan FR-03.03/03.04 mewajibkan **server** mem-parse SPKI dan menghitung ulang fingerprint SHA-256. | Backend perlu primitif hash dan parser kunci | Interpretasi: CR-22 berlaku untuk operasi signing/verification/hashing dokumen di **klien**. Server memakai modul bawaan `node:crypto` (bukan pustaka pihak ketiga, bukan implementasi kustom) **hanya untuk memvalidasi data publik**. Server tidak pernah menandatangani atau memverifikasi signature. **Perlu konfirmasi (OA-09).** |

Tidak ditemukan konflik pada pilihan teknologi, algoritma, kurva, format kunci, maupun format signature antara Ov dan Req.

---

## 2. Architectural Overview

### 2.1 Gambaran umum

Sistem terdiri dari tiga bagian:

1. **Frontend SPA** (React + TypeScript) di browser pengguna. Seluruh pemrosesan dokumen dan **seluruh operasi kriptografi** (hash, generate key, sign, verify) dijalankan di sini melalui Web Crypto API.
2. **Backend API** (Node.js + Express + TypeScript) yang sempit fungsinya: direktori public key. Backend tidak mengetahui dokumen, private key, maupun signature.
3. **Database SQLite** yang memuat satu tabel `public_keys` berisi data publik.

Hasil signing berupa **detached signature JSON** yang diunduh ke perangkat pengguna dan dapat diverifikasi kemudian tanpa server (kecuali bila kunci diambil dari direktori).

### 2.2 Architectural style dan alasan

| Gaya | Penerapan | Alasan |
|---|---|---|
| **Client-heavy SPA dengan thin API** | Logika bisnis dan kripto di klien; API hanya CRUD terbatas | Syarat Ov §1 dan §8.2: private key dan dokumen tidak boleh meninggalkan browser |
| **Layered architecture** di backend (route → controller → service → repository) | Pemisahan tanggung jawab HTTP, aturan bisnis, dan akses data | Skala kecil, mudah diuji, tidak memerlukan pola tambahan |
| **Functional core, imperative shell** di frontend | Modul `crypto/` berupa fungsi murni/asinkron tanpa React; UI hanya memanggil | NFR-MNT-02: logika kripto teruji tanpa render komponen |
| **Pipeline pemeriksaan independen** pada verifikasi | Empat pemeriksaan (METADATA, HASH, FINGERPRINT, ECDSA) dihitung terpisah, status diturunkan dari hasilnya | FR-06.11/06.14, NFR-INT-06 |

Tidak digunakan: microservices, message queue, ORM, state manager eksternal, GraphQL. Tidak ada kebutuhan yang membenarkannya.

### 2.3 Prinsip desain utama

| # | Prinsip | Konsekuensi konkret |
|---|---|---|
| P1 | **Kripto hanya di browser** | Tidak ada endpoint signing/verification; backend tidak mengimpor primitif kripto untuk tanda tangan |
| P2 | **Private key tidak pernah meninggalkan memori browser kecuali sebagai unduhan lokal oleh pengguna** | Tidak ada private key pada request, `console`, Web Storage, DOM, atau DB |
| P3 | **Kunci signing non-extractable** | Re-import PKCS#8 sebagai `extractable=false`, usage `["sign"]` |
| P4 | **Satu-satunya jalur kripto adalah Web Crypto** | Tanpa pustaka kripto pihak ketiga; algoritma/kurva berupa konstanta, bukan dari input |
| P5 | **Status diturunkan, bukan ditetapkan** | VALID hanya dari fungsi murni atas empat hasil pemeriksaan |
| P6 | **Validasi ketat, tanpa koreksi diam-diam** | Hex huruf besar ditolak, bukan dinormalkan (NFR-INT-05) |
| P7 | **Tidak mengklaim identitas terverifikasi** | Nama direktori self-asserted; fingerprint adalah identitas teknis |
| P8 | **Nilai inspeksi berasal dari komputasi aktual** | Panel membaca objek hasil modul kripto, bukan konstanta |
| P9 | **Proporsional** | Struktur direktori datar, dependensi minimal |

### 2.4 Batas sistem

**Di dalam sistem:** frontend SPA, backend direktori, database SQLite, serta penggunaan Web Crypto milik browser.

**Di luar sistem:** identitas hukum penandatangan, CA/X.509, TSA, PAdES, enkripsi dokumen, penyimpanan dokumen, autentikasi akun, dan kanal tepercaya untuk pencocokan fingerprint (di luar aplikasi).

### 2.5 Hubungan frontend, backend, dan database

```
Frontend ──HTTPS/JSON──▶ Backend API ──SQL parameterized──▶ SQLite
   │                        (hanya data publik)
   └── Web Crypto (lokal, tanpa jaringan): hash, generate, sign, verify
```

Frontend adalah satu-satunya klien API. Database hanya diakses oleh backend. Satu-satunya data yang melintasi jaringan adalah lima field publikasi dan parameter pencarian (Req Bagian 2.4).

---

## 3. Technology Stack

Stack ditetapkan Ov §4 dan **tidak diganti**. Kolom "Dependensi tambahan" memuat pustaka kecil yang dibutuhkan stack tersebut; semuanya opsional-tereplace dan harus dijustifikasi bila ditambah lagi.

### 3.1 Teknologi tetap

| Teknologi | Peran | Alasan | Tanggung jawab |
|---|---|---|---|
| React.js + TypeScript | Pustaka UI dan bahasa frontend | Komposisi komponen; tipe memisahkan halaman, alur kripto, validasi, API client (Ov §4) | Render UI, orkestrasi alur, state UI |
| Vite | Build tool/dev server | Cepat, mendukung TS, output statis | Bundling, env `VITE_*`, build produksi |
| Tailwind CSS | Styling | Antarmuka responsif tanpa kompleksitas desain (NFR-USA-04) | Utility class; tanpa CSS-in-JS runtime (kompatibel CSP) |
| Node.js + Express.js + TypeScript | Runtime dan framework backend | Ringan, cocok untuk API direktori | Routing, middleware, validasi, error handling |
| REST API JSON | Protokol | Sederhana, mudah diuji | Kontrak Bagian 10 |
| SQLite | Penyimpanan | Cukup untuk direktori prototipe tanpa server DB terpisah | Satu berkas DB pada volume persisten |
| Web Crypto API (`SubtleCrypto`) | Mesin kripto | API bawaan browser; ECDSA P-256 dan SHA-256; nonce ditangani implementasi native | `digest`, `generateKey`, `exportKey`, `importKey`, `sign`, `verify` |
| SHA-256, ECDSA, P-256 (`secp256r1`) | Algoritma | Baseline Ov §4, §6 | — |
| PEM PKCS#8 / SPKI; IEEE P1363; Base64url; JSON | Format | Ov §4, §6.4–6.6 | — |
| HTTPS | Transport | Web Crypto membutuhkan secure context | TLS pada deployment |

### 3.2 Dependensi pendukung yang direkomendasikan

| Dependensi | Lokasi | Alasan | Catatan |
|---|---|---|---|
| `react-router-dom` | Frontend | Routing multi-halaman | Satu-satunya pustaka runtime frontend selain React |
| `better-sqlite3` | Backend | Driver SQLite sinkron, sederhana, mendukung prepared statement | Pustaka native; alternatif `node:sqlite` bila stabil pada versi Node target. Req tidak menetapkan driver (Req 12.3) **(OA-04)** |
| `cors` | Backend | CORS dengan allowlist origin (NFR-SEC-06) | — |
| `express-rate-limit` | Backend | Pembatasan request (NFR-SEC-07) | Penyimpanan in-memory cukup (satu instans) |
| `helmet` | Backend | Header keamanan dasar | — |
| `vitest`, `@playwright/test` | Dev | Unit/integrasi dan E2E lintas browser (NFR-COM-01) | Dev-only; alat uji bebas (Req 10.1 butir 4) |
| `eslint`, `typescript` | Dev | NFR-MNT-01, MNT-05 | Mode `strict` |

**Tidak ditambahkan dengan sengaja:** Redux/Zustand, React Query, ORM (Prisma/TypeORM), pustaka validasi skema (Zod/Ajv), pustaka kripto (noble/forge/jsrsasign), pustaka UI komponen, `morgan` (log dibuat sendiri tanpa body). Validator skema untuk JSON signature dan body API ditulis manual karena skemanya tetap dan kecil, serta harus ketat menolak field tak dikenal (A-15).

---

## 4. System Context Diagram

```mermaid
flowchart LR
    Alice["Alice<br/>Penandatangan"]
    Bob["Bob<br/>Verifikator"]

    subgraph Perangkat["Perangkat pengguna - zona privat"]
        FS["Berkas lokal<br/>dokumen, kunci PEM, signature JSON"]
        subgraph Browser["Browser"]
            FE["Frontend SPA<br/>React + TypeScript"]
            WC["Web Crypto API<br/>SubtleCrypto"]
        end
    end

    subgraph Server["Server aplikasi - zona publik"]
        API["Backend API<br/>Express + TypeScript"]
        DB[("SQLite<br/>tabel public_keys")]
    end

    Alice -->|"memilih dokumen dan kunci, generate, sign"| FE
    Bob -->|"memilih dokumen, signature, kunci, verify"| FE
    FS <-->|"baca byte, unduh kunci dan signature"| FE
    FE <-->|"digest, generateKey, import/export, sign, verify"| WC
    FE -->|"HTTPS JSON: publikasi dan pencarian public key SAJA"| API
    API -->|"SQL parameterized"| DB
```

### 4.1 Interaksi dan tanggung jawab entitas

| Entitas | Tanggung jawab | Bukan tanggung jawab |
|---|---|---|
| **Alice** | Membuat kunci, menjaga private key, memublikasikan public key (opsional), menandatangani, mendistribusikan dokumen + signature | — |
| **Bob** | Memilih dokumen, signature, dan public key; membaca hasil; mencocokkan fingerprint lewat kanal lain | — |
| **Frontend SPA** | UI, validasi berkas, seluruh kripto, pembuatan/pembacaan signature JSON, panel inspeksi, klien API | Menyimpan data persisten |
| **Web Crypto API** | Primitif SHA-256, ECDSA P-256, pembangkitan acak aman, nonce ECDSA | Format PEM, logika bisnis |
| **Backend API** | Validasi, penyimpanan, pencarian public key; rate limit; CORS | Menerima dokumen/private key/signature; signing; verifikasi; mengklaim identitas |
| **Public key directory** | Peran logis yang diwujudkan Backend API + tabel `public_keys` | Bertindak sebagai CA |
| **Database** | Persistensi record publik dan integritas (UNIQUE/CHECK) | Menyimpan data lain |

---

## 5. High-Level Architecture

```mermaid
flowchart TB
    subgraph Client["Browser"]
        subgraph L1["Presentation layer"]
            PG["pages/ dan components/"]
        end
        subgraph L2["Application layer"]
            FT["features/ - hooks alur kerja, key session, reducer status"]
            LIB["lib/ - fileGuard, download, apiClient, errors"]
        end
        subgraph L3["Cryptographic processing layer"]
            CR["crypto/ - hash, encoding, pem, keys, payload, sign, verify, signatureFile, inspect"]
            WC["Web Crypto API - SubtleCrypto"]
        end
    end

    subgraph Srv["Server"]
        subgraph L4["API layer"]
            MW["middleware: CORS, rate limit, body limit, error handler"]
            RT["routes dan controllers"]
            SV["services - aturan bisnis dan validasi"]
        end
        subgraph L5["Data access layer"]
            RP["repositories - SQL parameterized"]
        end
        subgraph L6["Database layer"]
            DB[("SQLite")]
        end
    end

    PG --> FT
    FT --> CR
    FT --> LIB
    CR --> WC
    LIB -->|"HTTPS JSON"| MW
    MW --> RT --> SV --> RP --> DB
```

### 5.1 Tanggung jawab dan aturan komunikasi antarlayer

| Layer | Tanggung jawab | Boleh memanggil | Dilarang |
|---|---|---|---|
| **Presentation** | Render, input pengguna, tampilan status/inspeksi (teks, bukan HTML mentah) | Application layer | Memanggil `crypto.subtle` atau `fetch` langsung |
| **Application** | Orkestrasi alur sign/verify/publish; state sesi kunci; pembersihan hasil saat input berubah; pemetaan error ke UI | Crypto layer, `lib/` | Mengimplementasikan algoritma kripto |
| **Cryptographic processing** | Semua logika kripto dan format (PEM, Base64url, payload, signature JSON, verifikasi, inspeksi); fungsi tanpa dependensi React/DOM | Web Crypto API saja | `fetch`, Web Storage, `console` dengan data kunci, `Math.random` |
| **API** | HTTP, validasi input, aturan bisnis direktori, pemetaan error → HTTP | Data access layer | Menerima/menyimpan dokumen atau private key; logika kripto tanda tangan |
| **Data access** | Satu-satunya tempat SQL; query parameterized | Database | Logika bisnis, konkatenasi SQL |
| **Database** | Persistensi; constraint | — | — |

Komunikasi antarlayer hanya satu arah ke bawah. Tidak ada jalur dari frontend ke database, dan tidak ada jalur dari modul `crypto/` ke jaringan.

---

## 6. Frontend Architecture

### 6.1 Struktur direktori

```
frontend/
├─ index.html
├─ package.json  tsconfig.json  vite.config.ts  eslint.config.js
├─ tailwind.config.*  (atau konfigurasi Tailwind sesuai versi terpasang)
├─ .env.example                      # VITE_API_BASE_URL
├─ public/                           # statis, tanpa skrip pihak ketiga
├─ e2e/                              # skenario Playwright (TC-SC-01/02/03, dst.)
└─ src/
   ├─ main.tsx                       # bootstrap
   ├─ App.tsx                        # Router, KeySessionProvider, ErrorBoundary, CryptoGate
   ├─ pages/
   │  ├─ HomePage.tsx                # penjelasan singkat, batasan, tautan alur
   │  ├─ KeysPage.tsx                # generate/impor, unduh, publikasi
   │  ├─ SignPage.tsx
   │  ├─ VerifyPage.tsx
   │  ├─ DirectoryPage.tsx           # pencarian dan pembanding fingerprint
   │  └─ NotFoundPage.tsx
   ├─ features/
   │  ├─ keys/
   │  │  ├─ KeySessionContext.tsx    # state kunci sesi (Bagian 6.4)
   │  │  ├─ GenerateKeyPanel.tsx
   │  │  ├─ PrivateKeyImport.tsx
   │  │  ├─ KeyDownloadPanel.tsx     # tombol unduh + dua peringatan wajib
   │  │  └─ PublishDialog.tsx        # pengungkapan data + konfirmasi
   │  ├─ signing/
   │  │  ├─ SignForm.tsx
   │  │  ├─ useSigning.ts            # orkestrasi + reducer status
   │  │  └─ SignResult.tsx           # inspeksi + unduh .sig.json
   │  ├─ verification/
   │  │  ├─ VerifyForm.tsx
   │  │  ├─ PublicKeySourcePicker.tsx  # berkas lokal | direktori | tertanam
   │  │  ├─ useVerification.ts
   │  │  └─ VerifyResult.tsx         # StatusBadge, CheckList, pernyataan makna
   │  ├─ directory/
   │  │  ├─ DirectorySearch.tsx
   │  │  └─ KeyRecordCard.tsx        # nama self-asserted + peringatan
   │  └─ inspection/
   │     ├─ InspectionPanel.tsx
   │     ├─ HashDiff.tsx             # sorotan karakter hex berbeda
   │     └─ HexValue.tsx             # monospace, wrap, tombol salin
   ├─ crypto/                        # TANPA React/DOM; lihat Bagian 8.6
   │  ├─ constants.ts                # allowlist, ukuran, regex, versi format
   │  ├─ support.ts                  # cek secure context dan kemampuan (ERR-18)
   │  ├─ encoding.ts                 # hex, base64, base64url STRIKT
   │  ├─ pem.ts                      # encode/decode PEM (RFC 7468)
   │  ├─ hash.ts                     # sha256Hex(bytes)
   │  ├─ keys.ts                     # generate, export, import, fingerprint
   │  ├─ payload.ts                  # build + serialisasi payload kanonis
   │  ├─ sign.ts                     # signDocument()
   │  ├─ verify.ts                   # verifyDocument() + deriveStatus()
   │  ├─ signatureFile.ts            # tipe, validator ketat, builder JSON
   │  ├─ inspect.ts                  # pemisahan r/s, ringkasan untuk panel
   │  └─ errors.ts                   # CryptoError + pemetaan DOMException
   ├─ lib/
   │  ├─ fileGuard.ts                # ekstensi/ukuran/kosong/MIME + readBytes
   │  ├─ download.ts                 # Blob → unduhan, revoke URL, sanitasi nama
   │  ├─ apiClient.ts                # fetch tipis + pemetaan error API
   │  ├─ errors.ts                   # AppError, katalog ERR-xx (kode, pesan, petunjuk)
   │  └─ displayName.ts              # trim, NFC, validasi (dipakai UI dan crypto)
   ├─ components/                    # Button, Alert, FilePicker, StatusBadge,
   │                                 # ErrorBoundary, CryptoGate, Field
   ├─ types/                         # tipe API (record, error) dan hasil verifikasi
   └─ styles/index.css
```

Berkas uji unit diletakkan bersebelahan (`*.test.ts`) dengan modul yang diuji.

### 6.2 Component architecture dan pembagian tanggung jawab

Prinsip: halaman hanya merakit fitur; fitur memegang hook alur kerja; hook memanggil `crypto/` dan `lib/`; komponen presentasional tidak mengandung logika kripto.

| Lapisan | Contoh | Aturan |
|---|---|---|
| `pages/` | `SignPage` | Tipis (<~60 baris): menyusun komponen fitur |
| `features/*/Form` | `SignForm` | Mengumpulkan input, memanggil hook, menampilkan error dengan `Alert` |
| `features/*/use*.ts` | `useSigning` | Satu-satunya tempat alur multi-langkah; memakai `useReducer` |
| `components/` | `StatusBadge` | Murni presentasional; status wajib teks + ikon, bukan hanya warna (NFR-USA-02) |
| `inspection/` | `InspectionPanel` | Menerima objek `InspectionData` (dari `crypto/inspect.ts`), read-only |

Komponen yang tidak boleh membesar: `VerifyResult` dipecah menjadi `StatusBadge`, `CheckList`, dan `InspectionPanel`. Tidak ada komponen generik "Wizard", "FormBuilder", atau abstraksi serupa.

### 6.3 Routing

`react-router-dom` dengan `BrowserRouter`:

| Path | Halaman | Catatan |
|---|---|---|
| `/` | HomePage | Menyatakan batasan: bukan tanda tangan tersertifikasi |
| `/kunci` | KeysPage | Generate/impor, unduh, publikasi |
| `/tanda-tangan` | SignPage | UC-03/04 |
| `/verifikasi` | VerifyPage | UC-05/06 |
| `/direktori` | DirectoryPage | Pencarian kunci |
| `*` | NotFoundPage | — |

Hosting statis wajib memiliki fallback SPA ke `index.html` (Bagian 13). Navigasi antarhalaman dilakukan di sisi klien sehingga state kunci sesi bertahan; **reload** menghapusnya (FR-02.08).

### 6.4 State management strategy

Tanpa pustaka state eksternal. Tiga jenis state:

| Jenis | Mekanisme | Isi | Masa hidup |
|---|---|---|---|
| **Sesi kunci** (lintas halaman) | `KeySessionContext` (React Context + `useReducer`) | `signingKey: CryptoKey \| null` (non-extractable), `publicKeyPem`, `publicKeyFingerprint`, `privateKeyBlob: Blob \| null`, `privateKeyDownloaded: boolean` | Sampai reload atau aksi "Hapus kunci dari sesi" (FR-02.07) |
| **Alur kerja** (per halaman) | `useReducer` pada hook fitur | `idle → validating → working → done \| error`, hasil, error | Sampai input berubah |
| **Form** | `useState` lokal | File terpilih (objek `File`), teks nama, sumber kunci | Per komponen |

Aturan:

- **Pembersihan hasil (FR-08.08):** setiap perubahan input (dokumen, signature, kunci, nama) mengirim aksi `INPUT_CHANGED` yang mengosongkan hasil dan inspeksi.
- **Tidak ada penyimpanan persisten klien** (Web Storage, IndexedDB, cookie, Cache Storage) (FR-02.02, NFR-PRV-04).
- `privateKeyBlob` tidak pernah dirender; teks PEM private key tidak dimasukkan ke state sebagai `string` (FR-02.06). `signingKey` adalah objek `CryptoKey` opak.
- Guard `beforeunload` aktif bila `privateKeyBlob !== null && !privateKeyDownloaded` (FR-01.08).
- Konkurensi: tombol aksi dinonaktifkan selama status `working` (FR-04.11).

### 6.5 API communication

`lib/apiClient.ts` adalah satu-satunya tempat `fetch` dipakai.

| Aspek | Keputusan |
|---|---|
| Base URL | `import.meta.env.VITE_API_BASE_URL` (tanpa hard-code) |
| Opsi `fetch` | `credentials: "omit"`, `cache: "no-store"`, timeout 10 detik via `AbortController` |
| Header | `Content-Type: application/json` hanya untuk `POST` |
| Fungsi | `publishPublicKey(body5Field)`, `searchPublicKeys(q,page,pageSize)`, `getByFingerprint(fp)`, `getById(id)` |
| Pemetaan error | 400→ERR-20, 404→ERR-12, 409→ERR-15, 413→ERR-21, 415→`UNSUPPORTED_MEDIA_TYPE`, 429→ERR-17 (baca `Retry-After`), 5xx/jaringan/timeout→ERR-16, 500→ERR-25 |
| Pemeriksaan respons | Respons direktori divalidasi bentuknya; **fingerprint dihitung ulang** dari `publicKeyPem` dan dibandingkan (FR-03.11 → ERR-24) sebelum kunci dipakai |
| Larangan | Body publikasi dibangun dari tipe `PublishRequest` yang hanya memiliki lima field; modul ini tidak boleh menerima tipe key private atau `File` |

### 6.6 File handling

| Fungsi | Mekanisme |
|---|---|
| Pemilihan | `<input type="file">` dan drop area; tepat satu dokumen |
| Validasi (`fileGuard.validateDocument`) | Ekstensi terakhir case-insensitive ∈ `.pdf .docx .png .jpg .jpeg .txt`; 1 ≤ ukuran ≤ 10.485.760 byte; MIME tidak sesuai → peringatan non-blokir; nama dan MIME dianggap tidak tepercaya (FR-04.01) |
| Pembacaan | `file.arrayBuffer()` → `ArrayBuffer` tanpa dekode/normalisasi (FR-04.02); kegagalan → ERR-22 |
| Larangan | Tidak memakai `FileReader.readAsText`, `URL.createObjectURL` untuk dokumen, `<img>`/`<iframe>`/viewer, atau parsing isi (NFR-SEC-14) |
| Berkas lain | Signature JSON ≤ 65.536 byte dibaca sebagai teks UTF-8 ketat (`TextDecoder` dengan `fatal: true`); PEM ≤ 4.096 byte |
| Unduhan (`download.ts`) | `Blob` → `URL.createObjectURL` → klik anchor → `revokeObjectURL`; nama berkas disanitasi (`[A-Za-z0-9._-]`, selain itu `_`; maks. 100 karakter; fallback `dokumen`); tidak ada request jaringan |

Hashing 10 MB dilakukan melalui `crypto.subtle.digest` yang asinkron. Awalnya **tanpa Web Worker**; pengukuran long task (NFR-PER-03) memutuskan apakah `hash.ts` perlu dipindah ke worker (OA-08). Antarmuka `sha256Hex(bytes)` tidak berubah dalam kedua kasus.

### 6.7 Error handling di frontend

Lihat Bagian 14. Ringkasnya: setiap kegagalan dinyatakan sebagai `AppError` dengan kode katalog ERR; `ErrorBoundary` di akar menangkap eksepsi tak terduga dengan pesan generik; hasil verifikasi yang gagal **bukan** eksepsi melainkan nilai `VerificationReport`.

### 6.8 Integrasi cryptographic service

- `CryptoGate` (di `App.tsx`) memanggil `support.ts` saat startup: `window.isSecureContext`, `crypto.subtle`, dan probe `generateKey` ECDSA P-256. Bila gagal, menampilkan ERR-18 dan menonaktifkan seluruh tombol kripto (NFR-SEC-02, NFR-COM-03).
- Hook fitur memanggil fungsi `crypto/` dengan argumen murni dan menerima hasil terstruktur. Hook tidak pernah menyentuh `crypto.subtle` langsung.
- `crypto/` tidak mengimpor React, tidak memakai `fetch`, dan tidak menulis ke `console`.
- Aturan lint: larangan `Math.random` pada `src/crypto/**`, larangan impor pustaka kripto, larangan `console.*` pada jalur kunci (NFR-SEC-03, FR-02.05).

---

## 7. Backend Architecture

### 7.1 Struktur direktori

```
backend/
├─ package.json  tsconfig.json  eslint.config.js
├─ .env.example
├─ data/                       # berkas SQLite (di-gitignore; volume persisten saat deploy)
├─ src/
│  ├─ server.ts                # baca config, buka DB, migrate, listen, graceful shutdown
│  ├─ app.ts                   # susun middleware + router (dapat diuji tanpa listen)
│  ├─ config.ts                # env → objek config bertipe + validasi saat startup
│  ├─ routes/
│  │  ├─ index.ts              # mount /api/v1
│  │  ├─ publicKeys.routes.ts
│  │  └─ health.routes.ts
│  ├─ controllers/
│  │  └─ publicKeys.controller.ts   # HTTP in/out saja; tanpa SQL, tanpa aturan bisnis
│  ├─ services/
│  │  └─ publicKeys.service.ts      # alur publish/search/get, penanganan duplikat
│  ├─ repositories/
│  │  └─ publicKeys.repository.ts   # SELECT/INSERT parameterized
│  ├─ validation/
│  │  ├─ publishBody.ts        # skema 5 field eksak + aturan displayName
│  │  ├─ query.ts              # q, page, pageSize, fp, id
│  │  └─ publicKeyPem.ts       # parse SPKI P-256 + hitung fingerprint (node:crypto)
│  ├─ middleware/
│  │  ├─ security.ts           # helmet + header tambahan
│  │  ├─ cors.ts               # allowlist origin, expose Retry-After
│  │  ├─ rateLimit.ts          # limiter baca dan tulis
│  │  ├─ requestGuards.ts      # Content-Type 415, limit body 16 KB, parse JSON
│  │  ├─ requestLog.ts         # log tanpa body
│  │  ├─ notFound.ts
│  │  └─ errorHandler.ts       # pemetaan AppError → JSON error
│  ├─ db/
│  │  ├─ connection.ts         # buka DB, PRAGMA
│  │  └─ migrate.ts            # CREATE TABLE IF NOT EXISTS (idempoten)
│  ├─ errors/
│  │  └─ AppError.ts           # kode, status HTTP, pesan aman
│  └─ types/                   # PublicKeyRecord, PublishRequest, ErrorResponse
└─ tests/                      # integrasi API + SQLite sementara (TC-DIR-*)
```

### 7.2 Layer dan tanggung jawab

| Komponen | Tanggung jawab | Larangan |
|---|---|---|
| **Routing** | Memetakan `METHOD /path` ke controller; urutan `by-fingerprint/:fp` sebelum `/:id` | Logika |
| **Controller** | Mengambil parameter yang sudah tervalidasi, memanggil service, menetapkan status HTTP dan bentuk respons `{data}` | SQL, aturan bisnis |
| **Service** | Orkestrasi: normalisasi record (PEM kanonis dari DER), hitung ulang fingerprint, panggil repository, terjemahkan constraint violation → `AppError(409)` | HTTP object (`req`/`res`) |
| **Repository** | Prepared statement, `LIKE … ESCAPE`, paginasi, `COUNT`; hanya baris `status='active'` untuk pembacaan | Validasi bisnis |
| **Validation** | Fungsi murni; menolak, tidak mengoreksi | Efek samping |
| **Middleware** | Urutan: `security → requestLog → cors → rateLimit → requestGuards → router → notFound → errorHandler` | — |

`cors` ditempatkan **sebelum** `rateLimit` agar respons 429 tetap membawa header CORS dan dapat dibaca browser; header `Access-Control-Expose-Headers: Retry-After` dikirim agar UI dapat menampilkan waktu tunggu (ERR-17). Request `OPTIONS` tidak dihitung pada rate limit.

### 7.3 Validasi (ringkas; detail Bagian 10)

Urutan: rate limit → Content-Type (415) → ukuran body 16.384 byte (413) → parse JSON (400 bila rusak) → **keys tepat lima** → tipe/panjang field → `algorithm="ECDSA"`, `curve="P-256"` → `displayName` (trim, NFC, 1–64 code point, tanpa Cc/Zl/Zp) → penolakan penanda `PRIVATE KEY` di mana pun dalam string body → PEM tepat satu blok `PUBLIC KEY`, ≤ 4.096 byte → parse SPKI: `node:crypto.createPublicKey`, `asymmetricKeyType==="ec"`, `namedCurve==="prime256v1"`, DER 91 byte dan re-ekspor identik (menolak byte sisa) → fingerprint hitung ulang = field `fingerprint` → insert.

Record disimpan dengan **PEM kanonis hasil re-ekspor** (bukan string mentah klien) agar representasi deterministik.

### 7.4 Error handling

`AppError(code, httpStatus, message)` dilempar dari validator/service. `errorHandler` memetakan ke `{"error":{"code","message"}}`. Eksepsi lain (termasuk kesalahan driver) → 500 `INTERNAL_ERROR` generik; detail hanya ke log server (tanpa body request). Kesalahan body-parser (`entity.too.large`, `entity.parse.failed`) dipetakan eksplisit ke 413 dan 400.

### 7.5 Integrasi database

- Satu koneksi proses (`better-sqlite3`), dibuka saat startup; `PRAGMA journal_mode=WAL`, `PRAGMA busy_timeout`.
- Seluruh SQL ada di `repositories/` dan memakai parameter terikat (NFR-SEC-08).
- `migrate.ts` idempoten (`CREATE TABLE IF NOT EXISTS`, `CREATE INDEX IF NOT EXISTS`) sehingga restart tidak menghilangkan/menduplikasi data (NFR-REL-04).
- Duplikat ditangani oleh **constraint UNIQUE** (bukan cek-lalu-insert) sehingga atomik di bawah konkurensi.

### 7.6 Batas tegas backend

Backend tidak memiliki: endpoint signing/verification, parser multipart, penyimpanan dokumen, penerimaan private key, atau klaim identitas. Ini diuji pada TC-DIR-03, TC-DIR-12, TC-PK-01.

---

## 8. Cryptographic Architecture

Seluruh bagian ini dijalankan di browser. Konstanta kripto (`ECDSA`, `P-256`, `SHA-256`) didefinisikan di `crypto/constants.ts`; field JSON hanya dibandingkan terhadap konstanta tersebut dan **tidak pernah** dipakai memilih algoritma (CR-21).

### 8.0 Model konseptual (agar tidak terjadi kesalahan konsep)

| Konsep | Benar | Yang harus dihindari (di UI, teks, kode, dokumentasi) |
|---|---|---|
| Hash | SHA-256 adalah fungsi satu arah yang menghasilkan digest 32 byte dari byte dokumen; **bukan** enkripsi | "Mengenkripsi dokumen dengan hash" |
| Signing | Private key menghasilkan signature ECDSA `(r, s)` atas **payload**; bukan enkripsi | "Mengenkripsi hash dengan private key" (analogi RSA) |
| Verification | Public key **memverifikasi** pasangan (payload, signature) menjadi benar/salah; **tidak** ada dekripsi atau pemulihan hash dari signature | "Mendekripsi signature dengan public key" |
| Dua lapis hash | (1) SHA-256 dokumen ditanam ke payload; (2) `sign()`/`verify()` menghitung SHA-256 atas **byte payload** secara internal. Disengaja (CR-10) | Memberikan digest dokumen sebagai data `sign()`; menganggap hash dokumen = nilai yang ditandatangani |
| Yang ditandatangani | Payload kanonis 8 field, **bukan** file dokumen langsung dan bukan file JSON signature | Menandatangani seluruh berkas `.sig.json` |
| Kerahasiaan | Dokumen tidak dienkripsi dan tidak disembunyikan | Menyiratkan kerahasiaan |
| Nonce | Dikelola Web Crypto; signature tidak deterministik (CR-16) | Membandingkan byte signature antar-eksekusi |
| Bentuk signature | 64 byte `r‖s` (P1363), bukan DER | Mengasumsikan DER tanpa konversi |

### A. Key Generation Flow

**Langkah (FR-01, FR-02, CR-05…CR-09, CR-20):**

1. `support.ts` memastikan secure context dan dukungan ECDSA P-256 (ERR-18 bila gagal).
2. `generateKey({name:"ECDSA", namedCurve:"P-256"}, true, ["sign","verify"])` — `extractable=true` hanya agar PKCS#8 dapat diekspor.
3. `exportKey("pkcs8", privateKey)` → DER → PEM `PRIVATE KEY` (base64 64 kolom, LF, RFC 7468) → langsung dibungkus `Blob` tipe `application/x-pem-file`; string/ArrayBuffer perantara tidak disimpan di state.
4. `exportKey("spki", publicKey)` → DER (91 byte) → PEM `PUBLIC KEY`.
5. Fingerprint = `SHA-256(DER SPKI)` → hex lowercase 64 karakter.
6. **Re-import** PKCS#8 yang sama sebagai `CryptoKey` dengan `extractable=false`, usages `["sign"]` → `signingKey`.
7. Seluruh referensi ke `CryptoKey` extractable (pasangan awal) berada hanya dalam lingkup fungsi dan tidak ditaruh di state/closure aplikasi; dibiarkan lepas ke garbage collector.
8. `KeySessionContext` menyimpan: `signingKey`, `publicKeyPem`, `publicKeyFingerprint`, `privateKeyBlob`, `privateKeyDownloaded=false`.
9. UI menampilkan public key, fingerprint, dua peringatan wajib (FR-01.07), tombol unduh private key dan public key. PEM private key **tidak dirender** (FR-02.06).
10. Unduhan: `download.ts` membuat object URL dari Blob, memicu unduhan, mencabut URL; `privateKeyDownloaded=true`. Nama: `ecdsa-p256-private-<8 hex fingerprint>.pem` dan `ecdsa-p256-public-<8 hex>.pem`.

**Pengelolaan kunci di browser:**

| Material | Lokasi | Masa hidup |
|---|---|---|
| `signingKey` (non-extractable) | State `KeySessionContext` | Sampai reload atau "Hapus kunci" |
| `privateKeyBlob` | State `KeySessionContext` | Sampai unduhan pertama atau "Hapus kunci"; setelah diunduh, referensi Blob dilepas (OA-03) |
| PEM private key sebagai teks | Tidak ada | — |
| Pasangan awal extractable | Hanya variabel lokal | Sesingkat eksekusi fungsi |

Aplikasi **tidak mengklaim secure memory erasure** (FR-02.09); ia hanya meminimalkan masa hidup dan paparan.

**Impor private key yang sudah ada (FR-02.04):** berkas PEM ≤ 4.096 byte dengan tepat satu blok berlabel `PRIVATE KEY` → decode base64 ketat → `importKey("pkcs8", …, {ECDSA,P-256}, false, ["sign"])`. Label lain (`EC PRIVATE KEY`, `ENCRYPTED PRIVATE KEY`, `RSA PRIVATE KEY`), kurva lain, dan PEM rusak → ERR-01. Public key pasangan diberikan terpisah (berkas PEM), karena `CryptoKey` private non-extractable tidak dapat dipakai untuk menurunkan public key; ini sejalan dengan Ov §5.3 yang mensyaratkan public key sebagai input.

```mermaid
sequenceDiagram
    autonumber
    actor Alice
    participant UI as KeysPage / GenerateKeyPanel
    participant KS as KeySessionContext
    participant CK as crypto/keys.ts
    participant WC as SubtleCrypto
    participant DL as lib/download.ts

    Alice->>UI: Klik "Generate key pair"
    UI->>CK: generateKeyMaterial()
    CK->>WC: generateKey(ECDSA P-256, extractable=true, sign+verify)
    WC-->>CK: pasangan kunci
    CK->>WC: exportKey(pkcs8, privateKey)
    WC-->>CK: DER private
    CK->>CK: encode PEM PRIVATE KEY, bungkus Blob
    CK->>WC: exportKey(spki, publicKey)
    WC-->>CK: DER SPKI 91 byte
    CK->>WC: digest(SHA-256, DER SPKI)
    WC-->>CK: fingerprint
    CK->>WC: importKey(pkcs8, extractable=false, sign)
    WC-->>CK: signingKey non-extractable
    Note over CK: referensi kunci extractable lepas setelah fungsi selesai
    CK-->>UI: signingKey, publicKeyPem, fingerprint, privateKeyBlob
    UI->>KS: simpan sesi kunci
    UI-->>Alice: tampilkan public key, fingerprint, peringatan
    Alice->>UI: Klik "Unduh private key"
    UI->>DL: unduh Blob (tanpa jaringan)
    DL-->>Alice: berkas PEM lokal
    UI->>KS: privateKeyDownloaded = true, lepas Blob
```

### B. Document Signing Flow

**Langkah (FR-04, FR-05, CR-10…CR-14, CR-19):**

1. **Validasi input** sebelum `subtle.*`: dokumen (FR-04.01), nama tampilan (trim, NFC, 1–64 code point; ERR-23), private key (sesi atau impor), public key (PEM SPKI P-256; ERR-02). Input hilang → ERR-10. Input tidak sah tidak memicu panggilan kripto apa pun (FR-08.01).
2. Baca dokumen: `file.arrayBuffer()` → byte asli.
3. `digest("SHA-256", bytes)` → `documentHashHex` (64 hex lowercase).
4. Import public key sebagai `verify`, `extractable=true`; `exportKey("spki")` → DER → fingerprint (CR-09).
5. `timestamp = new Date().toISOString()`, diberi label "klaim waktu penandatangan".
6. **Payload kanonis** (CR-11): string dirakit **eksplisit** dalam urutan `formatVersion, documentHash, hashAlgorithm, signatureAlgorithm, curve, timestamp, signerDisplayName, publicKeyFingerprint`, setiap nilai diserialisasi dengan `JSON.stringify` (JSON ringkas, tanpa whitespace) — tidak bergantung pada urutan properti objek. UTF-8 tanpa BOM melalui `TextEncoder` → `payloadBytes`. `documentHash` di payload berupa **string hex**.
7. `sign({name:"ECDSA", hash:"SHA-256"}, signingKey, payloadBytes)` → 64 byte P1363. **Digest dokumen tidak pernah menjadi argumen data `sign()`.**
8. **Verifikasi mandiri** (FR-04.09): `verify` dengan public key dan payload yang sama. Gagal → ERR-03 dan **tidak ada** berkas signature ditawarkan (mendeteksi pasangan kunci tidak cocok).
9. Encode signature: Base64url **tanpa padding** (86 karakter).
10. Bangun detached signature JSON (DR-04): field `formatVersion`, `documentHash{algorithm,encoding,value}`, `signatureAlgorithm`, `hashAlgorithm`, `curve`, `timestamp`, `signer{displayName,publicKeyFingerprint,publicKeyPem}`, `signature{encoding,format,value}`. `publicKeyPem` tidak masuk payload. Tidak ada private key, isi dokumen, atau nama berkas dokumen dalam JSON (FR-05.07).
11. Panel inspeksi diisi dari nilai aktual (Bagian D). Unduhan `<nama-tanpa-ekstensi>.sig.json` melalui Blob lokal.

```mermaid
sequenceDiagram
    autonumber
    actor Alice
    participant UI as SignPage / useSigning
    participant FG as lib/fileGuard.ts
    participant SG as crypto/sign.ts
    participant WC as SubtleCrypto
    participant DL as lib/download.ts

    Alice->>UI: pilih dokumen, nama tampilan, kunci, lalu "Tanda tangani"
    UI->>FG: validateDocument(file)
    FG-->>UI: ok atau ERR-07/08/09
    UI->>SG: signDocument(bytes, signingKey, publicKeyPem, displayName)
    SG->>SG: validasi nama dan public key (tanpa subtle bila tidak sah)
    SG->>WC: digest(SHA-256, bytes dokumen)
    WC-->>SG: documentHash
    SG->>WC: importKey(spki, verify) dan exportKey(spki)
    SG->>WC: digest(SHA-256, DER SPKI)
    WC-->>SG: publicKeyFingerprint
    SG->>SG: timestamp = jam browser, rakit payload kanonis, UTF-8
    SG->>WC: sign(ECDSA SHA-256, signingKey, payloadBytes)
    WC-->>SG: signature 64 byte r||s
    SG->>WC: verify(ECDSA SHA-256, publicKey, signature, payloadBytes)
    WC-->>SG: true atau false
    alt verifikasi mandiri false
        SG-->>UI: ERR-03 KEY_PAIR_MISMATCH, tanpa unduhan
    else true
        SG->>SG: Base64url, susun signature JSON
        SG-->>UI: SigningResult dan InspectionData
        UI-->>Alice: tampilkan inspeksi dan tombol unduh
        Alice->>UI: unduh .sig.json
        UI->>DL: Blob lokal (tanpa jaringan)
    end
```

### C. Document Verification Flow

**Prinsip:** `verifyDocument()` adalah pipeline pemeriksaan independen; status akhir **diturunkan** oleh fungsi murni `deriveStatus()` (NFR-INT-06). Hash cocok saja tidak cukup (BR-14).

**Langkah (FR-06, CR-15, CR-18, BR-10…BR-13):**

| # | Langkah | Hasil jika gagal |
|---|---|---|
| 0 | Validasi kehadiran dan batas dokumen/signature/kunci pilihan | Error input **tanpa status** (ERR-07/08/09/10/22), pipeline berhenti |
| 1 | Baca teks signature (UTF-8 ketat), `JSON.parse` | **FORMAT TIDAK DIDUKUNG** (ERR-04) |
| 2 | Validasi skema DR-04: tepat field yang diizinkan, tipe, `formatVersion="1.0"`, allowlist algoritma/kurva/encoding, tanpa field tak dikenal | **FORMAT TIDAK DIDUKUNG** (ERR-04) |
| 3 | Validasi nilai DR-05: hash/fingerprint `^[0-9a-f]{64}$`; timestamp regex **dan** round-trip `new Date(ts).toISOString()===ts`; `displayName`; signature Base64url kanonis 86 karakter, bit sisa nol, 64 byte | Pemeriksaan **METADATA** gagal → **TIDAK VALID** (ERR-11 atau ERR-05) |
| 4 | Tentukan kunci (prioritas: pilihan pengguna — berkas lokal atau direktori — lalu tertanam `signer.publicKeyPem`; sumber dilabeli). Import `spki` P-256 `verify`, `extractable=true`; hitung fingerprint | Kunci pilihan tidak sah → ERR-02 **tanpa status**; kunci tertanam tidak sah → **TIDAK VALID** (ERR-11) |
| 5 | `digest(SHA-256, bytes dokumen)` → hash hitung ulang | — |
| 6 | **HASH:** hash hitung = `documentHash.value`? | Gagal → ERR-06 |
| 7 | **FINGERPRINT:** fingerprint hitung = `signer.publicKeyFingerprint`? | Gagal → ERR-13 |
| 8 | **Rekonstruksi payload** (A-04): field dari metadata tervalidasi, kecuali `documentHash` ← hash hitung (langkah 5) dan `publicKeyFingerprint` ← fingerprint hitung (langkah 4) | — |
| 9 | **ECDSA:** `verify({ECDSA,SHA-256}, publicKey, signature64, payloadBytes)` | `false` → ERR-14; eksepsi → ERR-19 (TIDAK VALID) |
| 10 | `deriveStatus(checks)` | — |

**Dependensi pemeriksaan:** METADATA dan skema dijalankan lebih dulu. Pemeriksaan yang tidak dapat berjalan (misalnya ECDSA bila signature rusak atau kunci tidak dapat diimpor) ditandai "tidak dijalankan". Pemeriksaan independen yang masih dapat dijalankan (HASH, FINGERPRINT) tetap dijalankan setelah satu kegagalan agar seluruh alasan tampil (FR-06.14).

**Aturan status (BR-10…BR-12):**

```
if kegagalan skema/versi/allowlist/field tak dikenal   → FORMAT TIDAK DIDUKUNG
else if METADATA, HASH, FINGERPRINT lulus dan ECDSA=true → VALID
else                                                     → TIDAK VALID
(error input yang menghentikan pipeline pada langkah 0 atau ERR-02/12/16/18/22 → tanpa status)
```

**Konsekuensi A-04 pada Skenario:**

| Skenario | HASH | FINGERPRINT | ECDSA | Status |
|---|---|---|---|---|
| 1 Normal | lulus | lulus | `true` | VALID |
| 2 Dokumen diubah satu karakter | **gagal** | lulus | **false** (payload memuat hash baru) | TIDAK VALID |
| 3a Kunci Charlie | lulus | **gagal** | **false** | TIDAK VALID |
| 3b Signature milik `other.txt` | **gagal** | lulus | **false** | TIDAK VALID |
| JSON diubah: `timestamp`/`displayName` | lulus | lulus | **false** | TIDAK VALID |
| Hash benar, signature acak 64 byte | lulus | lulus | **false** | TIDAK VALID |

**Makna VALID** (FR-06.15, BR-16) selalu ditampilkan bersama status: byte dokumen sama dengan saat ditandatangani oleh pemegang private key dengan fingerprint tertera; bukan verifikasi identitas hukum; timestamp adalah klaim penandatangan. Untuk kunci tertanam ditampilkan peringatan bahwa kunci belum dikonfirmasi lewat kanal independen (FR-06.16).

```mermaid
sequenceDiagram
    autonumber
    actor Bob
    participant UI as VerifyPage / useVerification
    participant AC as lib/apiClient.ts
    participant API as Backend API
    participant VF as crypto/verify.ts
    participant SF as crypto/signatureFile.ts
    participant WC as SubtleCrypto

    Bob->>UI: pilih dokumen, signature JSON, sumber kunci, lalu "Verifikasi"
    opt sumber kunci = direktori
        UI->>AC: getByFingerprint(fp)
        AC->>API: GET /api/v1/public-keys/by-fingerprint/fp
        API-->>AC: record publik atau 404
        AC->>WC: digest(SHA-256, DER SPKI dari record)
        WC-->>AC: fingerprint hitung
        AC-->>UI: kunci, atau ERR-24 bila fingerprint tidak konsisten
    end
    UI->>VF: verifyDocument(docBytes, sigText, keySource)
    VF->>SF: parse dan validasi skema dan nilai
    SF-->>VF: metadata tervalidasi, atau FORMAT TIDAK DIDUKUNG
    VF->>WC: importKey(spki, verify) dan exportKey(spki)
    VF->>WC: digest(SHA-256, DER SPKI)
    WC-->>VF: fingerprint hitung
    VF->>WC: digest(SHA-256, bytes dokumen)
    WC-->>VF: hash hitung
    VF->>VF: cek HASH dan FINGERPRINT
    VF->>VF: rekonstruksi payload kanonis dengan hash dan fingerprint hitung
    VF->>WC: verify(ECDSA SHA-256, publicKey, signature64, payloadBytes)
    WC-->>VF: true atau false
    VF->>VF: deriveStatus(METADATA, HASH, FINGERPRINT, ECDSA)
    VF-->>UI: VerificationReport dan InspectionData
    UI-->>Bob: status, hasil per-pemeriksaan, inspeksi, pernyataan makna
```

Hanya langkah opsional pengambilan kunci yang memakai jaringan; dokumen, signature, dan hasil tidak pernah dikirim (FR-06.17).

### D. Cryptographic Inspection

`crypto/inspect.ts` menyusun `InspectionData` **dari nilai yang benar-benar dipakai** oleh `sign()`/`verify()`; panel tidak memiliki konstanta kriptografi (FR-07.10).

| Item panel | Sumber aktual | Representasi |
|---|---|---|
| Nama dan ukuran dokumen | Objek `File` | Nama (teks), byte + ringkas |
| SHA-256 dokumen | Hasil `digest` | 64 hex lowercase; pada verifikasi: dua nilai (JSON vs hitung), indikator cocok, sorotan karakter beda (`HashDiff`) |
| Public key | Hasil `exportKey("spki")` | Fingerprint hex (dua nilai pada verifikasi); PEM publik dapat dibuka |
| Algoritma | Konstanta aplikasi yang **dipakai** | ECDSA, SHA-256, P-256 |
| Timestamp | Field payload | Label "klaim penandatangan" |
| Signature | Byte hasil `sign()` / hasil decode JSON | Base64url (86 karakter) |
| `r` dan `s` | `bytes[0..32)` dan `bytes[32..64)` dari signature 64 byte | Hex 64 karakter masing-masing, nol di depan dipertahankan |
| Payload kanonis | String persis yang di-encode menjadi `payloadBytes` | Teks monospace |
| Status dan alasan | `VerificationReport` | Teks + ikon + kode ERR |
| Digest payload (Could, FR-07.15) | `digest(SHA-256, payloadBytes)` terpisah | Diberi label: hanya untuk inspeksi; `sign()`/`verify()` menghitung hash payload sendiri |

Penjelasan edukatif di panel: signature adalah pasangan bilangan `(r, s)` yang dibuat dengan private key dan **diverifikasi** dengan public key; ia bukan hasil enkripsi hash. Panel tidak menampilkan material private key (FR-07.12). Seluruh nilai dirender sebagai teks (NFR-SEC-11).

### 8.6 Struktur dan kontrak modul `crypto/`

| Modul | Fungsi publik (antarmuka) | Catatan |
|---|---|---|
| `constants.ts` | `ALGORITHM`, `CURVE`, `HASH`, `FORMAT_VERSION`, `MAX_DOC_BYTES`, regex | Satu-satunya sumber allowlist |
| `support.ts` | `assertCryptoSupported()` | Melempar ERR-18 |
| `encoding.ts` | `bytesToHex`, `hexToBytes` (lowercase ketat), `base64urlEncode`, `base64urlDecodeStrict`, `base64Encode/Decode` | Menolak `=`, alfabet ilegal, bit sisa non-nol |
| `pem.ts` | `derToPem(label, der)`, `pemToDer(label, text)` | Tepat satu blok, toleran CRLF/spasi tepi, ≤ 4.096 byte |
| `hash.ts` | `sha256Hex(bytes)`, `sha256Bytes(bytes)` | Hanya `subtle.digest` |
| `keys.ts` | `generateKeyMaterial()`, `importSigningKey(pem)`, `importPublicKey(pem)`, `fingerprintFromSpkiDer(der)` | Fingerprint dari `exportKey("spki")` atas kunci hasil impor (CR-09) |
| `payload.ts` | `buildCanonicalPayload(fields)` → `{text, bytes}` | Urutan tetap eksplisit; tanpa field tambahan |
| `signatureFile.ts` | `buildSignatureJson(...)`, `parseSignatureJson(text)` → `FORMAT_UNSUPPORTED \| metadata`, `validateMetadataValues(m)` | Validator manual ketat; tipe diberi `formatVersion` (NFR-MNT-06) |
| `sign.ts` | `signDocument(input)` | Termasuk verifikasi mandiri |
| `verify.ts` | `verifyDocument(input)` → `VerifyOutcome`; `deriveStatus(checks)` | `VerifyOutcome = report \| input-error` |
| `inspect.ts` | `toInspectionData(...)`, `splitRS(sig64)` | Tanpa konstanta tertanam |
| `errors.ts` | `CryptoError`, `mapDomException(e)` | `DOMException` → ERR-01/02/19 |

---

## 9. Data Architecture

### 9.1 Prinsip

Database **hanya** menyimpan public key dan metadata publik. Dilarang menyimpan: private key (semua bentuk), dokumen/byte dokumen, detached signature, nama berkas dokumen, hasil verifikasi (DR-06). Kolom di luar DR-02 tidak ada (NFR-PRV-02).

### 9.2 Entitas dan atribut

Hanya satu entitas persisten: `public_keys` (DR-02).

| Kolom | Tipe | Constraint | Validasi aplikasi |
|---|---|---|---|
| `id` | TEXT | PRIMARY KEY | UUID v4 dibuat server (A-13) |
| `display_name` | TEXT | NOT NULL | Trim, NFC, 1–64 code point, tanpa Cc/Zl/Zp |
| `public_key_pem` | TEXT | NOT NULL | PEM SPKI P-256 kanonis, tepat satu blok |
| `fingerprint` | TEXT | NOT NULL, **UNIQUE** | `^[0-9a-f]{64}$`, = SHA-256(DER SPKI) |
| `algorithm` | TEXT | NOT NULL, `CHECK(algorithm='ECDSA')` | — |
| `curve` | TEXT | NOT NULL, `CHECK(curve='P-256')` | — |
| `created_at` | TEXT | NOT NULL | ISO 8601 UTC dari jam server |
| `status` | TEXT | NOT NULL DEFAULT `'active'`, `CHECK(status IN ('active','inactive'))` | Pembacaan hanya `active` |

### 9.3 Relasi

Tidak ada relasi antar-tabel (tabel tunggal). Entitas konseptual lain (dokumen, private key, detached signature, hasil verifikasi) **sengaja tidak persisten** dan hidup hanya di memori/berkas lokal klien (DR-01).

```mermaid
erDiagram
    PUBLIC_KEYS {
        TEXT id PK "UUID v4 dari server"
        TEXT display_name "1-64 code point, self-asserted"
        TEXT public_key_pem "SPKI P-256 kanonis"
        TEXT fingerprint UK "SHA-256 DER SPKI, 64 hex"
        TEXT algorithm "CHECK ECDSA"
        TEXT curve "CHECK P-256"
        TEXT created_at "ISO 8601 UTC"
        TEXT status "active atau inactive"
    }
```

### 9.4 Kunci, indeks, dan integritas

- **Primary key:** `id`.
- **Unique:** `fingerprint` (indeks implisit). Duplikat ditolak oleh DB (atomik) lalu dipetakan ke 409.
- **Indeks tambahan:** `display_name COLLATE NOCASE` dan `(created_at DESC)` untuk urutan terbaru-dulu. Pencarian substring (`LIKE '%…%'`) tidak memakai indeks; ini dapat diterima pada skala prototipe (NFR-PER-04 menguji 10.000 record).
- **Pencarian nama:** `display_name LIKE ? ESCAPE '\'` dengan `%`, `_`, `\` pada input di-escape (FR-03.07). `LIKE` SQLite hanya peka-huruf-besar-kecil-tidak untuk ASCII; pelipatan huruf non-ASCII tidak dijamin (OA-07).
- **Paginasi:** `LIMIT pageSize OFFSET (page-1)*pageSize`, `pageSize` 1–100 (default 20), disertai `COUNT(*)` untuk `total`.
- **Pembacaan:** selalu `WHERE status='active'` (FR-03.10).

### 9.5 Validasi data berlapis

| Lapis | Pemeriksaan |
|---|---|
| Klien | Format dan batas (UX), fingerprint dihitung klien |
| API (`validation/`) | Skema eksak lima field; batas; PEM/SPKI; fingerprint hitung ulang; penolakan penanda private key |
| Database | `NOT NULL`, `UNIQUE`, `CHECK` |

### 9.6 Siklus hidup data

| Data | Lahir | Berubah | Berakhir |
|---|---|---|---|
| Record public key | `POST` publikasi (201) | Tidak ada endpoint ubah (A-12) | Tidak dapat dihapus lewat aplikasi pada baseline (DR-08, OA-10). Penghapusan hanya manual oleh operator |
| Skema DB | `migrate.ts` saat startup | Versi skema baru melalui migrasi manual | — |
| Dokumen, private key, signature, hasil | Memori/berkas lokal klien | — | Hilang saat reload/tab ditutup; berkas unduhan menjadi tanggung jawab pengguna |

Cadangan: salin berkas SQLite memakai mekanisme backup SQLite (bukan menyalin saat tulis aktif) bila operator membutuhkan; tidak menjadi persyaratan baseline.

---

## 10. API Architecture

### 10.1 Konvensi

| Aspek | Ketentuan |
|---|---|
| Prefix | `/api/v1` |
| Format | JSON UTF-8; `Content-Type: application/json` untuk `POST`, selain itu 415 |
| Sukses | `{"data": …}`; daftar: `{"data":[…],"page","pageSize","total"}` |
| Error | `{"error":{"code","message"}}` tanpa stack trace |
| Header respons | `Cache-Control: no-store`, `X-Content-Type-Options: nosniff` |
| Rate limit | Baca 60/menit/IP, tulis 10/menit/IP (dapat dikonfigurasi); 429 dengan `Retry-After` |
| Body maksimum | 16.384 byte → 413 |
| Autentikasi | Tidak ada (baseline); lihat Bagian 12 untuk dampaknya |
| Cakupan | Tidak ada endpoint signing atau verification, tidak ada `multipart` |

**Objek record** (DR-03): `id, displayName, publicKeyPem, fingerprint, algorithm, curve, createdAt, status`.

**Kode error API:**

| HTTP | `code` | ERR | Kapan |
|---|---|---|---|
| 400 | `REQUEST_INVALID` | ERR-20 | Validasi gagal (termasuk JSON rusak, key ekstra, PEM, fingerprint, penanda private key, parameter kueri) |
| 404 | `PUBLIC_KEY_NOT_FOUND` | ERR-12 | Fingerprint/ID tidak ada atau tidak aktif |
| 404 | `ROUTE_NOT_FOUND` | usulan (K-05) | Rute tidak dikenal |
| 409 | `DUPLICATE_FINGERPRINT` | ERR-15 | Fingerprint sudah ada |
| 413 | `PAYLOAD_TOO_LARGE` | ERR-21 | Body > 16.384 byte |
| 415 | `UNSUPPORTED_MEDIA_TYPE` | usulan (K-05) | `Content-Type` bukan JSON |
| 429 | `RATE_LIMITED` | ERR-17 | Melebihi batas |
| 500 | `INTERNAL_ERROR` | ERR-25 | Kesalahan tak terduga |

### 10.2 `POST /api/v1/public-keys` — Publikasi

| Aspek | Isi |
|---|---|
| Tujuan | Menyimpan public key dan metadata publik atas aksi eksplisit pengguna (FR-03.01…03.06) |
| Request | `{"displayName","publicKeyPem","fingerprint","algorithm":"ECDSA","curve":"P-256"}` — **tepat** lima key |
| Validasi | Urutan Bagian 7.3. `displayName` 1–64 code point; `publicKeyPem` satu blok `PUBLIC KEY`, ≤ 4.096 byte, SPKI EC P-256 valid (91 byte DER); `fingerprint` = SHA-256 DER hitung server; body tidak memuat `PRIVATE KEY` |
| Respons sukses | **201** `{"data": record}` dengan `status:"active"`, `createdAt` dari server |
| Error | 400 `REQUEST_INVALID`; 409 `DUPLICATE_FINGERPRINT` (klien lalu memanggil GET by-fingerprint untuk menampilkan record yang ada); 413; 415; 429; 500 |
| Catatan | Rate limit tulis; tidak idempoten, duplikat ditolak |

### 10.3 `GET /api/v1/public-keys?q=&page=&pageSize=` — Pencarian nama

| Aspek | Isi |
|---|---|
| Tujuan | Mencari record aktif berdasarkan substring nama, terbaru dulu (FR-03.07) |
| Request | Query: `q` (opsional, ≤ 64 karakter; kosong/tidak ada = telusuri semua), `page` ≥ 1 (default 1), `pageSize` 1–100 (default 20) |
| Validasi | Tipe/rentang parameter; `%`, `_`, `\` pada `q` di-escape |
| Respons sukses | **200** `{"data":[record…],"page","pageSize","total"}` |
| Error | 400 (mis. `pageSize=101`, `q` > 64); 429; 500 |

### 10.4 `GET /api/v1/public-keys/by-fingerprint/{fp}` — Ambil per fingerprint

| Aspek | Isi |
|---|---|
| Tujuan | Mengambil kunci untuk verifikasi (FR-03.08) |
| Request | Path `fp` |
| Validasi | `^[0-9a-f]{64}$` |
| Respons sukses | **200** `{"data": record}` |
| Error | 400 (format salah); 404 `PUBLIC_KEY_NOT_FOUND`; 429; 500 |
| Catatan | Klien **wajib** menghitung ulang fingerprint dari `publicKeyPem` (FR-03.11) |

### 10.5 `GET /api/v1/public-keys/{id}` — Ambil per ID (Should)

| Aspek | Isi |
|---|---|
| Tujuan | FR-03.09 |
| Validasi | UUID v4 |
| Respons sukses | **200** `{"data": record}` |
| Error | 400; 404; 429; 500 |

### 10.6 `GET /api/v1/health` — Pemeriksaan layanan (Should)

| Aspek | Isi |
|---|---|
| Tujuan | Pemantauan hidup layanan |
| Respons sukses | **200** `{"status":"ok"}` — tidak membuka DB berisi data dan tidak membocorkan versi/konfigurasi |
| Error | 429; 500 |

### 10.7 Prefix fingerprint (Could, FR-03.14)

Bila diimplementasikan: `GET /api/v1/public-keys?fingerprintPrefix=` (≥ 8 hex, `^[0-9a-f]{8,64}$`), memakai `LIKE 'prefix%'`; < 8 → 400. Tidak menambah endpoint baru.

---

## 11. Data Flow Architecture

### 11.1 Diagram trust zone dan data

```mermaid
flowchart LR
    subgraph Z1["Zona 1: Perangkat pengguna - browser"]
        D["Byte dokumen"]
        PK["Private key CryptoKey, PEM Blob unduhan"]
        SIGJ["Signature JSON"]
        CRY["Hash, fingerprint, payload, r dan s, hasil"]
        PUBK["Public key PEM dan fingerprint"]
    end
    subgraph Z2["Zona 2: Jaringan HTTPS"]
        NET["Request dan respons API"]
    end
    subgraph Z3["Zona 3: Server"]
        API["Backend API"]
        DB[("SQLite public_keys")]
    end

    PUBK -->|"displayName, publicKeyPem, fingerprint, algorithm, curve"| NET
    NET --> API --> DB
    DB -->|"record publik"| API --> NET --> PUBK
    D -. "DILARANG melintas" .-x NET
    PK -. "DILARANG melintas" .-x NET
    SIGJ -. "DILARANG melintas" .-x NET
    CRY -. "DILARANG melintas" .-x NET
```

### 11.2 Aliran per proses

| Proses | Tetap di browser | Dikirim ke backend | Disimpan di DB | Dilarang melintasi |
|---|---|---|---|---|
| **Generate key pair** | Pasangan kunci sementara, `signingKey`, Blob private, PEM publik, fingerprint | Tidak ada | Tidak ada | Private key → jaringan/Web Storage/log/DOM |
| **Publish public key** | Private key, dokumen | `displayName`, `publicKeyPem`, `fingerprint`, `algorithm`, `curve` (setelah konfirmasi pengguna) | Record `public_keys` (201) | Private key, signature, dokumen |
| **Sign document** | Byte dokumen, hash, payload, signature, JSON, `signingKey` | Tidak ada | Tidak ada | Dokumen dan private key → jaringan |
| **Download signature** | Blob JSON → berkas lokal | Tidak ada | Tidak ada | Signature JSON → server |
| **Verify document** | Dokumen, signature JSON, hash, payload, hasil | Hanya (opsional) `GET` kunci berdasar fingerprint/nama | Tidak ada | Dokumen, signature, hasil → server |
| **Retrieve public key** | Fingerprint hitung ulang, validasi, impor | Parameter pencarian (`q`, `fp`, `id`, paginasi) | Dibaca saja | Seluruh data privat |

### 11.3 Alur rinci

**Publish public key** — `PublishDialog` menampilkan lima item data dan pernyataan publik (FR-03.01) → pengguna mengonfirmasi → `apiClient.publishPublicKey` (body lima field) → server memvalidasi, menghitung ulang fingerprint, `INSERT` → 201 atau 409 → UI menampilkan record dan pengingat bahwa nama bersifat self-asserted.

**Retrieve public key** — `DirectorySearch`/`PublicKeySourcePicker` → `GET` → klien menghitung ulang fingerprint dari PEM (ERR-24 bila beda) → peringatan self-asserted + saran pencocokan fingerprint lewat kanal lain (FR-03.12) → kunci dapat dipakai verifikasi. Kegagalan direktori (ERR-16) tidak menghalangi alur memakai kunci lokal (FR-03.13).

---

## 12. Security Architecture

### 12.1 Trust boundaries

```mermaid
flowchart TB
    subgraph TB1["TB-1: Perangkat dan browser pengguna - dipercaya terbatas"]
        direction TB
        APP["Kode aplikasi SPA"]
        KEY["CryptoKey non-extractable"]
        EXT["Ekstensi browser, malware perangkat - di luar kendali"]
    end
    subgraph TB2["TB-2: Jaringan - tidak dipercaya"]
        TLS["TLS 1.2+"]
    end
    subgraph TB3["TB-3: Server - dipercaya hanya untuk ketersediaan dan integritas data publik"]
        API["API"]
        DB[("DB")]
    end
    subgraph TB4["TB-4: Kanal luar aplikasi - satu-satunya sumber kepercayaan identitas"]
        OOB["Pencocokan fingerprint lewat kanal lain"]
    end
    APP --> TLS --> API --> DB
    OOB -. "pengguna mencocokkan fingerprint" .-> APP
```

| Batas | Data yang boleh melintas | Data yang dilarang |
|---|---|---|
| TB-1 → TB-2 | Lima field publikasi, parameter pencarian | Private key, dokumen, signature, hasil |
| TB-2 → TB-3 | Sama seperti di atas, HTTPS | Apa pun di luar kontrak Bagian 10 |
| TB-3 → TB-1 | Record publik | Data internal, stack trace |
| Input tak tepercaya → render | Dirender sebagai **teks** | HTML mentah (`displayName`, nama berkas, nilai JSON) |

### 12.2 Attack surfaces

Berkas dokumen/signature/PEM yang dipilih pengguna; isi JSON signature; respons direktori; body dan query API; skrip yang dimuat halaman (dependensi/supply chain); header/CSP; berkas DB di server; log.

### 12.3 Proteksi private key

| Lapis | Kontrol |
|---|---|
| Transmisi | Tidak ada jalur kode dari `crypto/keys` ke `apiClient`; backend menolak body memuat `PRIVATE KEY`; verifikasi network capture (TC-PK-01) |
| Persistensi | Tidak ada Web Storage/IndexedDB/cookie/Cache; tidak ada di DB |
| Paparan | Tidak di DOM, `console`, URL, error; `signingKey` non-extractable; Blob PEM dilepas setelah unduhan |
| Masa hidup | Sesi saja; tidak dipulihkan setelah reload; aksi "Hapus kunci" |
| Lingkungan | CSP ketat; tanpa skrip pihak ketiga |
| **Batas jujur** | Non-extractable mencegah **pembacaan** material kunci oleh JS, bukan **penyalahgunaan** (kode berbahaya pada halaman tetap dapat memanggil `sign()` selama sesi). Perangkat terinfeksi tetap berisiko. Tidak ada klaim secure memory erasure |

### 12.4 Keterbatasan autentisitas public key

Tanpa CA/akun, siapa pun dapat memublikasikan kunci dengan nama apa pun, termasuk nama orang lain. Kontrol: (a) fingerprint adalah identitas teknis; (b) UI tidak memakai kata "terverifikasi/terpercaya/resmi" untuk record direktori (FR-03.12); (c) peringatan self-asserted pada hasil pencarian dan pemilihan kunci; (d) saran pencocokan fingerprint lewat kanal independen; (e) kunci tertanam dalam signature diberi peringatan eksplisit (FR-06.16). Penyerang yang mengganti kunci tertanam **sekaligus** fingerprint dan menandatangani ulang dengan kuncinya sendiri akan menghasilkan VALID untuk kunci *miliknya*; hanya pencocokan fingerprint dengan kanal tepercaya yang menutup celah ini (residual risk diterima, Bagian 17).

### 12.5 Ringkasan kontrol per area

| Area | Kontrol |
|---|---|
| **Input validation** | Validasi sebelum kripto; parsing ketat (tanpa koreksi); allowlist algoritma/kurva; field tak dikenal ditolak; signature ≠ 64 byte ditolak; hex/Base64url/PEM ketat (CR-23) |
| **API security** | Parameterized SQL; body 16 KB; 415/413; skema lima field eksak; respons error generik; tanpa endpoint berisiko; log tanpa body |
| **CORS** | Allowlist tunggal `FRONTEND_ORIGIN`; metode `GET, POST, OPTIONS`; header `Content-Type`; tanpa credentials; `Retry-After` di-expose |
| **Rate limiting** | `express-rate-limit`: 60/menit baca, 10/menit tulis per IP; `trust proxy` dikonfigurasi sesuai topologi agar IP klien benar dan header `X-Forwarded-For` tidak dapat dipalsukan |
| **HTTPS** | TLS ≥ 1.2, HTTP dialihkan/ditolak, `Strict-Transport-Security`; cek `isSecureContext` saat startup |
| **File handling** | Dokumen hanya byte; tanpa render/eksekusi/pratinjau; allowlist ekstensi, batas 1 byte–10 MB; MIME hanya peringatan; nama berkas disanitasi untuk unduhan |
| **Sensitive data exposure** | Tanpa data privat di log/DOM/URL; panel tanpa data privat; DB hanya data publik; error tanpa stack/PEM |
| **Browser security** | CSP ketat (script `'self'`, tanpa `unsafe-inline`/`unsafe-eval`; `connect-src` hanya origin API; `worker-src 'self'`; `frame-ancestors 'none'`), `nosniff`, HSTS, `Referrer-Policy: no-referrer`; lockfile dan tanpa skrip pihak ketiga runtime; render data tak tepercaya sebagai teks |

### 12.6 Threat analysis

| ID | Ancaman | Komponen terdampak | Mitigasi | Residual risk |
|---|---|---|---|---|
| T-01 | Dokumen dimodifikasi | `crypto/verify` | Hash ulang + ECDSA atas payload yang memuat hash hitung (A-04) | Tidak mencegah salinan dokumen baru yang ditandatangani pihak lain |
| T-02 | Signature dipalsukan | `crypto/verify` | ECDSA P-256 dengan kunci yang fingerprint-nya dicocokkan | Aman selama private key aman |
| T-03 | Public key salah / diganti | PublicKeySourcePicker, direktori | Pemeriksaan FINGERPRINT; hitung ulang fingerprint klien; peringatan; saran kanal lain | Pengguna dapat mempercayai kunci yang salah bila tidak mencocokkan fingerprint |
| T-04 | Peniruan nama di direktori | API, DB, UI | Nama berlabel self-asserted; fingerprint unik; larangan kata "terverifikasi" | Tanpa autentikasi, peniruan nama tetap mungkin (OA-10) |
| T-05 | Pencurian private key (XSS/malware/ekstensi) | `KeySessionContext`, halaman | CSP ketat, tanpa skrip pihak ketiga, non-extractable, tidak ada penyimpanan | Kode yang berjalan di halaman dapat memanggil `sign()`; perangkat terinfeksi |
| T-06 | Kebocoran private key lewat jaringan/log/error | `apiClient`, backend, `errors` | Tidak ada jalur kode; penolakan `PRIVATE KEY` di API; lint `console`; log tanpa body | Rendah |
| T-07 | Stored/reflected XSS lewat `displayName`/JSON/nama berkas | Semua UI | Render sebagai teks; CSP; validasi karakter kontrol | Rendah |
| T-08 | Metadata signature diubah | `signatureFile`, `verify` | Field penting dalam payload; field di luar payload (`publicKeyPem`, encoding labels) divalidasi ketat atau diperiksa lewat fingerprint | Field di luar payload tidak dilindungi signature (Ov §10) |
| T-09 | Timestamp dimanipulasi/dipalsukan | `sign`, UI | Timestamp ikut ditandatangani; dilabeli klaim; tidak dipakai untuk keputusan | Bukan bukti waktu tepercaya (tanpa TSA) |
| T-10 | Downgrade/penukaran algoritma | `verify` | Konstanta di kode; field hanya dicek terhadap allowlist | — |
| T-11 | Hashing ganda keliru atau pemakaian API yang salah | `sign`, `verify` | Kontrak modul + spy test (TC-SIGN-06) + analisis statis (TC-CRY-05) | Regresi kode saat perawatan |
| T-12 | SQL injection | `repositories` | Prepared statement; uji `' OR 1=1 --` | — |
| T-13 | DoS (file besar, banjir request, body besar) | `fileGuard`, middleware | Batas 10 MB; hashing async; rate limit; body 16 KB; log ringan | Satu instans, volumetrik tidak tertangani |
| T-14 | Bypass rate limit melalui header proxy | Middleware | `trust proxy` terkonfigurasi; reverse proxy menimpa `X-Forwarded-For` | Konfigurasi salah pada deployment |
| T-15 | CORS terlalu longgar | Middleware CORS | Satu origin dari env; tanpa wildcard/credentials | Konfigurasi salah |
| T-16 | File berbahaya | `fileGuard` | Tidak dieksekusi/diparse/dirender | Aplikasi bukan antivirus |
| T-17 | Pengguna salah memahami VALID | `VerifyResult` | Pernyataan makna wajib; tanpa klaim hukum | Persepsi pengguna |
| T-18 | Signature malleability ECDSA `(r, n−s)` | `inspect`, dokumentasi | Signature tidak dipakai sebagai pengenal/bukti tersendiri | Tidak berdampak pada keamanan verifikasi |
| T-19 | Rantai pasok dependensi | Build | Lockfile, dependensi minimal, `npm audit` pada CI bila tersedia | Kerentanan baru pada dependensi |
| T-20 | Kehilangan private key | Pengguna | Peringatan; tidak ada pemulihan oleh aplikasi | Diterima (BR-02) |

### 12.7 Pernyataan batas klaim

Aplikasi **tidak** mengklaim identitas hukum penandatangan, non-repudiation dengan jaminan hukum, trusted timestamp, atau kepatuhan terhadap penyelenggara sertifikasi elektronik. Non-repudiation hanya dibahas sebagai sifat yang *didukung* mekanisme tanda tangan dan tata kelola kunci (Ov §13). Teks UI, README, dan laporan harus konsisten dengan ini (BR-16, TC-NFR-11).

---

## 13. Deployment Architecture

### 13.1 Topologi

Frontend dan backend dideploy sebagai layanan **terpisah** (referensi utama), dengan opsi satu domain melalui reverse proxy.

```mermaid
flowchart LR
    U["Browser pengguna"]
    subgraph Edge["Edge dan TLS"]
        CDN["Static hosting / CDN<br/>HTTPS, header keamanan, fallback SPA"]
        RP["Reverse proxy / platform ingress<br/>TLS termination, HTTP ke HTTPS, trust proxy"]
    end
    subgraph App["Runtime aplikasi"]
        API["Node.js LTS + Express<br/>proses tunggal"]
        VOL[("Volume persisten<br/>berkas SQLite")]
    end
    U -->|"GET statis, HTTPS"| CDN
    U -->|"API JSON, HTTPS, CORS"| RP
    RP --> API
    API --> VOL
```

| Komponen | Deployment |
|---|---|
| **Frontend** | `vite build` → berkas statis (`dist/`) pada hosting statis/CDN; fallback SPA `index.html` untuk rute tak dikenal; header: CSP, `X-Content-Type-Options`, HSTS, `Referrer-Policy`. `VITE_API_BASE_URL` ditanam saat build |
| **Backend** | `tsc` → `dist/`; `node dist/server.js` di bawah proses manager/platform; satu instans (SQLite + rate limit in-memory); health check `GET /api/v1/health` |
| **Database** | Berkas SQLite pada **volume persisten** (bukan filesystem sementara). Satu instans penulis. Jalur ditentukan `DATABASE_PATH` |
| **HTTPS** | TLS di CDN/reverse proxy (≥ 1.2); HTTP → 301 HTTPS; HSTS. Backend dapat berbicara HTTP internal di belakang proxy dan menyetel `trust proxy` |
| **CORS** | `FRONTEND_ORIGIN` = origin persis frontend (skema + host + port); tanpa wildcard |
| **Opsi satu domain** | Proxy meneruskan `/api/*` ke backend dan sisanya ke statis; CORS tetap dikonfigurasi (defensif), uji preflight tidak diperlukan pada praktik |

### 13.2 Konfigurasi lingkungan (NFR-MNT-08)

| Variabel | Lokasi | Fungsi | Contoh/default |
|---|---|---|---|
| `NODE_ENV` | Backend | Mode | `production` |
| `PORT` | Backend | Port | `3000` |
| `DATABASE_PATH` | Backend | Jalur berkas SQLite | `./data/directory.sqlite` |
| `FRONTEND_ORIGIN` | Backend | Allowlist CORS | `https://app.example.com` |
| `RATE_LIMIT_READ_PER_MIN` | Backend | Batas baca per IP | `60` |
| `RATE_LIMIT_WRITE_PER_MIN` | Backend | Batas tulis per IP | `10` |
| `TRUST_PROXY` | Backend | Jumlah hop proxy tepercaya | sesuai topologi |
| `VITE_API_BASE_URL` | Frontend (build) | URL dasar API | `https://api.example.com/api/v1` |

`config.ts` memvalidasi variabel saat startup dan berhenti dengan pesan jelas bila tidak sah. Tidak ada rahasia pada konfigurasi (tidak ada kunci/token); `.env.example` disertakan.

### 13.3 Build dan runtime

| Aspek | Ketentuan |
|---|---|
| Runtime backend | Node.js LTS aktif (≥ 20); TypeScript `strict` |
| Build | `npm ci` (lockfile wajib) → `tsc` (backend) dan `vite build` (frontend) |
| Pengujian pra-deploy | `tsc --noEmit`, lint, unit/integrasi, E2E (Bagian 10 Req) |
| Browser target | Chrome, Edge, Firefox stabil terbaru |
| Startup backend | Muat config → buka DB → `migrate` idempoten → pasang middleware → listen; `SIGTERM` menutup server lalu DB |
| Log | stdout; hanya metode, path, status, durasi, kode error; **tanpa body** |

### 13.4 Catatan deployment

- Platform dengan filesystem sementara tidak cocok untuk SQLite tanpa volume (OA-04).
- Penskalaan horizontal tidak didukung pada baseline (SQLite + limiter in-memory); di luar skala proyek.

---

## 14. Error Handling Architecture

### 14.1 Prinsip

1. Validasi sebelum operasi mahal atau kripto (FR-08.01).
2. Setiap kegagalan dipetakan ke **kode katalog** (ERR-01…ERR-25 + dua usulan K-05) dengan pesan Indonesia, penyebab, dan petunjuk perbaikan (FR-08.02).
3. **Tidak ada** private key, isi PEM, isi dokumen, atau stack trace pada pesan (FR-08.03).
4. Kegagalan verifikasi adalah **hasil**, bukan eksepsi.
5. Aplikasi tetap dapat dipakai setelah error (FR-08.05).

### 14.2 Per lapisan

| Lapisan | Mekanisme | Diteruskan sebagai | Ditampilkan sebagai |
|---|---|---|---|
| **UI/Frontend** | `ErrorBoundary` akar; komponen `Alert` per formulir; katalog `lib/errors.ts` | `AppError` | Kode + pesan + petunjuk; pesan generik untuk eksepsi tak terduga dengan tombol reset |
| **Cryptographic services** | `CryptoError` dengan kode ERR; `mapDomException` menerjemahkan `DOMException` (`DataError`, `OperationError`, `NotSupportedError`, `InvalidAccessError`) → ERR-01/02/18/19; **tidak** menyertakan pesan asli yang dapat memuat data kunci | `CryptoError` (impor/generate/sign) atau `VerificationReport` (verify) | Pada verifikasi: status TIDAK VALID + alasan; pada operasi lain: operasi gagal |
| **API client** | Pemetaan status/jaringan ke ERR (Bagian 6.5) | `AppError` | Pesan layanan; `Retry-After` untuk ERR-17; fitur lokal tetap berjalan (ERR-16) |
| **Backend API** | `AppError` → `errorHandler`; body-parser error dipetakan; fallback 500 | JSON `{"error":{"code","message"}}` | Pesan aman tanpa gema isi sensitif |
| **Database** | Repository menangkap `SQLITE_CONSTRAINT_UNIQUE` → service → `AppError(409)`; kesalahan lain dibungkus → 500 | `AppError` / 500 generik | `INTERNAL_ERROR`; detail hanya di log server tanpa body |

### 14.3 Hasil verifikasi vs error input

```
VerifyOutcome =
   | { kind: "report", status: VALID | TIDAK VALID | FORMAT TIDAK DIDUKUNG,
       checks: { metadata, hash, fingerprint, ecdsa }  // lulus | gagal | tidak dijalankan
       reasons: ERR-xx[] , inspection }
   | { kind: "input-error", error: AppError }          // tanpa status (BR-13)
```

UI hanya menampilkan status bila `kind === "report"` (TC-VER-18).

### 14.4 Alur penerusan error

```mermaid
flowchart LR
    WCE["DOMException Web Crypto"] --> MAP["mapDomException"]
    MAP --> CE["CryptoError ERR-xx"]
    CE --> HK["hook fitur"]
    HTTPE["Respons HTTP error / jaringan"] --> AC["apiClient mapping"]
    AC --> AE["AppError ERR-xx"]
    AE --> HK
    HK --> ALERT["Alert: kode, pesan, petunjuk"]
    UNEXP["Eksepsi tak terduga"] --> EB["ErrorBoundary: pesan generik + reset"]
    SRVERR["Error server"] --> EH["errorHandler: JSON aman"]
    EH --> HTTPE
```

### 14.5 Larangan

Tidak menampilkan `error.message` mentah dari `DOMException`/driver; tidak menggema field request bermasalah yang dapat berisi data sensitif; tidak mencatat body request; tidak menyertakan stack trace pada respons.

---

## 15. Architecture Decision Records (ADR)

### ADR-01 — Kriptografi sisi klien

| Aspek | Isi |
|---|---|
| Konteks | Private key dan dokumen pengguna harus tetap di bawah kendali pengguna (Ov §1, §8.2) |
| Keputusan | Seluruh hash/signing/verification dijalankan di browser; backend tidak memiliki endpoint kripto |
| Alasan | Menghilangkan kebutuhan mengirim dokumen/private key; sejalan dengan model kepercayaan edukatif |
| Konsekuensi | Keamanan bergantung pada integritas kode yang disajikan ke browser (XSS/supply chain) dan perangkat pengguna |
| Trade-off | Tidak ada audit/log tanda tangan di server; tidak ada pemulihan kunci; kinerja dibatasi perangkat klien |

### ADR-02 — Web Crypto API (`SubtleCrypto`)

| Aspek | Isi |
|---|---|
| Konteks | Perlu SHA-256 dan ECDSA P-256 yang benar dan acak yang aman (Ov §4, CR-22) |
| Keputusan | Gunakan hanya Web Crypto; tanpa pustaka kripto pihak ketiga atau implementasi kustom |
| Alasan | Implementasi native teraudit, nonce ditangani aman, mendukung impor/ekspor PKCS#8/SPKI, kunci non-extractable |
| Konsekuensi | Wajib secure context (HTTPS); output signature P1363; format PEM harus dibuat sendiri (DER ↔ PEM) |
| Trade-off | Tidak dapat memakai low-S atau DER native; perilaku minor dapat berbeda antar-browser (ditangani NFR-COM-02 dan matriks lintas browser) |

### ADR-03 — Kurva NIST P-256

| Aspek | Isi |
|---|---|
| Konteks | Perlu kurva yang didukung Web Crypto di Chrome/Edge/Firefox dan sesuai standar NIST |
| Keputusan | Hanya P-256 (`secp256r1`); kurva lain ditolak |
| Alasan | Didukung luas; ukuran tetap (signature 64 byte, SPKI 91 byte) menyederhanakan validasi |
| Konsekuensi | Allowlist tunggal pada klien dan server |
| Trade-off | Tidak mendukung Ed25519/P-384; fleksibilitas algoritma sengaja dibuang untuk mencegah downgrade |

### ADR-04 — Pemisahan frontend dan backend

| Aspek | Isi |
|---|---|
| Konteks | Ov §4 mengizinkan layanan terpisah atau satu domain |
| Keputusan | Dua artefak deploy terpisah (statis + API); topologi satu domain didukung melalui proxy |
| Alasan | Frontend statis mudah di-CDN; backend kecil dan tunggal fungsi; batas kepercayaan jelas |
| Konsekuensi | CORS wajib dikonfigurasi; `VITE_API_BASE_URL` pada build; dua pipeline build |
| Trade-off | Konfigurasi origin menambah risiko salah konfigurasi (T-15) |

### ADR-05 — SQLite

| Aspek | Isi |
|---|---|
| Konteks | Data direktori kecil, satu tabel (Ov §8.3) |
| Keputusan | SQLite pada berkas lokal; akses melalui satu koneksi proses |
| Alasan | Tanpa infrastruktur DB terpisah; transaksi dan constraint cukup |
| Konsekuensi | Satu instans penulis; wajib volume persisten; backup melalui mekanisme SQLite |
| Trade-off | Tidak skalabel horizontal; `LIKE` tidak memakai indeks untuk substring |

### ADR-06 — Detached signature JSON dengan payload kanonis

| Aspek | Isi |
|---|---|
| Konteks | Signature harus terpisah dari dokumen dan dapat diperiksa/didokumentasikan (Ov §6.3, §6.6) |
| Keputusan | JSON berversi; yang ditandatangani adalah payload 8 field berurutan tetap (JSON ringkas), bukan berkas JSON; payload verifikasi dibangun dari hash dan fingerprint hasil hitung verifikator (A-04) |
| Alasan | Format JSON (whitespace, urutan key) tidak memengaruhi validitas; metadata penting terikat; perubahan hash/identitas/algoritma/timestamp membatalkan signature |
| Konsekuensi | Dua lapis hash disengaja; field di luar payload (`publicKeyPem`) tidak dilindungi signature, sehingga fingerprint wajib diperiksa |
| Trade-off | Bergantung pada kesepakatan serialisasi (OA-02) dan A-04 (OA-01); bukan PAdES |

### ADR-07 — Pengelolaan private key

| Aspek | Isi |
|---|---|
| Konteks | Private key harus berada dalam kendali pengguna (Ov §5.2) |
| Keputusan | Generate extractable sementara → ekspor PKCS#8 ke Blob untuk unduhan → re-import non-extractable untuk signing → lepas referensi; tanpa penyimpanan persisten; tanpa render DOM; Blob dilepas setelah unduhan |
| Alasan | Memungkinkan pengguna menyimpan kunci sambil meminimalkan paparan di aplikasi |
| Konsekuensi | Pemulihan setelah reload hanya dari berkas yang diunduh; public key pasangan harus diberikan terpisah saat impor |
| Trade-off | Tidak ada jaminan pelepasan memori; non-extractable tidak mencegah penyalahgunaan `sign()` oleh kode berbahaya; Blob bertahan sampai unduhan (OA-03) |

### ADR-08 — Strategi public key directory

| Aspek | Isi |
|---|---|
| Konteks | Perlu cara menemukan public key tanpa membangun PKI (Ov §7) |
| Keputusan | Direktori sederhana tanpa autentikasi; fingerprint unik; server menghitung ulang fingerprint; klien menghitung ulang lagi; nama self-asserted; kunci tertanam diberi peringatan |
| Alasan | Memenuhi kebutuhan edukatif tanpa mengklaim identitas terverifikasi |
| Konsekuensi | Peniruan nama mungkin; publikasi tidak dapat ditarik pada baseline |
| Trade-off | Kemudahan vs jaminan identitas; autentikasi/CA/X.509 di luar lingkup (Ov §3.2, OA-10) |

### ADR-09 — Tanpa pustaka tambahan untuk validasi, state, dan data fetching

| Aspek | Isi |
|---|---|
| Konteks | Skema tetap dan kecil; skala proyek kecil |
| Keputusan | Validator tulisan sendiri, React Context + `useReducer`, `fetch` tipis, SQL langsung |
| Alasan | Mengurangi permukaan rantai pasok dan kompleksitas |
| Konsekuensi | Validator harus diuji menyeluruh (TC-VER-03/04/05) |
| Trade-off | Lebih banyak kode validasi manual dibanding Zod/Ajv |

---

## 16. Requirement-to-Architecture Traceability

Notasi komponen: `FE` = frontend, `BE` = backend, `crypto/*` = modul di `src/crypto/`.

### 16.1 Fungsional

| Requirement | Modul | Komponen arsitektur | Tanggung jawab | Mekanisme implementasi |
|---|---|---|---|---|
| FR-01.01–01.04 | Key Pair Generator | `crypto/keys`, `crypto/pem`, `crypto/hash`, `GenerateKeyPanel` | Generate, ekspor PEM, fingerprint | `generateKey`, `exportKey(pkcs8/spki)`, SHA-256 atas DER SPKI (Bagian 8.A) |
| FR-01.05–01.06 | Key Pair Generator | `lib/download`, `KeyDownloadPanel` | Unduhan lokal | Blob + object URL + revoke; nama `ecdsa-p256-*` |
| FR-01.07 | Key Pair Generator | `KeyDownloadPanel` | Peringatan wajib | Teks selalu terlihat sebelum aksi unduh |
| FR-01.08 | Key Pair Generator | `KeySessionContext`, hook `beforeunload` | Peringatan keluar | Aktif bila Blob ada dan belum diunduh |
| FR-02.01 | Private Key Mgmt | Seluruh frontend, `apiClient`, `BE validation/publishBody` | Tidak ada transmisi | Tipe `PublishRequest` 5 field; penolakan `PRIVATE KEY` 400; network test |
| FR-02.02, 02.08 | Private Key Mgmt | `KeySessionContext` | Tanpa penyimpanan persisten; tanpa pemulihan | State memori saja; lint larangan Web Storage |
| FR-02.03, CR-20 | Private Key Mgmt | `crypto/keys` | Non-extractable | Re-import `extractable=false`, `["sign"]`; referensi extractable tidak disimpan |
| FR-02.04 | Private Key Mgmt | `crypto/keys`, `crypto/pem`, `PrivateKeyImport` | Impor PKCS#8 P-256 saja | Label `PRIVATE KEY`; error → ERR-01 |
| FR-02.05, 02.06 | Private Key Mgmt | `crypto/*`, lint, `KeyDownloadPanel` | Tanpa log/DOM | Aturan lint `console`; PEM tidak dirender |
| FR-02.07 | Private Key Mgmt | `KeySessionContext` | Hapus kunci | Aksi reset state |
| FR-02.09 | Private Key Mgmt | Teks UI/README | Tanpa klaim secure erasure | Tinjauan teks |
| FR-03.01 | Directory | `PublishDialog` | Pengungkapan + konfirmasi | Dialog menampilkan 5 item sebelum `POST` |
| FR-03.02 | Directory | `lib/apiClient` | Body 5 field | Tipe tetap |
| FR-03.03–03.04 | Directory | `BE validation/*`, `publicKeys.service` | Validasi + fingerprint hitung ulang | `node:crypto.createPublicKey`, DER 91 byte, SHA-256 |
| FR-03.05–03.06 | Directory | `publicKeys.service/repository`, DB | Duplikat → 409; simpan | UNIQUE constraint; INSERT parameterized; `uuid` + `created_at` server |
| FR-03.07–03.10 | Directory | `publicKeys.repository`, `validation/query` | Pencarian/ambil, hanya aktif | `LIKE … ESCAPE`, paginasi, `WHERE status='active'` |
| FR-03.11 | Directory | `lib/apiClient`, `crypto/keys` | Hitung ulang fingerprint klien | ERR-24 bila berbeda |
| FR-03.12 | Directory | `KeyRecordCard`, `PublicKeySourcePicker` | Tanpa klaim identitas | Teks self-asserted; pemindaian kata terlarang |
| FR-03.13 | Directory | `apiClient`, pages | Degradasi | ERR-16 tidak memblokir alur lokal |
| FR-03.14–03.15 | Directory | `publicKeys.repository`, `DirectorySearch` | Prefix, pembanding (Could) | Lihat 10.7 |
| FR-04.01 | Signing | `lib/fileGuard` | Validasi berkas | Ekstensi, ukuran, kosong, MIME peringatan |
| FR-04.02–04.03 | Signing | `lib/fileGuard`, `crypto/hash` | Byte asli + SHA-256 | `arrayBuffer()`, `digest` |
| FR-04.04 | Signing | `lib/displayName` | Validasi nama | Trim, NFC, 1–64, tanpa Cc/Zl/Zp |
| FR-04.05 | Signing | `crypto/keys` | Validasi kunci + fingerprint | `importPublicKey`, ERR-02 |
| FR-04.06 | Signing | `crypto/sign` | Timestamp | `toISOString()` |
| FR-04.07, CR-11…13 | Signing | `crypto/payload` | Payload kanonis | Perakitan eksplisit 8 field |
| FR-04.08, CR-10 | Signing | `crypto/sign` | Panggilan sign | `subtle.sign({ECDSA,SHA-256}, key, payloadBytes)` |
| FR-04.09, CR-19 | Signing | `crypto/sign` | Verifikasi mandiri | `subtle.verify` sebelum menyerahkan hasil |
| FR-04.10 | Signing | Seluruh signing path | Tanpa modifikasi/pengiriman dokumen | Tidak ada `fetch` pada jalur sign |
| FR-04.11–04.12 | Signing | `useSigning`, `KeySessionContext` | Status sibuk; kunci sesi | Reducer; konteks |
| FR-05.01–05.03, 05.08 | Detached Signature | `crypto/signatureFile` | Skema DR-04 konsisten dengan payload | Builder tunggal; validator yang sama dipakai pada parse |
| FR-05.02, CR-14 | Detached Signature | `crypto/encoding` | Base64url tanpa padding | Encoder/decoder ketat |
| FR-05.04 | Detached Signature | `crypto/verify` | Format JSON tidak berpengaruh | Payload direkonstruksi dari field, bukan dari teks JSON |
| FR-05.05–05.06 | Detached Signature | `lib/download`, `SignResult` | Unduhan; lintas sesi | Blob lokal; verifikasi tanpa server |
| FR-05.07 | Detached Signature | `crypto/signatureFile` | Isi terlarang | Builder tidak menerima private key/dokumen/nama berkas |
| FR-06.01 | Verification | `lib/fileGuard`, `useVerification` | Validasi input | ERR-10/07/08/09/22 tanpa status |
| FR-06.02–06.03 | Verification | `crypto/signatureFile` | Parse, skema, nilai | Validator ketat (A-05, A-15) |
| FR-06.04–06.05, 06.16 | Verification | `PublicKeySourcePicker`, `crypto/keys` | Sumber kunci, impor, peringatan | Prioritas pilihan → tertanam; label sumber |
| FR-06.06–06.08 | Verification | `crypto/verify`, `crypto/hash` | Pemeriksaan HASH/FINGERPRINT | Perbandingan string hex lowercase |
| FR-06.09, CR-15 | Verification | `crypto/payload`, `crypto/verify` | Rekonstruksi payload (A-04) | Field hitung verifikator |
| FR-06.10 | Verification | `crypto/verify` | ECDSA verify | `subtle.verify`; signature 64 byte |
| FR-06.11–06.12, BR-10…14, NFR-INT-06 | Verification | `deriveStatus` | Penetapan status | Fungsi murni atas 4 pemeriksaan |
| FR-06.13–06.14 | Verification | `CheckList`, `verifyDocument` | Hasil per-pemeriksaan; pemeriksaan independen berlanjut | Struktur `checks` |
| FR-06.15 | Verification | `VerifyResult` | Pernyataan makna | Teks selalu ditampilkan bersama VALID |
| FR-06.17 | Verification | Verifikasi tanpa `fetch` | Tanpa efek samping jaringan | Hanya `apiClient` untuk ambil kunci |
| FR-06.18 | Verification | `VerifyResult` | Pemberitahuan masa depan (Could) | Bandingkan timestamp dengan jam klien |
| FR-06.19, NFR-REL-01 | Verification | `crypto/*` | Deterministik | Tanpa state tersembunyi/waktu pada verifikasi |
| FR-07.01–07.12 | Inspection | `crypto/inspect`, `InspectionPanel`, `HexValue` | Tampilan nilai aktual | `InspectionData` dari komputasi; tanpa konstanta |
| FR-07.13 | Inspection | `HashDiff` | Sorotan beda hash | Perbandingan karakter per posisi |
| FR-07.14–07.15 | Inspection | `HexValue`, `crypto/inspect` | Salin; digest payload (Could) | Clipboard; `digest` payload |
| FR-08.01 | Error | Semua hook | Validasi sebelum kripto | Guard sebelum `crypto/*` |
| FR-08.02–08.04, 08.06 | Error | `lib/errors`, `crypto/errors` | Katalog, pesan aman, pemetaan DOMException | `AppError`/`CryptoError` |
| FR-08.05 | Error | `ErrorBoundary` | Pesan generik, aplikasi tetap usable | Boundary akar + reset |
| FR-08.07 | Error | `BE middleware/errorHandler` | Error API | JSON `{error:{code,message}}` |
| FR-08.08 | Error | Reducer hook fitur | Hasil kedaluwarsa dibersihkan | Aksi `INPUT_CHANGED` |

### 16.2 Nonfungsional, kripto, bisnis, data

| Requirement | Komponen | Tanggung jawab | Mekanisme |
|---|---|---|---|
| NFR-SEC-01 | Hosting/proxy | HTTPS | TLS ≥ 1.2, redirect, HSTS |
| NFR-SEC-02, NFR-COM-03, ERR-18 | `crypto/support`, `CryptoGate` | Cek secure context | `isSecureContext`, `crypto.subtle`, probe |
| NFR-SEC-03 | Lint, `crypto/*` | Tanpa `Math.random` | Aturan lint pada `src/` |
| NFR-SEC-04, NFR-PRV-01 | Seluruh klien | Tanpa private key/dokumen di API | Tidak ada jalur; network test |
| NFR-SEC-05 | `requestLog`, lint | Tanpa body/key di log | Log metadata saja |
| NFR-SEC-06 | `BE middleware/cors` | CORS allowlist | `FRONTEND_ORIGIN` |
| NFR-SEC-07 | `BE middleware/rateLimit` | Rate limit | `express-rate-limit`, 60/10 per menit |
| NFR-SEC-08 | `BE repositories` | SQL aman | Prepared statement |
| NFR-SEC-09, CR-04, CR-21 | `crypto/constants`, `BE validation` | Allowlist | Konstanta; perbandingan, bukan pemilihan |
| NFR-SEC-10 | `BE requestGuards` | Batas body | `limit: 16kb` → 413 |
| NFR-SEC-11 | Semua komponen UI | Render sebagai teks | Tanpa `dangerouslySetInnerHTML` (lint) |
| NFR-SEC-12, 13 | Hosting, `BE security` | CSP & header; tanpa skrip pihak ketiga | Konfigurasi header; lockfile |
| NFR-SEC-14 | `lib/fileGuard`, UI | Dokumen hanya byte | Tanpa viewer/pratinjau |
| NFR-PER-01…04 | `crypto/*`, `lib/fileGuard`, repository | Kinerja | Pengukuran; opsi Web Worker (OA-08); indeks DB |
| NFR-REL-02 | `apiClient`, pages | Degradasi direktori | ERR-16 tidak memblokir |
| NFR-REL-03, FR-04.01 | `lib/fileGuard` | Batas tepat 10.485.760 | Perbandingan `size` |
| NFR-REL-04 | `db/migrate` | Idempoten, persisten | `IF NOT EXISTS`, volume |
| NFR-USA-01…05 | Komponen UI | Bahasa, status teks+ikon, keyboard, responsif, monospace | Tailwind, `StatusBadge`, `HexValue` |
| NFR-COM-01, 02, 04, 05 | `crypto/*`, E2E | Lintas browser; interoperabilitas | Playwright 3 browser; uji Node/OpenSSL |
| NFR-MNT-01, 02, 06 | Struktur repo | TS strict; isolasi kripto; skema satu tempat | `crypto/` tanpa React; `signatureFile.ts`, `types/` |
| NFR-MNT-03…05, 07, 08 | Repo/README/config | Cakupan, README, fixture demo, env | Bagian 13.2 |
| NFR-PRV-02…04 | `db/migrate`, `PublishDialog`, UI | DB hanya DR-02; pengungkapan; tanpa pelacak | Skema tunggal; teks dialog |
| NFR-INT-01…05 | `lib/fileGuard`, `crypto/payload`, DB, `crypto/encoding` | Byte tak berubah; serialisasi deterministik; constraint; parsing ketat | Bagian 8 dan 9 |
| CR-01…03 | `crypto/hash`, `HashDiff` | SHA-256, avalanche | Known-answer test |
| CR-05…09 | `crypto/keys`, `crypto/pem` | Format kunci, fingerprint | PKCS#8/SPKI, RFC 7468 |
| CR-14, CR-23 | `crypto/encoding`, `crypto/inspect` | P1363, decoding ketat | 64 byte, bit sisa nol |
| CR-16 | Pengujian | Nonce non-deterministik | Verifikasi, bukan bandingkan byte |
| CR-17 | UI, README | Timestamp bukan bukti waktu tepercaya | Label |
| CR-18 | `deriveStatus` | Tidak pernah VALID bila ada gagal | Fungsi murni |
| CR-22 | Seluruh kripto | Hanya Web Crypto; server hanya validasi data publik (K-08) | Lint dan analisis statis |
| CR-24 | Uji interoperabilitas | Verifikasi independen | Node `crypto` `dsaEncoding:"ieee-p1363"` |
| BR-01…19 | `deriveStatus`, UI, API | Aturan bisnis | Lihat bagian terkait |
| DR-01…08 | DB, API, `signatureFile` | Data | Bagian 9 dan 10 |

Pemeriksaan kelengkapan: setiap kelompok FR-01…FR-08, seluruh NFR-SEC/PER/REL/USA/COM/MNT/PRV/INT, CR-01…CR-24, BR-01…BR-19, dan DR-01…DR-08 memiliki komponen penanggung jawab.

---

## 17. Architectural Constraints and Open Issues

### 17.1 Batasan arsitektur (final)

1. Stack tetap: React + TypeScript + Vite + Tailwind; Node + Express + TypeScript; SQLite; Web Crypto; REST JSON (Ov §4).
2. Kripto: SHA-256, ECDSA, P-256; PEM PKCS#8/SPKI; P1363 + Base64url (Ov §6).
3. Backend tidak menerima private key atau dokumen dan tidak menandatangani/memverifikasi (Ov §8.2).
4. Tanpa X.509/CA, TSA, PAdES, enkripsi dokumen, multi-signer (Ov §3.2).
5. Yang ditandatangani adalah byte dokumen (via hash dalam payload), bukan struktur PDF/DOCX; perubahan byte apa pun mengubah hash.
6. Direktori tanpa autentikasi; nama self-asserted; timestamp dari jam browser; kehilangan private key tidak dapat dipulihkan.
7. Satu instans backend (SQLite + limiter in-memory).
8. Browser target: Chrome, Edge, Firefox stabil terbaru; Safari/mobile di luar cakupan (OI-13).
9. Tidak ada klaim secure memory erasure, identitas terverifikasi, atau jaminan hukum.

### 17.2 Asumsi yang diwarisi dari Req (belum disetujui)

A-01 (serialisasi), A-02 (Base64url tanpa padding), A-03 (hex lowercase), A-04 (payload verifikasi dari nilai hitung), A-05 (klasifikasi status), A-06 (aturan nama), A-07 (kontrak API), A-08 (rate limit), A-09 (batas ukuran), A-10 (target kinerja), A-11 (allowlist saat verifikasi), A-12 (direktori tanpa penarikan), A-13 (UUID v4), A-14 (prioritas sumber kunci), A-15 (field tak dikenal ditolak), A-16 (verifikasi mandiri), A-17 (timestamp masa depan), A-18 (nama berkas), A-19, A-21, A-22. Arsitektur mengikuti seluruhnya apa adanya.

### 17.3 Risiko teknis

| ID | Risiko | Mitigasi |
|---|---|---|
| R-01 | XSS/supply chain mengekspos kemampuan `sign()` | CSP ketat, dependensi minimal, lockfile |
| R-02 | Perbedaan perilaku Web Crypto antar-browser (impor PKCS#8 dari OpenSSL, format SPKI) | Matriks uji 3×3; uji kunci OpenSSL |
| R-03 | Regresi hashing ganda atau serialisasi payload | Spy test, vektor payload tetap, analisis statis |
| R-04 | SQLite pada platform dengan filesystem sementara | Volume persisten; dokumentasi README |
| R-05 | `trust proxy`/CORS salah konfigurasi | Validasi `config.ts`, uji TC-DIR-10, panduan README |
| R-06 | Hashing 10 MB membekukan UI pada perangkat lemah | Ukur long task; siapkan Web Worker (OA-08) |
| R-07 | Pustaka native `better-sqlite3` gagal dibangun pada target deploy | Alternatif `node:sqlite` (OA-04) |
| R-08 | Pengguna mempercayai kunci direktori tanpa mencocokkan fingerprint | Peringatan, teks edukatif, pembanding manual (Could) |

### 17.4 Trade-off utama

| Trade-off | Pilihan | Harga |
|---|---|---|
| Keamanan lokal vs kemudahan | Kripto di klien, tanpa penyimpanan kunci | Tidak ada pemulihan; pengguna mengelola berkas kunci |
| Ketegasan vs toleransi | Parsing ketat | Berkas signature yang diedit secara tidak sah ditolak |
| Kesederhanaan vs identitas | Direktori tanpa autentikasi | Peniruan nama dimungkinkan, dimitigasi hanya oleh fingerprint dan peringatan |
| Minim dependensi vs kecepatan | Validator manual | Lebih banyak kode dan pengujian |

### 17.5 Keputusan final vs perlu validasi

**Final (mengikuti Ov/Req, tidak perlu persetujuan lanjutan):** seluruh stack; seluruh algoritma/format kripto; kripto hanya di browser; tidak ada endpoint signing/verification; satu tabel `public_keys`; kontrak endpoint Bagian 10; struktur layer; ADR-01…ADR-09.

**Perlu validasi/persetujuan pengampu:**

| ID | Isu | Rekomendasi arsitektur | Dampak |
|---|---|---|---|
| OA-01 | Rekonstruksi payload memakai hash/fingerprint hitung verifikator (A-04, OI-02, K-01) | Terapkan A-04 | Must; `crypto/verify`, TC-SC-02 |
| OA-02 | Sintaks serialisasi kanonis (A-01, OI-01, K-02) | Terapkan A-01 | Must; seluruh signature |
| OA-03 | Masa hidup Blob PEM private key sampai diunduh (K-03) | Lepas Blob setelah unduhan pertama; "Hapus kunci" melepasnya lebih awal | Should; keterbatasan dicatat di README |
| OA-04 | Driver SQLite dan hosting dengan volume persisten | `better-sqlite3`; alternatif `node:sqlite` | Should; deployment |
| OA-05 | Topologi final (domain terpisah vs satu domain) dan `TRUST_PROXY` | Terpisah; satu domain didukung | Should; CORS dan rate limit |
| OA-06 | Kode error tambahan `UNSUPPORTED_MEDIA_TYPE` dan `ROUTE_NOT_FOUND` (K-05) | Tambahkan ke katalog | Should; FR-08.04 |
| OA-07 | `LIKE` SQLite tidak melipat huruf non-ASCII | Terima keterbatasan; dokumentasikan | Could |
| OA-08 | Web Worker untuk hashing | Mulai di main thread; putuskan setelah mengukur NFR-PER-03 | Must bila ambang terlampaui |
| OA-09 | Cakupan CR-22 pada server (K-08) | `node:crypto` hanya untuk validasi data publik | Should |
| OA-10 | Penarikan/penghapusan record dan peniruan nama (OI-04) | Terima sebagai keterbatasan edukatif; dokumentasikan | Should; privasi |
| OA-11 | `style-src` CSP bila Tailwind/React menghasilkan gaya inline | Hindari gaya inline; bila perlu izinkan hanya untuk `style-src`, bukan skrip | Should |

### 17.6 Kriteria arsitektur siap diimplementasikan

Arsitektur dianggap siap bila OA-01 dan OA-02 telah diputuskan atau asumsinya diterima tertulis (selaras dengan kriteria selesai Req 10.5 butir e), dan struktur Bagian 6 dan 7 menjadi dasar kerangka repositori.

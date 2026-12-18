# Laporan Teknis — Aplikasi Web Tanda Tangan Digital Dokumen (SHA-256 + ECDSA P-256)

*(Draf ≤ 5 halaman untuk dikonversi ke PDF setelah menyisipkan tangkapan layar manual 3 browser dari Fase 7.)*

---

## 1. Ringkasan & Arsitektur Sistem

Aplikasi ini merupakan prototipe edukatif tanda tangan digital berbasis **Web Crypto API (`SubtleCrypto`)** di browser menggunakan **SHA-256** dan **ECDSA kurva NIST P-256 (`secp256r1`)**. Seluruh pemrosesan byte dokumen, pembangkitan kunci, penandatanganan (*detached signature* JSON v1.0), verifikasi, dan inspeksi kriptografi dieksekusi 100% di sisi klien (*browser*).

```text
[Perangkat Pengguna - Zona Privat]                [Server - Zona Publik]
  Dokumen, Private Key (PKCS#8),                    Backend Express + TS
  Signature JSON (.sig.json)                                │
         │ (tetap lokal)                                    ▼
         ▼                                           SQLite (public_keys)
  Frontend React + TS + Web Crypto ──(HTTPS JSON)──▶ hanya 5 field publik
                                                     (displayName, PEM SPKI,
                                                      fingerprint, alg, curve)
```

### Pemisahan Layer
- **Presentation (`pages/`, `components/`):** UI responsif berbahasa Indonesia (Tailwind CSS tanpa inline style dan tanpa `dangerouslySetInnerHTML`), merender seluruh data tak tepercaya sebagai teks dengan `<bdi dir="auto">`.
- **Application (`features/`, `lib/`):** orkestrasi alur kerja (`useReducer`, membersihkan hasil pada `INPUT_CHANGED`), validasi berkas (`fileGuard.ts`), unduhan lokal `Blob` (`download.ts`), dan klien API tipis (`apiClient.ts`) yang menghitung ulang *fingerprint* setiap respons direktori (`ERR-24`).
- **Cryptographic Core (`crypto/`):** 12 modul terisolasi tanpa React/DOM/`fetch`/Web Storage/`console.*`/`Math.random`:
  - `sign()`/`verify()` selalu menerima **byte UTF-8 *canonical payload* 8 field** (`formatVersion`, `documentHash`, `hashAlgorithm`, `signatureAlgorithm`, `curve`, `timestamp`, `signerDisplayName`, `publicKeyFingerprint`) dengan parameter `{ name: "ECDSA", hash: "SHA-256" }`, **bukan** digest dokumen mentah.
  - Format signature IEEE P1363 64 byte (`r‖s`) dikodekan sebagai Base64url tanpa padding (86 karakter, karakter akhir ∈ `{A, Q, g, w}`), divalidasi ketat sebelum `subtle.verify()`.
  - Signing wajib diikuti verifikasi mandiri (`ERR-03` bila pasangan kunci tidak cocok).
  - Status verifikasi diturunkan murni oleh `deriveStatus()`: `VALID` ⇔ `METADATA`, `HASH`, `FINGERPRINT`, `ECDSA` seluruhnya lulus.

---

## 2. Pengujian Tiga Skenario Wajib

Pengujian dilakukan menggunakan fixture standar (`fixtures/original.txt`, `tampered.txt`, `alice.public.pem`, `charlie.public.pem`, `sample.sig.json`):

| Skenario | Masukan | Hasil Pemeriksaan | Status |
|---|---|---|---|
| **S1 — Valid Signature** | `original.txt` + `sample.sig.json` + kunci Alice | METADATA Lulus, HASH Lulus, FINGERPRINT Lulus, ECDSA Lulus | **VALID** |
| **S2 — Tampered Document** | `tampered.txt` (`.` → `,`) + `sample.sig.json` + kunci Alice | HASH Gagal (`ERR-06`), ECDSA Gagal (`ERR-14`, Opsi A), `HashDiff` menyorot 61/64 karakter hex berbeda (efek avalanche) | **TIDAK VALID** |
| **S3a — Wrong Public Key** | `original.txt` + `sample.sig.json` + kunci Charlie | FINGERPRINT Gagal (`ERR-13`), ECDSA Gagal (`ERR-14`) | **TIDAK VALID** |
| **S3b — Wrong Signature** | `original.txt` + signature `other.txt` (`VEC-06`) + kunci Alice | HASH Gagal (`ERR-06`), ECDSA Gagal (`ERR-14`) | **TIDAK VALID** |

> **[SISIPKAN TANGKAPAN LAYAR DI SINI]:**
> - Screenshot 1: Halaman Verifikasi Skenario 1 (`VALID` + pernyataan makna + Panel Inspeksi) — Chrome / Edge / Firefox.
> - Screenshot 2: Halaman Verifikasi Skenario 2 (`TIDAK VALID` + `HashDiff` efek avalanche) — Chrome / Edge / Firefox.
> - Screenshot 3: Halaman Verifikasi Skenario 3 (`TIDAK VALID` + `ERR-13` FINGERPRINT Gagal) — Chrome / Edge / Firefox.

---

## 3. Analisis Keamanan & Keterbatasan

| Aspek / Ancaman | Kontrol Mitigasi | Risiko Residual / Keterbatasan |
|---|---|---|
| **Kerahasiaan Private Key** | Re-import PKCS#8 sebagai `CryptoKey` `non-extractable` (`["sign"]`); tanpa Web Storage/IndexedDB/cookie; PEM private key tidak dirender di DOM; Blob dilepas setelah unduhan pertama; backend menolak body yang memuat `PRIVATE KEY`. | `non-extractable` tidak mencegah kode berbahaya (XSS/ekstensi) di halaman yang sama memanggil `sign()` selama sesi; tidak ada klaim *secure memory erasure*. |
| **Integritas Dokumen & Metadata** | *Canonical payload* 8 field berurutan tetap; verifikasi Opsi A membangun payload dari hash dan fingerprint hasil hitung ulang; validasi ketat hex lowercase, timestamp round-trip, Base64url bit sisa nol, dan SPKI 91 byte kanonis (CS-03). | Field di luar payload (`publicKeyPem`) tidak ikut ditandatangani, namun dikompensasi oleh pemeriksaan `FINGERPRINT` dan validasi SPKI. |
| **Keaslian Public Key Direktori** | `UNIQUE(fingerprint)`, server dan klien sama-sama menghitung ulang SHA-256 DER SPKI (`ERR-24` bila tidak konsisten); peringatan *self-asserted* wajib tampil; kunci tertanam memunculkan peringatan khusus. | Tanpa CA/X.509 atau autentikasi akun, penyerang tetap dapat mendaftarkan kunci baru dengan nama pihak lain; pengguna wajib mencocokkan fingerprint lewat kanal independen. |
| **Keamanan API & XSS** | Query SQL seluruhnya *parameterized* (`better-sqlite3`), escape wildcard `LIKE`, CORS satu origin (`FRONTEND_ORIGIN`), `helmet`, rate limit (60 baca / 10 tulis per menit), batas body 16 KB (`413`), `Content-Type` (`415`), tanpa `dangerouslySetInnerHTML`, `<bdi dir="auto">` pada nama tampilan. | Timestamp berasal dari jam browser (bukan TSA); tidak ada revokasi kunci maupun pencegahan *replay*; penandatanganan ulang dengan kunci berbeda tetap menghasilkan `VALID` untuk kunci baru tersebut. |

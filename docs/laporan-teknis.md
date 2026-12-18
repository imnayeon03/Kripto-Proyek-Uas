# Laporan Teknis: Aplikasi Web Tanda Tangan Digital Dokumen (SHA-256 + ECDSA P-256)

| Keterangan | Detail |
|---|---|
| **Nama Anggota** | 1. `[Isi Nama Lengkap (NIM)]`<br>2. `[Isi Nama Lengkap (NIM)]`<br>3. `[Isi Nama Lengkap (NIM)]` |
| **Link YouTube** | https://youtu.be/n-26RmBx6r4 |
| **Link Deploy** | https://kripto-proyek-uas.vercel.app/ |

---

## 1. Tujuan

Aplikasi ini memberikan autentikasi pemegang kunci, pemeriksaan integritas dokumen (perubahan 1 byte terdeteksi), dan dasar nirsangkal edukatif pada dokumen digital. Dokumen tidak dienkripsi; keluaran sistem adalah tanda tangan terpisah (*detached signature*) berformat JSON v1.0. Aplikasi ini merupakan prototipe edukatif dan bukan tanda tangan elektronik tersertifikasi (tanpa Otoritas Sertifikat/X.509).

---

## 2. Arsitektur Sistem

Antarmuka dibuat dengan **React, TypeScript, Vite, dan Tailwind CSS**. Seluruh operasi kriptografi dan pemrosesan byte dokumen berjalan 100% di browser dengan **Web Crypto API (`SubtleCrypto`)**. Layanan direktori kunci publik (*backend* opsional **Express + TypeScript + SQLite**) hanya menyimpan 5 field publik (`displayName`, `publicKeyPem`, `fingerprint`, `algorithm`, `curve`); pada deployment Vercel HTTPS, alur kriptografi lokal berjalan penuh dan transfer kunci antarperangkat dilakukan dengan mengunggah berkas kunci publik PEM (atau direktori saat backend Node aktif).

| Modul | Masukan | Keluaran |
|---|---|---|
| **Kunci (`/kunci`)** | Opsional impor PEM atau buat baru | Berkas `private.pem` (PKCS#8) dan `public.pem` (SPKI 91 B), *fingerprint* SHA-256, serta publikasi opsional ke direktori |
| **Tanda tangan (`/tanda-tangan`)** | Dokumen, nama penandatangan (opsional), dan kunci sesi (`non-extractable`) | Berkas `.sig.json` v1.0 (*canonical payload* 8 field + signature `(r, s)` Base64url + `publicKeyPem`) & verifikasi mandiri |
| **Verifikasi (`/verifikasi`)** | Dokumen, `.sig.json`, dan *public key* (direktori / PEM lokal / tertanam) | Status `VALID` / `TIDAK VALID` / `FORMAT TIDAK DIDUKUNG`, 4 pemeriksaan independen, dan `HashDiff` |
| **Direktori (`/direktori`)** | Kata kunci nama / *fingerprint* | Pencarian kunci publik *self-asserted* tervalidasi ulang (`ERR-24`) & tautan ke verifikasi |
| **Panel Inspeksi** | Hasil tanda tangan & verifikasi | Hash SHA-256 dokumen, *canonical payload* 8 field, `(r, s)` 64 byte Base64url/hex, dan *fingerprint* SPKI |

### 2.1 Alur Penandatanganan (Alice)
Dokumen dibaca lokal sebagai `ArrayBuffer` → `SHA-256(dokumen)` menghasilkan digest 256 bit (`documentHash` hex *lowercase*). Aplikasi merakit *canonical payload* JSON ringkas UTF-8 tanpa BOM dengan urutan tetap 8 field (`formatVersion`, `documentHash`, `hashAlgorithm`, `signatureAlgorithm`, `curve`, `timestamp`, `signerDisplayName`, `publicKeyFingerprint`), lalu memanggil `crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, signingKey, payloadBytes)` untuk menghasilkan pasangan `(r, s)` IEEE P1363 (64 byte, 86 karakter Base64url tanpa padding). *Nonce* $k$ dibangkitkan secara internal oleh Web Crypto API; aplikasi tidak pernah membuat atau menyimpan *nonce*. Penandatanganan wajib lulus verifikasi mandiri (`ERR-03`) sebelum berkas `.sig.json` dapat diunduh.

### 2.2 Alur Verifikasi (Bob)
Bob menghitung ulang $e' = \text{SHA-256}(\text{dokumen diterima})$ dan *fingerprint* $\text{SHA-256}(\text{DER SPKI } 91\text{ byte})$ dari *public key* $Q$ yang dipilih Bob (direktori, berkas PEM lokal, atau kunci tertanam dengan peringatan khusus). Mengacu pada **Opsi A**, rekonstruksi *canonical payload* memakai $e'$ dan *fingerprint* hasil hitung ulang verifikator (bukan menyalin dari JSON), lalu `crypto.subtle.verify` memeriksa $w = s^{-1} \bmod n$, $u_1 = e_{\text{payload}}\cdot w \bmod n$, $u_2 = r\cdot w \bmod n$, $(x_1, y_1) = u_1 G + u_2 Q$, valid bila $x_1 \bmod n = r$. Tidak ada proses "dekripsi" tanda tangan untuk memperoleh hash asli. Status `VALID` hanya diturunkan oleh `deriveStatus()` bila `METADATA`, `HASH`, `FINGERPRINT`, dan `ECDSA` seluruhnya lulus.

### 2.3 Pemrosesan Kunci dan Data
- Kunci dibangkitkan dengan `generateKey({ name: "ECDSA", namedCurve: "P-256" })` dengan `signingKey` bertipe `non-extractable` (`["sign"]`) di memori sesi; ekspor unduhan memakai format PEM PKCS#8 dan SPKI.
- Kunci privat tidak pernah ditulis ke `localStorage`, `sessionStorage`, `IndexedDB`, cookie, DOM, maupun permintaan HTTP; backend direktori menolak body yang memuat `PRIVATE KEY`.
- `Fingerprint` = SHA-256 dari berkas DER SPKI kanonis 91 byte (`CS-03`).

![Gambar 1. Pembangkitan pasangan kunci ECDSA P-256 dan fingerprint SPKI di /kunci](screenshots/g1-kunci.png)  
*Gambar 1. Pembangkitan pasangan kunci ECDSA P-256 dan tampilan fingerprint di halaman `/kunci`.*

![Gambar 2. Hasil penandatanganan dokumen dan Panel Inspeksi Kriptografi di /tanda-tangan](screenshots/g2-tandatangan.png)  
*Gambar 2. Hasil penandatanganan `original.txt`, verifikasi mandiri lulus, dan Panel Inspeksi Kriptografi.*

---

## 3. Hasil Pengujian

Alice menandatangani `fixtures/original.txt` (51 byte) menghasilkan `sample.sig.json`, lalu verifikasi dijalankan pada deployment live (`https://kripto-proyek-uas.vercel.app/verifikasi`) menggunakan berkas uji `fixtures/`:

| Skenario | Perlakuan | Harapan | Hasil |
|---|---|---|---|
| **1. Normal** | `original.txt` + `sample.sig.json` + kunci Alice (`alice.public.pem`) | `VALID` | **VALID** |
| **2. Manipulasi dokumen** | `tampered.txt` (diubah 1 karakter `.` → `,`) + `sample.sig.json` + kunci Alice | `TIDAK VALID` | **TIDAK VALID** |
| **3a. Kunci publik salah** | `original.txt` + `sample.sig.json` + kunci Charlie (`charlie.public.pem`) | `TIDAK VALID` | **TIDAK VALID** |
| **3b. Tanda tangan dokumen lain** *(otomatis `VEC-06`)* | `original.txt` + signature `other.txt` + kunci Alice | `TIDAK VALID` | **TIDAK VALID** |

### 3.1 Skenario Normal
Hash yang dihitung ulang (`e83421d0...342a071d`), *fingerprint* Alice (`7e4ad5a8...0daa93e4`), metadata, dan verifikasi ECDSA seluruhnya lulus. Sistem menampilkan status `VALID` beserta pernyataan batas makna status.

![Gambar 3. Dokumen asli dan kunci publik yang tepat menghasilkan VALID](screenshots/s1-valid.png)  
*Gambar 3. Dokumen asli (`original.txt`) dan kunci publik yang tepat menghasilkan `VALID`.*

### 3.2 Manipulasi Dokumen
Perubahan satu karakter pada `tampered.txt` mengubah hash SHA-256 secara drastis (*avalanche effect*, **61 dari 64 karakter hex berbeda**). Pemeriksaan `HASH` (`ERR-06`) dan `ECDSA` (`ERR-14`) gagal.

![Gambar 4. Dokumen diubah satu karakter menghasilkan TIDAK VALID dan HashDiff](screenshots/s2-tampered.png)  
*Gambar 4. Dokumen diubah satu karakter (`tampered.txt`) menghasilkan `TIDAK VALID` dan sorotan `HashDiff`.*

### 3.3 Kunci Publik Salah & Tanda Tangan Dokumen Lain
Saat memakai `charlie.public.pem`, hash dokumen tetap cocok, namun pemeriksaan `FINGERPRINT` gagal (`ERR-13`: `7e4ad5a8...` vs `c4ddc33a...`) dan `ECDSA` gagal (`ERR-14`). Pengujian otomatis 3b (`VEC-06`, tanda tangan dokumen `other.txt`) juga menghasilkan `TIDAK VALID`.

![Gambar 5. Verifikasi dengan kunci publik milik Charlie menghasilkan TIDAK VALID](screenshots/s3-wrong-key.png)  
*Gambar 5. Verifikasi dengan kunci publik salah (`charlie.public.pem`) menghasilkan `TIDAK VALID` (`ERR-13` & `ERR-14`).*

---

## 4. Analisis Keamanan

| Aspek | Analisis & Kontrol |
|---|---|
| **Integritas** | Perubahan sekecil apa pun mengubah digest SHA-256 dan menggagalkan verifikasi ECDSA pada *canonical payload* 8 field (Opsi A). |
| **Autentikasi** | Signature sah hanya dapat dibuat oleh kunci privat $d$ pasangan dari kunci publik $Q$ (ECDSA P-256, kekuatan ≈ 128 bit) dan diverifikasi ulang via *fingerprint* SPKI 91 byte. |
| **Nirsangkal** | Terbatas pada bukti matematis kepemilikan kunci; tanpa CA/X.509 atau pembuktian identitas hukum, nirsangkal belum penuh secara hukum. |
| **Nonce $k$** | Dibangkitkan secara internal oleh CSPRNG Web Crypto API, bukan `Math.random()`, untuk mencegah kebocoran kunci privat $d$ akibat *nonce* berulang. |
| **Kerahasiaan Kunci & API** | `CryptoKey` *non-extractable* (`["sign"]`), tanpa Web Storage/cookie, tanpa `dangerouslySetInnerHTML`, `<bdi dir="auto">` untuk nama tampilan, SQL *parameterized*, CORS satu origin, `helmet`, dan *rate limiting* (60 baca / 10 tulis per menit). |

### 4.1 Keterbatasan dan Mitigasi
- **Direktori bersifat *self-asserted* tanpa login/CA:** Siapa pun dapat mendaftarkan *public key* memakai nama pihak lain. *Mitigasi:* tampilkan peringatan eksplisit di UI dan anjurkan pencocokan *fingerprint* lewat kanal independen (ke depan gunakan PKI/autentikasi).
- **Timestamp merupakan klaim jam browser:** Waktu penandatanganan bukan berasal dari *Trusted Timestamp Authority* (TSA). *Mitigasi:* tampilkan keterangan batas waktu di panel inspeksi; ke depan integrasikan TSA/RFC 3161.
- **Berkas kunci privat PEM tidak diproteksi kata sandi:** *Mitigasi:* peringatan penyimpanan aman wajib tampil; ke depan dapat dienkripsi PBKDF2 + AES-GCM (PKCS#8 terenkripsi).
- **Risiko kode di browser & ketiadaan revokasi:** *Non-extractable* tidak mencegah skrip berbahaya (XSS) di halaman yang sama memanggil `sign()` selama sesi; JavaScript tidak menjamin *secure memory erasure*; belum tersedia mekanisme revokasi kunci maupun anti-replay.

---

## 5. Kesimpulan

Seluruh modul wajib (**Kunci**, **Tanda Tangan**, **Verifikasi**, **Direktori**, dan **Panel Inspeksi**) telah diimplementasikan dan seluruh skenario pengujian (`S1`, `S2`, `S3a`, `S3b`) menghasilkan keluaran sesuai spesifikasi (`VALID`, `TIDAK VALID`, `TIDAK VALID`). Pengembangan lanjutan yang paling penting adalah integrasi autentikasi identitas pemilik kunci (PKI/CA) dan layanan *timestamp* tepercaya (TSA).

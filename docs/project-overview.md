# Project Overview — Aplikasi Web Tanda Tangan Digital Dokumen

> **Status dokumen:** Baseline keputusan proyek  
> **Versi:** 1.0  
> **Tanggal:** 10 Desember 2026  
> **Jenis proyek:** Aplikasi web edukatif kriptografi  
> **Algoritma utama:** SHA-256 dan ECDSA  
> **Kurva eliptik:** NIST P-256 (`secp256r1`)

## 1. Ringkasan Proyek

Aplikasi Web Tanda Tangan Digital Dokumen adalah aplikasi web edukatif untuk mengimplementasikan dan memperlihatkan proses pembuatan serta verifikasi tanda tangan digital pada dokumen menggunakan SHA-256 dan Elliptic Curve Digital Signature Algorithm (ECDSA).

Aplikasi menyediakan empat kemampuan utama: pembuatan pasangan kunci, penandatanganan dokumen, verifikasi dokumen, dan inspeksi proses kriptografi. Pengolahan dokumen dan operasi kriptografi dilakukan di browser agar private key dan dokumen pengguna tidak perlu dikirim ke server. Backend digunakan secara terbatas untuk menyediakan direktori public key.

Proyek ini berfokus pada pemahaman dan demonstrasi autentikasi berbasis kunci publik, integritas dokumen, serta konsep non-repudiation. Aplikasi ini merupakan prototipe edukatif, bukan layanan tanda tangan elektronik tersertifikasi atau pengganti penyelenggara sertifikasi elektronik.

## 2. Tujuan Proyek

1. Mengimplementasikan SHA-256 untuk menghasilkan message digest dokumen.
2. Mengimplementasikan ECDSA menggunakan kurva NIST P-256 untuk membuat dan memverifikasi tanda tangan digital.
3. Menunjukkan perbedaan fungsi private key untuk signing dan public key untuk verification.
4. Memastikan private key tetap berada dalam kendali pengguna dan tidak dikirim ke backend.
5. Memperlihatkan nilai hash, fingerprint public key, serta komponen tanda tangan `r` dan `s` untuk tujuan pembelajaran.
6. Menguji validitas tanda tangan melalui skenario dokumen asli, dokumen yang dimodifikasi, dan penggunaan kunci/signature yang tidak sesuai.

## 3. Ruang Lingkup

### 3.1 Termasuk dalam ruang lingkup

- Generate pasangan kunci ECDSA P-256.
- Ekspor private key dan public key dalam format PEM.
- Unduh private key sebagai berkas lokal pengguna.
- Publikasi dan pencarian public key melalui direktori public key.
- Penandatanganan dokumen PDF, DOCX, gambar (PNG/JPG), dan TXT.
- Pembuatan detached signature dalam format JSON.
- Verifikasi dokumen menggunakan detached signature dan public key.
- Perbandingan hash dokumen yang diharapkan dan hash hasil perhitungan ulang.
- Panel inspeksi SHA-256, fingerprint public key, dan signature `r` serta `s`.
- Penanganan signature atau dokumen yang tidak valid.
- Pengujian tiga skenario wajib dari spesifikasi tugas.

### 3.2 Tidak termasuk dalam ruang lingkup

- Enkripsi dokumen atau penyembunyian isi dokumen.
- Pemulihan dokumen dari signature.
- Penyimpanan permanen dokumen pengguna di server.
- Penyimpanan private key di server, database, `localStorage`, atau `sessionStorage`.
- Sertifikat digital X.509, Certificate Authority, atau verifikasi identitas hukum.
- Trusted Timestamp Authority (TSA).
- Tanda tangan elektronik tersertifikasi atau klaim kepatuhan hukum.
- Kolaborasi, alur persetujuan banyak penandatangan, dan tanda tangan massal.
- Integrasi tanda tangan ke dalam struktur internal PDF (PAdES).

## 4. Keputusan Teknologi

Keputusan berikut menjadi baseline implementasi. Perubahan hanya dilakukan jika ditemukan hambatan teknis yang nyata atau ada instruksi baru dari pengampu tugas.

| Area | Keputusan |
|---|---|
| Frontend | React.js + TypeScript |
| Build tool | Vite |
| Styling | Tailwind CSS |
| Backend | Node.js + Express.js + TypeScript |
| API | REST API berbasis JSON |
| Database | SQLite |
| Cryptography API | Browser Web Crypto API (`SubtleCrypto`) |
| Hash | SHA-256 |
| Digital signature | ECDSA |
| Elliptic curve | NIST P-256 (`secp256r1`) |
| Private key file | PEM, PKCS#8 |
| Public key file | PEM, SubjectPublicKeyInfo (SPKI) |
| Detached signature | JSON |
| Signature byte encoding | IEEE P1363 (`r || s`), Base64url |
| Hash display | Hexadecimal |
| Timestamp | ISO 8601 UTC dari jam browser, dinyatakan sebagai waktu yang diklaim penandatangan |
| Deployment | Frontend dan backend dideploy sebagai layanan terpisah atau satu domain dengan routing API |
| Transport | HTTPS wajib pada deployment |

### Alasan pemilihan

- **React + TypeScript + Vite:** struktur komponen dan tipe data membantu memisahkan halaman, alur kriptografi, validasi, dan API client.
- **Tailwind CSS:** mempercepat pembuatan antarmuka responsif tanpa menambah kompleksitas desain.
- **Node.js + Express:** backend ringan dan sesuai untuk API direktori public key; backend tidak menjalankan operasi signing.
- **SQLite:** cukup untuk data direktori public key pada prototipe, tanpa kebutuhan infrastruktur database terpisah.
- **Web Crypto API:** API kriptografi bawaan browser dan mendukung ECDSA P-256 serta SHA-256. Operasi kriptografi membutuhkan secure context; deployment harus menggunakan HTTPS.
- **PEM PKCS#8/SPKI:** format pertukaran kunci yang umum dan didukung operasi impor/ekspor Web Crypto API.
- **JSON detached signature:** metadata mudah diperiksa, didokumentasikan, dan diuji.
- **P-256:** didukung Web Crypto API dan merupakan pilihan kurva yang sesuai dengan standar NIST.

Backend tidak boleh menerima private key atau isi dokumen untuk keperluan signing/verifikasi. Backend hanya mengelola metadata dan public key.

## 5. Aktor dan Modul Fungsional

### 5.1 Aktor

- **Penandatangan (Alice):** membuat pasangan kunci, memublikasikan public key, dan menandatangani dokumen.
- **Penerima/Verifikator (Bob):** memilih dokumen, detached signature, dan public key untuk memeriksa tanda tangan.
- **Direktori public key:** layanan aplikasi yang menyimpan dan menyajikan public key beserta metadata publiknya.

Alice dan Bob adalah peran penggunaan aplikasi, bukan jenis akun yang berbeda.

### 5.2 Modul 1 — Key Pair Generator

Fungsi:
- Membuat pasangan kunci ECDSA dengan kurva P-256.
- Mengekspor private key sebagai PEM PKCS#8.
- Mengekspor public key sebagai PEM SPKI.
- Menyediakan unduhan private key dan public key.
- Menghitung SHA-256 fingerprint dari representasi DER public key.
- Menyediakan publikasi public key ke direktori.

Aturan keamanan:
- Private key tidak pernah dikirim ke API.
- Private key tidak disimpan di database, localStorage, atau sessionStorage.
- Kunci hanya berada di memori browser selama proses yang diperlukan.
- Setelah private key diekspor, aplikasi mengimpor ulang PKCS#8 untuk penggunaan signing sebagai `CryptoKey` non-extractable, lalu melepaskan referensi ke objek key extractable sejauh dapat dilakukan oleh aplikasi.
- Pengguna diberi peringatan bahwa kehilangan private key berarti dokumen yang ditandatangani dengan key tersebut tidak dapat ditandatangani ulang oleh pemiliknya.
- Pengguna diberi peringatan agar tidak membagikan private key.

Catatan: browser tidak menyediakan jaminan bagi aplikasi web untuk menghapus seluruh salinan material kunci dari memori secara forensik. Karena itu, aplikasi meminimalkan masa hidup dan paparan key, tetapi tidak mengklaim secure memory erasure.

### 5.3 Modul 2 — Document Signing

Input:
- Satu dokumen yang didukung.
- Private key PEM PKCS#8.
- Nama tampilan penandatangan.
- Public key pasangan yang sesuai atau public key yang diekspor saat pembuatan pasangan kunci.

Proses:
1. Validasi ukuran dan tipe berkas berdasarkan allowlist aplikasi.
2. Baca dokumen sebagai byte asli (`ArrayBuffer`).
3. Hitung SHA-256 dokumen untuk ditampilkan dan dimasukkan ke payload tanda tangan.
4. Hitung fingerprint public key.
5. Buat metadata signing dengan urutan field yang tetap.
6. Serialisasikan payload menggunakan aturan serialisasi kanonis proyek.
7. Jalankan ECDSA Signing dengan parameter SHA-256 atas byte UTF-8 payload kanonis menggunakan private key.
8. Encode signature IEEE P1363 (`r || s`) menjadi Base64url.
9. Buat detached signature JSON dan sediakan unduhan.

Dokumen tidak diubah dan signature disimpan sebagai berkas terpisah.

### 5.4 Modul 3 — Document Verification

Input:
- Dokumen yang diterima.
- Detached signature JSON.
- Public key dari signature atau public key yang dipilih dari direktori/berkas lokal.

Proses:
1. Parse JSON dan validasi versi serta struktur metadata.
2. Validasi algoritma dan kurva yang diizinkan.
3. Hitung ulang SHA-256 dari byte dokumen yang diterima.
4. Bandingkan hash hasil perhitungan ulang dengan `documentHash` pada payload.
5. Hitung fingerprint public key dan cocokkan dengan fingerprint yang terikat pada payload.
6. Rekonstruksi payload kanonis dari field yang telah divalidasi.
7. Jalankan ECDSA Verification menggunakan public key, payload kanonis, dan signature.
8. Tampilkan hasil verifikasi dan alasan kegagalan yang aman dipahami pengguna.

Status:
- **VALID:** hash dokumen cocok dan verifikasi ECDSA berhasil dengan public key yang fingerprint-nya cocok.
- **TIDAK VALID:** hash tidak cocok, signature tidak valid, public key tidak cocok, metadata tidak valid, atau proses verifikasi gagal.
- **FORMAT TIDAK DIDUKUNG:** berkas signature tidak sesuai versi/skema atau algoritma di luar kebijakan aplikasi.

Aplikasi tidak boleh menyatakan dokumen valid hanya karena hash cocok. Keputusan VALID memerlukan keberhasilan verifikasi tanda tangan.

### 5.5 Modul 4 — Cryptographic Inspection Panel

Menampilkan:
- Nama dan ukuran dokumen.
- SHA-256 dalam hexadecimal.
- Fingerprint public key.
- Algoritma dan kurva.
- Timestamp yang tercantum dalam payload.
- Signature dalam Base64url.
- Komponen `r` dan `s` dalam hexadecimal.
- Ringkasan payload kanonis yang ditandatangani.
- Status dan alasan hasil verifikasi.

Panel bersifat edukatif. Nilai yang ditampilkan harus berasal dari proses kriptografi aktual, bukan nilai simulasi.

## 6. Standar dan Detail Kriptografi

### 6.1 SHA-256

- Algoritma: SHA-256.
- Output: 256 bit (32 byte).
- Input: byte asli dari dokumen.
- Encoding tampilan: hexadecimal lowercase.
- Hash dihitung menggunakan `crypto.subtle.digest("SHA-256", documentBytes)`.

Perubahan sekecil apa pun pada byte dokumen akan menghasilkan digest yang berbeda dengan probabilitas sangat tinggi. Efek avalanche didemonstrasikan pada skenario dokumen yang dimodifikasi.

### 6.2 ECDSA

- Algoritma: ECDSA.
- Curve: P-256 (`secp256r1`).
- Digest untuk ECDSA: SHA-256.
- Signing key: private key.
- Verification key: public key.
- Nonce ECDSA ditangani oleh implementasi kriptografi bawaan browser; aplikasi tidak membuat nonce sendiri dan tidak menggunakan `Math.random()`.

Penting: Web Crypto API melakukan hashing sesuai parameter ECDSA ketika `sign()` atau `verify()` dipanggil. Aplikasi menghitung hash dokumen secara terpisah untuk inspeksi dan memasukkannya ke payload. Aplikasi **tidak** memberikan digest dokumen sebagai input `sign()` lalu tanpa sengaja meng-hash digest itu lagi dengan asumsi prosesnya sama dengan menandatangani dokumen.

### 6.3 Payload yang ditandatangani

Keputusan proyek: ECDSA menandatangani **payload metadata kanonis yang memuat SHA-256 dokumen**, bukan hanya metadata bebas dan bukan file JSON signature secara keseluruhan.

Payload kanonis memiliki field dan urutan tetap:

1. `formatVersion`
2. `documentHash`
3. `hashAlgorithm`
4. `signatureAlgorithm`
5. `curve`
6. `timestamp`
7. `signerDisplayName`
8. `publicKeyFingerprint`

Aturan:
- Nama field, urutan field, tipe data, dan encoding UTF-8 ditetapkan dalam implementasi.
- Tidak boleh ada field tambahan yang diam-diam masuk ke payload.
- Timestamp menggunakan format ISO 8601 UTC, misalnya `2026-12-10T14:30:00.000Z`.
- Timestamp berasal dari jam browser dan hanya merupakan klaim waktu penandatangan; bukan bukti waktu tepercaya.
- Verifikator membangun ulang payload dari metadata signature setelah validasi skema.
- Perubahan pada hash dokumen, identitas tampilan, timestamp, algoritma, kurva, atau fingerprint key menyebabkan verifikasi signature gagal.

### 6.4 Representasi signature

Web Crypto API menghasilkan signature ECDSA dalam format IEEE P1363 berupa gabungan fixed-width `r || s`. Untuk P-256, masing-masing komponen memiliki panjang 32 byte sehingga total signature adalah 64 byte.

- Berkas JSON menyimpan signature sebagai Base64url.
- Panel inspeksi memisahkan 32 byte pertama sebagai `r` dan 32 byte berikutnya sebagai `s`.
- `r` dan `s` ditampilkan dalam hexadecimal.
- Implementasi tidak boleh mengasumsikan format DER ASN.1 tanpa konversi eksplisit.

### 6.5 Format kunci

- Private key: PEM dengan struktur PKCS#8.
- Public key: PEM dengan struktur SubjectPublicKeyInfo (SPKI).
- Algoritma: EC.
- Kurva: P-256.
- Public key fingerprint: SHA-256 atas byte DER SPKI, ditampilkan sebagai hexadecimal.
- Private key hanya digunakan secara lokal pada browser.

### 6.6 Contoh struktur detached signature

Contoh konseptual:

```json
{
  "formatVersion": "1.0",
  "documentHash": {
    "algorithm": "SHA-256",
    "encoding": "hex",
    "value": "<64-hex-characters>"
  },
  "signatureAlgorithm": "ECDSA",
  "hashAlgorithm": "SHA-256",
  "curve": "P-256",
  "timestamp": "2026-12-10T14:30:00.000Z",
  "signer": {
    "displayName": "Alice",
    "publicKeyFingerprint": "<sha256-spki-fingerprint>",
    "publicKeyPem": "-----BEGIN PUBLIC KEY-----..."
  },
  "signature": {
    "encoding": "IEEE-P1363",
    "format": "base64url",
    "value": "<base64url-signature>"
  }
}
```

Catatan implementasi:
- Field payload kanonis yang ditandatangani adalah field yang ditentukan pada bagian 6.3. `publicKeyPem` tidak diserialisasikan sebagai field payload karena fingerprint-nya yang diikat ke signature.
- `documentHash` pada contoh adalah representasi metadata; saat rekonstruksi payload, gunakan nilai hash hexadecimal yang telah divalidasi.
- `publicKeyPem` adalah data publik untuk membantu verifikasi, bukan bukti bahwa identitas yang tertulis telah diverifikasi oleh pihak tepercaya.
- Skema JSON harus diberi versi agar perubahan di masa depan tidak merusak signature lama.

## 7. Direktori Public Key dan Model Kepercayaan

Direktori public key menyimpan:
- ID record.
- Nama tampilan pemilik kunci (self-asserted).
- Public key PEM SPKI.
- Fingerprint SHA-256 public key.
- Kurva dan algoritma.
- Waktu publikasi.
- Status publikasi (aktif/nonaktif jika mekanisme pengelolaan status diterapkan).

Keputusan keamanan:
- Direktori hanya menyimpan public key dan metadata publik.
- Tidak ada private key atau dokumen pengguna di database.
- Nama tampilan tidak dianggap sebagai identitas yang telah diverifikasi.
- Fingerprint menjadi identitas teknis kunci.
- Pengguna disarankan mencocokkan fingerprint melalui kanal lain yang dipercaya sebelum mengandalkan public key.
- Public key dari direktori tidak otomatis dipercaya hanya karena berhasil ditemukan.
- Untuk baseline edukatif, direktori adalah sarana publikasi dan penemuan kunci, bukan Certificate Authority.

Autentikasi akun, verifikasi email, sertifikat X.509, dan mekanisme identitas institusional tidak menjadi persyaratan baseline. Penambahan fitur tersebut akan memperluas ruang lingkup dan tidak boleh membuat aplikasi mengklaim jaminan identitas yang belum benar-benar dibangun.

## 8. Arsitektur Sistem

### 8.1 Frontend

Frontend bertanggung jawab atas:
- Antarmuka pengguna.
- Pemilihan dan pembacaan berkas lokal.
- Generate/import/export key melalui Web Crypto API.
- Hashing, signing, dan verification di browser.
- Penyusunan dan pembacaan detached signature JSON.
- Tampilan inspeksi kriptografi.
- Komunikasi dengan API direktori public key.

### 8.2 Backend

Backend bertanggung jawab atas:
- REST API direktori public key.
- Validasi skema metadata public key.
- Penyimpanan dan pencarian public key.
- Pengecekan duplikasi fingerprint.
- Penanganan error API dan pembatasan request dasar.

Backend **tidak** bertanggung jawab atas:
- Menerima private key.
- Melakukan signing atas nama pengguna.
- Menerima atau menyimpan dokumen untuk proses signing.
- Mengklaim identitas pemilik public key telah diverifikasi.

### 8.3 Database

SQLite menyimpan record public key dan metadata direktori. Database tidak menyimpan dokumen maupun private key.

Entitas inti: `public_keys`
- `id`
- `display_name`
- `public_key_pem`
- `fingerprint`
- `algorithm`
- `curve`
- `created_at`
- `status`

Fingerprint harus memiliki unique constraint.

### 8.4 Alur data tingkat tinggi

**Signing**
1. Pengguna memilih dokumen dan private key.
2. Browser membaca byte dokumen.
3. Browser menghitung SHA-256 dokumen.
4. Browser membuat payload kanonis.
5. Browser menjalankan ECDSA signing dengan private key.
6. Browser membuat dan mengunduh detached signature JSON.
7. Tidak ada dokumen atau private key yang dikirim ke backend.

**Verification**
1. Pengguna memilih dokumen dan signature JSON.
2. Browser membaca public key dari signature, direktori, atau berkas lokal.
3. Browser menghitung ulang SHA-256 dokumen.
4. Browser memvalidasi fingerprint dan metadata.
5. Browser merekonstruksi payload kanonis.
6. Browser menjalankan ECDSA verification.
7. Browser menampilkan hasil dan perbandingan hash.

## 9. Persyaratan Nonfungsional dan Keamanan

### 9.1 Keamanan

- Semua operasi kriptografi berjalan melalui Web Crypto API.
- Deployment wajib HTTPS karena Web Crypto API membutuhkan secure context.
- Tidak menggunakan `Math.random()` untuk kebutuhan kriptografi.
- Private key tidak dikirim ke server atau dicatat dalam log.
- Private key tidak disimpan di Web Storage.
- Input PEM dan JSON harus divalidasi sebelum diproses.
- Signature harus ditolak jika panjang atau encoding tidak sesuai.
- Algoritma dan kurva dibatasi pada allowlist proyek.
- Error tidak boleh membocorkan private key atau data sensitif.
- Backend menggunakan query parameterized dan validasi input.
- CORS dibatasi ke origin frontend yang diizinkan.
- Rate limiting diterapkan pada endpoint direktori public key.
- File diproses sebagai byte; aplikasi tidak menjalankan macro, script, atau konten dokumen.

### 9.2 Validasi berkas

- Ekstensi yang diizinkan: `.pdf`, `.docx`, `.png`, `.jpg`, `.jpeg`, `.txt`.
- Batas ukuran awal: 10 MB per dokumen.
- Nama file dan MIME type diperlakukan sebagai metadata tidak tepercaya.
- Validasi ekstensi, ukuran, dan MIME type dilakukan untuk pengalaman pengguna; MIME type saja tidak dianggap bukti tipe file.
- Karena file tidak diunggah ke backend, validasi file terutama dilakukan di browser.
- Aplikasi menampilkan pesan jika format atau ukuran tidak didukung.

Batas 10 MB merupakan keputusan operasional awal untuk menjaga responsivitas browser, bukan batas yang ditetapkan dokumen tugas.

### 9.3 Keandalan dan kompatibilitas

- Aplikasi menampilkan error yang jelas untuk key tidak cocok, PEM rusak, signature rusak, dan file kosong.
- Proses verifikasi harus deterministik untuk input yang sama.
- Operasi file besar tidak boleh membekukan antarmuka; gunakan Web Worker jika diperlukan.
- Target browser: versi stabil terbaru Chrome, Edge, dan Firefox yang mendukung Web Crypto API.
- Hasil verifikasi harus sama pada browser target untuk format input yang sama.

### 9.4 Privasi

- Dokumen diproses secara lokal dan tidak disimpan oleh aplikasi.
- Private key tidak dikirim ke server.
- Public key dan nama tampilan yang dipublikasikan bersifat publik.
- Aplikasi menjelaskan data apa yang dikirim ke direktori public key.

## 10. Ancaman dan Batas Keamanan

| Ancaman | Mitigasi baseline | Batasan |
|---|---|---|
| Dokumen dimodifikasi | Hash ulang dan ECDSA verification | Tidak mencegah orang membuat salinan dokumen baru |
| Signature dipalsukan | Verifikasi ECDSA dengan public key yang tepat | Keamanan bergantung pada private key |
| Public key salah | Fingerprint dan pencocokan key | Fingerprint harus diperoleh melalui kanal tepercaya |
| Private key dicuri | Tidak dikirim/disimpan server; peringatan pengguna | Perangkat pengguna yang terinfeksi tetap berisiko |
| Metadata signature diubah | Metadata penting masuk payload kanonis | Field di luar payload tidak memiliki perlindungan signature |
| Timestamp dimanipulasi | Timestamp ikut ditandatangani | Tidak membuktikan waktu objektif karena berasal dari jam browser |
| Penyalahgunaan direktori | Validasi, rate limit, unique fingerprint | Nama pemilik bersifat self-asserted |
| File berbahaya | Tidak dieksekusi; batas ukuran dan allowlist | Aplikasi bukan antivirus atau content sanitizer |

## 11. Skenario Pengujian Wajib dan Acceptance Criteria

### Skenario 1 — Normal / Valid Signature

Langkah:
1. Generate pasangan kunci Alice.
2. Publikasikan public key Alice.
3. Alice menandatangani dokumen asli.
4. Bob memasukkan dokumen, signature JSON, dan public key Alice.
5. Bob menjalankan verifikasi.

Expected result:
- Hash dokumen cocok.
- Fingerprint public key cocok.
- ECDSA verification berhasil.
- Status **VALID**.

### Skenario 2 — Tampered Document

Langkah:
1. Gunakan dokumen yang sudah ditandatangani.
2. Ubah minimal satu karakter atau satu spasi pada konten dokumen.
3. Verifikasi dokumen hasil perubahan menggunakan signature lama dan public key yang benar.

Expected result:
- Hash dokumen berubah.
- Perbandingan hash menunjukkan ketidakcocokan.
- ECDSA verification gagal.
- Status **TIDAK VALID**.

### Skenario 3 — Wrong Public Key / Signature

Langkah:
1. Gunakan dokumen dan signature milik Alice.
2. Verifikasi menggunakan public key milik pengguna lain atau signature dari dokumen berbeda.

Expected result:
- Fingerprint key tidak cocok atau ECDSA verification gagal.
- Status **TIDAK VALID**.

### Pengujian tambahan yang direkomendasikan

- Private key PEM rusak atau bukan pasangan yang sesuai.
- Signature JSON tidak valid atau field wajib hilang.
- Signature terpotong atau Base64url rusak.
- Metadata timestamp atau signer diubah.
- File kosong atau melebihi batas ukuran.
- File dengan ekstensi yang tidak diizinkan.
- Public key fingerprint duplikat.
- Dokumen dengan byte identik tetapi nama file berbeda.
- Verifikasi lintas browser.
- Pengujian bahwa private key dan dokumen tidak muncul pada request API.

## 12. Deliverables

1. Repository GitHub/GitLab berisi source code dan `README.md`.
2. Aplikasi web yang telah di-deploy dan dapat diakses.
3. Video demo maksimal 5 menit.
4. Laporan teknis maksimal 5 halaman yang memuat arsitektur, tangkapan layar tiga skenario pengujian, dan analisis keamanan.
5. Berkas contoh untuk demo: dokumen asli, dokumen yang dimodifikasi, pasangan kunci uji, dan detached signature.

## 13. Risiko dan Batasan Proyek

- Aplikasi tidak membuktikan identitas hukum penandatangan.
- Direktori public key tidak sama dengan PKI atau Certificate Authority.
- Timestamp browser bukan trusted timestamp.
- Kehilangan private key membuat pengguna tidak dapat menghasilkan signature baru dengan identitas kunci tersebut.
- Kompromi perangkat atau browser dapat mengekspos private key ketika digunakan.
- Aplikasi menandatangani representasi byte dokumen, bukan menyisipkan tanda tangan ke dalam struktur PDF/DOCX.
- Perubahan metadata internal file yang mengubah byte akan menyebabkan hash berbeda, meskipun tampilan visual dokumen mungkin terlihat sama.
- Non-repudiation merupakan sifat yang didukung oleh mekanisme tanda tangan dan tata kelola kunci; aplikasi edukatif ini tidak memberikan jaminan hukum absolut.

## 14. Definisi Keberhasilan Proyek

Proyek dianggap memenuhi tujuan apabila:
1. Semua empat modul wajib berfungsi.
2. SHA-256 menghasilkan digest 256-bit dari byte dokumen.
3. ECDSA P-256 dapat menghasilkan dan memverifikasi signature.
4. Private key tidak pernah dikirim ke backend.
5. Detached signature dapat digunakan untuk verifikasi setelah halaman/browser ditutup.
6. Tiga skenario wajib menghasilkan status sesuai expected result.
7. Panel inspeksi menampilkan nilai kriptografi yang benar-benar digunakan.
8. Aplikasi aktif melalui HTTPS dan dokumentasi instalasi tersedia.

## 15. Referensi

### Dokumen tugas
- *Aplikasi Web Tanda Tangan Digital Dokumen (SHA-256 + ECDSA)*, dokumen instruksi proyek perkuliahan, 2 halaman.

### Standar dan dokumentasi teknis
- NIST. **FIPS 186-5: Digital Signature Standard (DSS)**. https://csrc.nist.gov/pubs/fips/186-5/final
- NIST. **SP 800-186: Recommendations for Discrete Logarithm-Based Cryptography: Elliptic Curve Domain Parameters**. https://csrc.nist.gov/pubs/sp/800/186/final
- W3C. **Web Cryptography API**. https://www.w3.org/TR/WebCryptoAPI/
- MDN. **SubtleCrypto.sign()**. https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/sign
- MDN. **SubtleCrypto.verify()**. https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/verify
- IETF. **RFC 7517: JSON Web Key (JWK)**. https://www.rfc-editor.org/rfc/rfc7517
- OWASP. **File Upload Cheat Sheet**. https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html

---

## Catatan keputusan

Dokumen ini adalah baseline teknis proyek yang direkomendasikan berdasarkan spesifikasi tugas dan standar yang dirujuk. Ketentuan eksplisit dari dokumen tugas tetap menjadi persyaratan utama. Rekomendasi arsitektur, stack, batas ukuran file, struktur metadata, dan batasan fitur adalah keputusan desain proyek untuk membuat implementasi konsisten dan terukur.

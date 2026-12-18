# Software Requirements Specification — Aplikasi Web Tanda Tangan Digital Dokumen (SHA-256 + ECDSA P-256)

## 1. Document Information

| Atribut | Nilai |
|---|---|
| Nama dokumen | Software Requirements Specification (`requirements.md`) |
| Produk | Aplikasi Web Tanda Tangan Digital Dokumen (SHA-256 + ECDSA P-256) |
| Versi | 1.0 (Draft untuk review) |
| Tanggal | 11 Desember 2026 |
| Sumber kebenaran | `project-overview.md` v1.0 (10 Desember 2026) |
| Pembaca sasaran | AI coding agent, developer, penguji, pengampu tugas |
| Bahasa | Indonesia formal; istilah teknis baku dipertahankan |

### 1.1 Tujuan dokumen

Dokumen ini menerjemahkan baseline keputusan di `project-overview.md` menjadi kebutuhan sistem yang atomik, terukur, dapat diimplementasikan, dan dapat diuji. Dokumen ini **tidak mengubah** teknologi, algoritma, kurva, format kunci, format signature, arsitektur, maupun keputusan desain yang telah ditetapkan. Bila overview tidak menetapkan suatu detail yang dibutuhkan untuk implementasi, detail itu ditulis sebagai **asumsi bertanda `[A-nn]`** (Bagian 12) dan tidak disamarkan sebagai keputusan yang sudah disetujui.

### 1.2 Referensi utama

- `project-overview.md` v1.0 (selanjutnya "Overview"), dirujuk per nomor bagian, mis. "Ov §6.3".
- Dokumen tugas: *Aplikasi Web Tanda Tangan Digital Dokumen (SHA-256 + ECDSA)*.
- NIST FIPS 186-5 (DSS); NIST SP 800-186; W3C Web Cryptography API; MDN `SubtleCrypto.sign()`/`verify()`/`digest()`/`importKey()`/`exportKey()`.
- RFC 4648 §5 (Base64url); RFC 7468 (PEM); RFC 5958 (PKCS#8); RFC 5480 (SPKI untuk EC); IEEE P1363 (format signature `r‖s`).
- OWASP File Upload Cheat Sheet.

### 1.3 Konvensi dokumen

| Konvensi | Arti |
|---|---|
| **HARUS** / "wajib" | Persyaratan mengikat; prioritas Must |
| **SEBAIKNYA** | Prioritas Should |
| **DAPAT** | Prioritas Could |
| Prioritas | **Must** = wajib agar proyek memenuhi Overview §14; **Should** = penting, boleh ditunda hanya dengan alasan tertulis; **Could** = peningkatan opsional |
| ID | `FR-xx.yy` fungsional (xx = modul); `NFR-<KAT>-nn` nonfungsional; `CR-nn` kriptografi; `DR-nn` data; `BR-nn` aturan bisnis; `UC-nn` use case; `ERR-nn` error; `TC-<GRUP>-nn` test case; `A-nn` asumsi; `OI-nn` open issue |
| Acceptance Criteria (AC) | Tiap requirement ber-ID X memiliki AC yang dirujuk sebagai `AC-X`. Pada tabel requirement, AC ditulis di kolom "Acceptance Criteria" |
| Pewarisan atribut | Atribut **Aktor, Input, Output** ditetapkan pada tingkat modul FR-01…FR-08 dan berlaku untuk seluruh sub-requirement di bawahnya, kecuali dinyatakan lain |
| Tag sumber | **[E]** eksplisit di Overview; **[T]** turunan langsung yang konsisten dengan Overview; **[A-nn]** bergantung pada asumsi yang memerlukan validasi |

### 1.4 Glosarium

| Istilah | Definisi |
|---|---|
| Detached signature | Berkas JSON terpisah yang memuat metadata dan tanda tangan; dokumen tidak diubah |
| Payload kanonis | Rangkaian byte UTF-8 dari objek metadata 8 field berurutan tetap (Ov §6.3) yang menjadi input `sign()`/`verify()` |
| Fingerprint | SHA-256 atas byte DER SPKI public key, heksadesimal lowercase |
| P1363 | Format signature ECDSA fixed-width `r‖s`; untuk P-256 = 32 + 32 = 64 byte |
| Base64url | Encoding RFC 4648 §5 tanpa padding `=` [A-02] |
| Pemeriksaan (check) | Satu uji independen dalam verifikasi: METADATA, HASH, FINGERPRINT, ECDSA |

---

## 2. Product Scope

### 2.1 Tujuan sistem

Aplikasi web edukatif untuk membuat pasangan kunci ECDSA P-256, menandatangani dokumen (PDF, DOCX, PNG/JPG, TXT) menghasilkan detached signature JSON, memverifikasi dokumen, dan menampilkan proses kriptografi aktual. Semua operasi hash, signing, dan verifikasi berjalan di browser melalui Web Crypto API. Backend hanya menyediakan direktori public key (Ov §1, §2).

### 2.2 Batasan ruang lingkup

**Termasuk:** generate key pair; ekspor/unduh PEM; publikasi dan pencarian public key; signing; detached signature JSON; verifikasi; panel inspeksi; penanganan error; tiga skenario pengujian wajib (Ov §3.1).

**Tidak termasuk (HARUS tidak diimplementasikan atau diklaim):** enkripsi dokumen; pemulihan dokumen dari signature; penyimpanan dokumen atau private key di server/Web Storage; sertifikat X.509/CA; Trusted Timestamp Authority; klaim tanda tangan elektronik tersertifikasi/kepatuhan hukum; kolaborasi, multi-signer, tanda tangan massal; PAdES/penyisipan signature ke struktur PDF (Ov §3.2).

### 2.3 Pengguna dan aktor

| Aktor | Peran | Catatan |
|---|---|---|
| Penandatangan (Alice) | Generate key, publikasi public key, signing | Peran penggunaan, bukan jenis akun |
| Penerima/Verifikator (Bob) | Memilih dokumen, signature, public key; verifikasi | Peran penggunaan, bukan jenis akun |
| Direktori public key | Layanan backend penyimpan/penyaji public key dan metadata publik | Bukan CA; tidak memverifikasi identitas |

Tidak ada akun, login, atau autentikasi pada baseline (Ov §7).

### 2.4 Kapabilitas utama dan batas kepercayaan

| Kapabilitas | Modul | Lokasi eksekusi |
|---|---|---|
| Pembuatan & pengelolaan kunci | FR-01, FR-02 | Browser |
| Direktori public key | FR-03 | Browser (UI) + Backend (REST, SQLite) |
| Signing & detached signature | FR-04, FR-05 | Browser |
| Verifikasi | FR-06 | Browser (+ backend hanya untuk mengambil public key) |
| Inspeksi kriptografi | FR-07 | Browser |
| Error handling & validasi | FR-08 | Browser + Backend |

**Batas data ke server:** hanya `displayName`, `publicKeyPem`, `fingerprint`, `algorithm`, `curve` (publikasi) dan parameter pencarian. Dokumen, private key, signature JSON, dan hasil verifikasi **tidak pernah** dikirim ke backend.

---

## 3. Functional Requirements

Prioritas: Must / Should / Could. Atribut modul berlaku untuk seluruh baris di bawahnya (lihat 1.3).

### FR-01 — Key Pair Generator

| Atribut | Isi |
|---|---|
| Aktor | Penandatangan (Alice) |
| Input | Aksi "Generate key pair" (tanpa parameter pengguna; algoritma tetap ECDSA P-256) |
| Perilaku | Browser membuat pasangan kunci ECDSA P-256, mengekspor PEM, menghitung fingerprint, menyediakan unduhan, dan menyiapkan private key non-extractable untuk signing (lihat FR-02) |
| Output | Private key PEM PKCS#8 (hanya via unduhan lokal), public key PEM SPKI, fingerprint, dan `CryptoKey` signing non-extractable di memori |

| ID | Nama | Deskripsi | Acceptance Criteria | Prioritas |
|---|---|---|---|---|
| FR-01.01 | Generate key pair | Sistem HARUS membuat pasangan kunci dengan `crypto.subtle.generateKey({name:"ECDSA",namedCurve:"P-256"}, true, ["sign","verify"])`. [E Ov §5.2, §6.2] | (1) Kunci publik hasil ekspor SPKI berukuran 91 byte DER dan berisi OID `id-ecPublicKey` + `prime256v1`. (2) Dua kali generate berurutan menghasilkan fingerprint berbeda. (3) Tidak ada pemanggilan jaringan selama generate | Must |
| FR-01.02 | Ekspor private key PEM | Sistem HARUS mengekspor private key via `exportKey("pkcs8")` dan membungkusnya sebagai PEM berlabel `PRIVATE KEY` (CR-08). [E Ov §5.2, §6.5] | PEM dapat diimpor ulang oleh `importKey("pkcs8")` dan dikenali OpenSSL (`openssl pkey -in <file> -text -noout` menyebut `prime256v1`/`P-256`) | Must |
| FR-01.03 | Ekspor public key PEM | Sistem HARUS mengekspor public key via `exportKey("spki")` sebagai PEM berlabel `PUBLIC KEY`. [E Ov §5.2, §6.5] | PEM dapat diimpor oleh `importKey("spki")` dan dikenali OpenSSL (`openssl pkey -pubin`) | Must |
| FR-01.04 | Fingerprint | Sistem HARUS menghitung dan menampilkan fingerprint public key sesuai CR-09. [E Ov §5.2, §6.5] | Nilai = 64 karakter hex lowercase dan sama dengan `openssl pkey -pubin -in pub.pem -outform DER ‹pipe› sha256sum` | Must |
| FR-01.05 | Unduh private key | Sistem HARUS menyediakan unduhan private key sebagai berkas lokal (`Blob` + object URL; URL dicabut setelah dipakai) dengan nama `ecdsa-p256-private-<8 hex pertama fingerprint>.pem` [A-18]. [E Ov §3.1] | Unduhan tidak memicu request jaringan apa pun (diverifikasi lewat network log); isi berkas = PEM FR-01.02 | Must |
| FR-01.06 | Unduh public key | Sistem HARUS menyediakan unduhan public key sebagai `ecdsa-p256-public-<8 hex>.pem`. [E Ov §5.2] | Isi berkas = PEM FR-01.03 | Must |
| FR-01.07 | Peringatan kunci | Sistem HARUS menampilkan di dekat tombol unduh private key dua peringatan: (a) kehilangan private key berarti pemilik tidak dapat membuat signature baru dengan identitas kunci itu; (b) private key tidak boleh dibagikan. [E Ov §5.2] | Kedua teks terlihat sebelum aksi unduh dapat dilakukan dan tidak tersembunyi di balik interaksi tambahan | Must |
| FR-01.08 | Peringatan keluar halaman | Sistem SEBAIKNYA memicu konfirmasi `beforeunload` bila key pair baru dibuat tetapi private key belum diunduh. [T] | Menutup/memuat ulang tab sebelum unduhan memunculkan konfirmasi; setelah unduhan tidak muncul | Should |

### FR-02 — Private Key Management

| Atribut | Isi |
|---|---|
| Aktor | Penandatangan (Alice) |
| Input | Berkas PEM private key (impor) atau private key hasil FR-01 dalam sesi yang sama |
| Perilaku | Private key hanya hidup di memori browser sebagai `CryptoKey` non-extractable untuk signing; tidak pernah dikirim atau disimpan persisten |
| Output | `CryptoKey` (`extractable=false`, usages `["sign"]`) atau error ERR-01 |

| ID | Nama | Deskripsi | Acceptance Criteria | Prioritas |
|---|---|---|---|---|
| FR-02.01 | Larangan transmisi | Private key (PEM, DER, JWK, atau turunannya) HARUS tidak pernah ada pada URL, header, body, atau WebSocket request apa pun, pada semua alur. [E Ov §4, §5.2, §9.1] | Network capture seluruh skenario uji tidak memuat teks `PRIVATE KEY` maupun potongan base64 private key; backend menolak body yang memuat penanda `PRIVATE KEY` dengan 400 (DR-06) | Must |
| FR-02.02 | Larangan penyimpanan persisten | Private key HARUS tidak disimpan di `localStorage`, `sessionStorage`, IndexedDB, cookie, Cache Storage, atau penyimpanan persisten lain. [E Ov §5.2, §9.1] | Setelah alur generate/sign, enumerasi seluruh penyimpanan browser tidak memuat material kunci | Must |
| FR-02.03 | Re-import non-extractable | Setelah ekspor PKCS#8, sistem HARUS mengimpor ulang PKCS#8 menjadi `CryptoKey` dengan `extractable=false`, usages `["sign"]`, dan HARUS tidak mempertahankan referensi ke objek key yang extractable di state/closure aplikasi sejauh dapat dikendalikan aplikasi. [E Ov §5.2] | (1) `signingKey.extractable === false`. (2) `exportKey` pada kunci itu ditolak (`InvalidAccessError`). (3) Tinjauan kode mengonfirmasi tidak ada referensi tersisa (keterbatasan: pelepasan memori tidak dapat diuji black-box, OI-10) | Must |
| FR-02.04 | Impor private key | Sistem HARUS menerima berkas PEM berlabel `PRIVATE KEY` (PKCS#8, EC P-256) lewat pemilih berkas dan mengimpornya sesuai FR-02.03. Label lain (`EC PRIVATE KEY`/SEC1, `ENCRYPTED PRIVATE KEY`, `RSA PRIVATE KEY`), kurva selain P-256, dan PEM rusak HARUS ditolak dengan ERR-01. [E Ov §5.3, §6.5; T] | Tiap kasus negatif menghasilkan ERR-01 dengan pesan yang membedakan penyebab umum; PKCS#8 P-256 buatan OpenSSL berhasil diimpor | Must |
| FR-02.05 | Tanpa kebocoran log | Material private key HARUS tidak muncul di `console.*`, pesan error, URL, atau telemetri. [E Ov §9.1] | Spy pada `console` selama alur normal dan alur error paksa tidak menangkap PEM/base64 kunci | Must |
| FR-02.06 | Tidak dirender di DOM | Teks PEM private key SEBAIKNYA tidak dirender di DOM; hanya tersedia sebagai unduhan. [T] | Pencarian DOM setelah generate tidak menemukan `BEGIN PRIVATE KEY` | Should |
| FR-02.07 | Hapus kunci dari memori | Sistem SEBAIKNYA menyediakan aksi "Hapus kunci dari sesi" yang mengosongkan referensi `CryptoKey` dan mereset state signing. [T] | Setelah aksi, penandatanganan menuntut impor ulang; UI menampilkan state kosong | Should |
| FR-02.08 | Masa hidup sesi | Kunci HARUS hanya ada selama halaman/sesi berjalan dan HARUS tidak dipulihkan otomatis setelah reload. [E Ov §5.2] | Setelah reload, private key harus diimpor ulang | Must |
| FR-02.09 | Tanpa klaim secure erasure | UI dan dokumentasi HARUS tidak mengklaim penghapusan memori aman (secure memory erasure). [E Ov §5.2 catatan] | Tinjauan teks UI/README tidak memuat klaim tersebut; teks justru menyebut meminimalkan masa hidup key | Must |

### FR-03 — Public Key Directory

| Atribut | Isi |
|---|---|
| Aktor | Alice (publikasi), Bob (pencarian/pengambilan), Direktori public key (layanan) |
| Input | Publikasi: `displayName`, public key PEM SPKI (fingerprint dihitung klien). Pencarian: teks nama atau fingerprint |
| Perilaku | Backend memvalidasi, menyimpan, dan menyajikan public key beserta metadata publik; tidak mengklaim identitas terverifikasi |
| Output | Record public key (DR-03) atau error API (ERR-12, 15, 16, 17, 20, 21) |

| ID | Nama | Deskripsi | Acceptance Criteria | Prioritas |
|---|---|---|---|---|
| FR-03.01 | Publikasi eksplisit + pengungkapan data | Publikasi HARUS hanya terjadi atas aksi eksplisit pengguna. Sebelum kirim, UI HARUS menampilkan daftar data yang dikirim (nama tampilan, public key PEM, fingerprint, algoritma, kurva) dan menyatakan bahwa data itu bersifat publik, lalu meminta konfirmasi. [E Ov §3.1, §9.4] | Tidak ada request `POST` sebelum konfirmasi; teks pengungkapan memuat kelima item | Must |
| FR-03.02 | Isi request publikasi | Klien HARUS mengirim body JSON hanya dengan key `displayName`, `publicKeyPem`, `fingerprint`, `algorithm:"ECDSA"`, `curve:"P-256"`. [T Ov §7, §8.2] | Body request tepat memuat lima key itu; tidak ada key lain | Must |
| FR-03.03 | Validasi sisi server | Backend HARUS memvalidasi: tipe dan panjang field, aturan `displayName` (DR-05), `algorithm`/`curve` sesuai allowlist, PEM berupa tepat satu blok `PUBLIC KEY` yang dapat di-parse sebagai SPKI EC P-256. Backend HARUS menolak (400) body yang memuat penanda private key atau blok PEM tambahan. [E Ov §8.2, §9.1; T] | Kasus negatif (PEM rusak, P-384, RSA, blok private key, nama >64, key tambahan) masing-masing ditolak 400 dengan kode `REQUEST_INVALID` dan tanpa record baru | Must |
| FR-03.04 | Fingerprint dihitung ulang server | Backend HARUS menghitung SHA-256 atas DER SPKI dari `publicKeyPem` dan menolak (400) bila berbeda dari `fingerprint` yang dikirim. [T Ov §7, §8.3] | Request dengan fingerprint tidak cocok ditolak; record tersimpan selalu memiliki fingerprint yang konsisten dengan PEM-nya | Must |
| FR-03.05 | Fingerprint unik | Publikasi fingerprint yang sudah ada HARUS ditolak dengan HTTP 409 `DUPLICATE_FINGERPRINT`; tidak ada record baru dan UI menampilkan record yang sudah ada. [E Ov §8.2, §8.3] | Dua `POST` identik: pertama 201, kedua 409; tabel berisi 1 baris | Must |
| FR-03.06 | Penyimpanan record | Backend HARUS menyimpan record sesuai DR-02 memakai query parameterized dan mengembalikan 201 dengan record (DR-03). `id`, `created_at`, `status` ditetapkan server. [E Ov §8.3; A-13] | Record tersimpan dengan `status="active"` dan `created_at` ISO 8601 UTC | Must |
| FR-03.07 | Pencarian berdasarkan nama | Backend HARUS mendukung pencarian substring nama tanpa membedakan huruf besar/kecil, urutan terbaru-dulu, dengan paginasi (default 20, maksimum 100); karakter wildcard `%` dan `_` HARUS di-escape. [E Ov §3.1; A-07] | Pencarian "ali" menemukan "Alice"; `q=%` tidak mengembalikan seluruh tabel; `pageSize=101` ditolak 400 | Must |
| FR-03.08 | Pengambilan per fingerprint | Backend HARUS menyediakan pengambilan record dengan fingerprint tepat (64 hex lowercase); tidak ada → 404 `PUBLIC_KEY_NOT_FOUND`. [E Ov §3.1; A-07] | Fingerprint ada → 200; tidak ada → 404; format salah → 400 | Must |
| FR-03.09 | Pengambilan per ID | Backend SEBAIKNYA menyediakan pengambilan per `id`. [A-07] | ID valid → 200; ID tak dikenal → 404 | Should |
| FR-03.10 | Hanya record aktif | Pencarian dan pengambilan HARUS hanya mengembalikan record ber-`status="active"`. [E Ov §7] | Record yang disisipkan langsung ke DB dengan `status="inactive"` tidak muncul pada hasil | Must |
| FR-03.11 | Fingerprint dihitung ulang klien | Klien HARUS menghitung ulang fingerprint dari `publicKeyPem` hasil direktori dan HARUS tidak memercayai field `fingerprint` dari server. Bila berbeda → ERR-24 dan kunci tidak dapat dipakai. [T Ov §7 "tidak otomatis dipercaya"] | Server tiruan yang mengembalikan fingerprint salah memicu ERR-24 | Must |
| FR-03.12 | Tanpa klaim identitas | UI HARUS menampilkan bahwa nama pemilik bersifat self-asserted dan menyarankan pencocokan fingerprint lewat kanal lain; UI HARUS tidak memakai kata "terverifikasi", "terpercaya", atau "resmi" untuk record direktori. [E Ov §7] | Pemindaian teks UI tidak menemukan kata terlarang; peringatan tampil pada hasil pencarian dan pemilihan kunci | Must |
| FR-03.13 | Degradasi bila direktori tidak tersedia | Kegagalan direktori (jaringan/5xx) HARUS menghasilkan ERR-16 tanpa mengganggu signing/verifikasi yang memakai berkas kunci lokal. [T Ov §4, §8] | Dengan backend dimatikan, Skenario 1 memakai berkas kunci lokal tetap VALID | Must |
| FR-03.14 | Pencarian prefix fingerprint | Sistem DAPAT mendukung pencarian prefix fingerprint (minimal 8 hex). [T] | Prefix ≥8 hex menghasilkan daftar; <8 hex ditolak | Could |
| FR-03.15 | Pembanding fingerprint manual | UI DAPAT menyediakan kolom untuk menempel fingerprint yang diharapkan dan menampilkan cocok/tidak cocok terhadap fingerprint kunci terpilih. [T Ov §7] | Input cocok → indikator cocok; berbeda 1 karakter → tidak cocok | Could |

### FR-04 — Document Signing

| Atribut | Isi |
|---|---|
| Aktor | Penandatangan (Alice) |
| Input | Satu dokumen; private key (FR-02); nama tampilan penandatangan; public key pasangan (PEM SPKI, dari berkas atau dari sesi FR-01) |
| Perilaku | Memvalidasi input, meng-hash dokumen, membangun payload kanonis, menandatangani, dan memverifikasi sendiri hasilnya sebelum menyerahkan signature |
| Output | Nilai SHA-256, fingerprint, timestamp, payload kanonis, signature P1363 (64 byte), atau error |

| ID | Nama | Deskripsi | Acceptance Criteria | Prioritas |
|---|---|---|---|---|
| FR-04.01 | Validasi berkas | Sistem HARUS menerima tepat satu dokumen dengan ekstensi (tanpa membedakan huruf besar/kecil, dinilai dari ekstensi terakhir) `.pdf`, `.docx`, `.png`, `.jpg`, `.jpeg`, `.txt`, ukuran 1 s.d. 10 MB (10.485.760 byte), dan HARUS menolak berkas kosong. Nama dan MIME type diperlakukan tidak tepercaya; ketidaksesuaian MIME dengan ekstensi menghasilkan peringatan non-blokir. [E Ov §5.3, §9.2; A-11] | Matriks uji: `a.PDF` diterima; `a.pdf.exe` ditolak ERR-07; 10.485.760 byte diterima; 10.485.761 byte ditolak ERR-08; 0 byte ditolak ERR-09 | Must |
| FR-04.02 | Pembacaan byte asli | Sistem HARUS membaca dokumen sebagai `ArrayBuffer` tanpa dekode teks, normalisasi newline, atau transformasi lain. [E Ov §5.3, §6.1] | Dua berkas `.txt` identik kecuali CRLF vs LF menghasilkan SHA-256 berbeda dan masing-masing sama dengan `sha256sum` | Must |
| FR-04.03 | SHA-256 dokumen | Sistem HARUS menghitung `crypto.subtle.digest("SHA-256", bytes)` dan menampilkannya sebagai 64 hex lowercase (CR-01). [E Ov §5.3, §6.1] | Nilai sama dengan `sha256sum` untuk berkas biner uji; known-answer test CR-01 lulus | Must |
| FR-04.04 | Nama tampilan | Sistem HARUS mewajibkan `signerDisplayName` sesuai DR-05 (trim, NFC, 1–64 code point, tanpa karakter kontrol). [E Ov §5.3, §6.3; A-06] | Nama kosong, 65 code point, atau memuat `\n` ditolak ERR-23; "  Alice " tersimpan sebagai "Alice" | Must |
| FR-04.05 | Validasi kunci dan fingerprint | Sistem HARUS memvalidasi private key (FR-02.04) dan public key (PEM SPKI P-256; selain itu ERR-02), lalu menghitung fingerprint kunci publik sesuai CR-09. [E Ov §5.3] | PEM public key rusak → ERR-02; fingerprint sama dengan nilai FR-01.04 untuk pasangan yang sama | Must |
| FR-04.06 | Timestamp | Sistem HARUS menetapkan `timestamp = new Date().toISOString()` pada saat signing (format `YYYY-MM-DDTHH:mm:ss.sssZ`) dan melabelinya "klaim waktu penandatangan". [E Ov §4, §6.3] | Format sesuai regex DR-05; selisih terhadap jam sistem uji ≤ 5 detik; dua signing berbeda menghasilkan timestamp yang dibuat ulang | Must |
| FR-04.07 | Payload kanonis | Sistem HARUS membangun payload kanonis sesuai CR-11–CR-13, tanpa field tambahan. [E Ov §5.3, §6.3] | String payload sama byte-per-byte dengan vektor uji CR-11 untuk input tetap | Must |
| FR-04.08 | Pemanggilan sign | Sistem HARUS memanggil `crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"}, privateKey, payloadBytes)` dengan `payloadBytes` = byte UTF-8 payload kanonis. Sistem HARUS tidak memberikan digest dokumen sebagai input `sign()` (CR-10). [E Ov §5.3, §6.2] | Spy pada `subtle.sign`: argumen data = byte payload; hasil 64 byte | Must |
| FR-04.09 | Verifikasi mandiri pasca-signing | Sebelum menyediakan unduhan, sistem HARUS memverifikasi signature yang baru dibuat dengan public key yang diberikan (`subtle.verify`). Bila gagal → ERR-03 dan tidak ada berkas signature ditawarkan. [T Ov §5.3 "pasangan yang sesuai"; A-16] | Private key Alice + public key Charlie → ERR-03 dan tanpa unduhan | Must |
| FR-04.10 | Dokumen tidak berubah/tidak dikirim | Sistem HARUS tidak memodifikasi dokumen dan tidak mengirim dokumen ke jaringan. [E Ov §5.3, §8.4] | Network log selama signing nol request yang memuat byte dokumen; dokumen sumber tidak berubah | Must |
| FR-04.11 | Status proses | Sistem SEBAIKNYA menampilkan status sibuk dan mencegah submit ganda selama signing. [T Ov §9.3] | Klik ganda menghasilkan satu signature | Should |
| FR-04.12 | Pemakaian kunci sesi | Sistem SEBAIKNYA mengizinkan penggunaan langsung key pair hasil FR-01 pada sesi yang sama tanpa impor ulang berkas. [T] | Alur generate → sign tanpa memilih berkas kunci berhasil | Should |

### FR-05 — Detached Signature Generation

| Atribut | Isi |
|---|---|
| Aktor | Penandatangan (Alice) |
| Input | Hasil FR-04 yang lulus verifikasi mandiri |
| Perilaku | Menyusun detached signature JSON sesuai DR-04 dan menyediakan unduhan lokal |
| Output | Berkas `<nama-dokumen>.sig.json` (UTF-8) |

| ID | Nama | Deskripsi | Acceptance Criteria | Prioritas |
|---|---|---|---|---|
| FR-05.01 | Skema JSON | Sistem HARUS menghasilkan JSON sesuai skema DR-04 dengan tepat field yang didefinisikan (`formatVersion:"1.0"`, `documentHash`, `signatureAlgorithm`, `hashAlgorithm`, `curve`, `timestamp`, `signer{displayName,publicKeyFingerprint,publicKeyPem}`, `signature{encoding,format,value}`). [E Ov §5.3, §6.6] | Output lulus validasi skema DR-04; tidak ada field lain | Must |
| FR-05.02 | Encoding signature | `signature.value` HARUS Base64url tanpa padding dari 64 byte P1363 `r‖s`; `signature.encoding="IEEE-P1363"`, `signature.format="base64url"`. [E Ov §6.4; A-02] | String 86 karakter dari `[A-Za-z0-9_-]`, tanpa `=`; decode menghasilkan 64 byte | Must |
| FR-05.03 | Konsistensi dengan payload | Nilai `documentHash.value`, `timestamp`, `signer.displayName`, `signer.publicKeyFingerprint`, dan konstanta algoritma pada JSON HARUS identik dengan nilai pada payload yang ditandatangani. [T Ov §6.3, §6.6] | Rekonstruksi payload dari JSON sama byte-per-byte dengan payload saat signing | Must |
| FR-05.04 | Format JSON tidak memengaruhi validitas | Tata letak whitespace dan urutan key JSON HARUS tidak memengaruhi hasil verifikasi, karena payload direkonstruksi dari metadata. [E Ov §5.4 langkah 6, §6.6] | JSON dipadatkan, di-indent ulang, dan diurutkan ulang keynya tetap VALID | Must |
| FR-05.05 | Unduhan | Sistem HARUS menyediakan unduhan `<nama-dokumen-tanpa-ekstensi>.sig.json` (`application/json`) melalui `Blob` lokal, dengan nama berkas disanitasi. [E Ov §5.3; A-18] | Berkas terunduh tanpa request jaringan; nama hanya berisi karakter aman | Must |
| FR-05.06 | Dapat dipakai lintas sesi | Detached signature HARUS dapat dipakai untuk verifikasi setelah halaman/browser ditutup dan dibuka kembali. [E Ov §14.5] | Verifikasi di sesi/browser baru dengan berkas yang sama → VALID | Must |
| FR-05.07 | Isi terlarang | JSON HARUS tidak memuat private key, isi dokumen, atau nama berkas dokumen. [T Ov §3.2, §6.6] | Pemindaian JSON tidak menemukan materi tersebut | Must |
| FR-05.08 | Public key tertanam | `signer.publicKeyPem` HARUS berisi PEM public key yang dipakai signing (data publik pembantu verifikasi). [E Ov §6.6] | Fingerprint `publicKeyPem` = `signer.publicKeyFingerprint` | Must |

### FR-06 — Document Verification

| Atribut | Isi |
|---|---|
| Aktor | Penerima/Verifikator (Bob) |
| Input | Dokumen diterima; detached signature JSON; public key (dipilih dari direktori, berkas lokal PEM, atau tertanam pada signature) |
| Perilaku | Validasi → hash ulang → pemeriksaan hash dan fingerprint → rekonstruksi payload → verifikasi ECDSA → penetapan status |
| Output | Status **VALID**, **TIDAK VALID**, atau **FORMAT TIDAK DIDUKUNG**, hasil per-pemeriksaan, dan alasan |

| ID | Nama | Deskripsi | Acceptance Criteria | Prioritas |
|---|---|---|---|---|
| FR-06.01 | Validasi input | Sistem HARUS memvalidasi dokumen dengan aturan FR-04.01 [A-11] dan berkas signature (≤ 65.536 byte, UTF-8). Input wajib yang hilang atau berkas tidak sah HARUS menghasilkan error input tanpa status verifikasi (BR-13). [E Ov §5.4, §9.2] | Tanpa dokumen/signature/kunci → ERR-10; tidak ada status ditampilkan | Must |
| FR-06.02 | Parse dan skema | Sistem HARUS mem-parse JSON, memvalidasi struktur sesuai DR-04 (field wajib, tipe, tidak ada field tak dikenal [A-15]), `formatVersion`, serta allowlist algoritma/kurva/encoding. Pelanggaran → **FORMAT TIDAK DIDUKUNG** (ERR-04). [E Ov §5.4 langkah 1–2; A-05] | Kasus: bukan JSON, array, field hilang, field ekstra, versi "2.0", `curve:"P-384"`, `signatureAlgorithm:"RSA"` → FORMAT TIDAK DIDUKUNG | Must |
| FR-06.03 | Validasi nilai | Sistem HARUS memvalidasi nilai field sesuai DR-05: hash dan fingerprint 64 hex lowercase; timestamp ISO 8601 UTC ketat dengan uji round-trip `new Date(ts).toISOString()===ts`; `displayName`; signature Base64url kanonis yang terdecode tepat 64 byte. Pelanggaran → **TIDAK VALID** (ERR-11 atau ERR-05). [E Ov §9.1 "signature ditolak jika panjang/encoding tidak sesuai"; A-05] | Hash huruf besar, timestamp tanpa milidetik, tanggal `2026-02-30`, signature 63/65 byte, karakter ilegal, atau `=` → TIDAK VALID dengan kode yang sesuai | Must |
| FR-06.04 | Sumber public key | Sistem HARUS menentukan public key verifikasi dengan prioritas: (1) kunci yang dipilih pengguna (berkas lokal atau direktori); (2) bila tidak ada, `signer.publicKeyPem` tertanam. UI HARUS menampilkan sumber kunci ("Direktori", "Berkas lokal", "Tertanam dalam signature"). [E Ov §5.4 input; A-14] | Ketiga sumber menghasilkan alur yang benar; label sumber tampil | Must |
| FR-06.05 | Impor kunci dan fingerprint | Sistem HARUS mengimpor public key sebagai SPKI ECDSA P-256 usage `["verify"]` dan menghitung fingerprint-nya (CR-09). Kunci pilihan pengguna yang tidak sah → ERR-02 (tanpa status); kunci tertanam yang tidak sah → TIDAK VALID (ERR-11). [E Ov §5.4 langkah 5; A-05] | PEM rusak/non-P-256 menghasilkan kode sesuai sumbernya | Must |
| FR-06.06 | Hash ulang dokumen | Sistem HARUS menghitung ulang SHA-256 atas byte dokumen yang diterima. [E Ov §5.4 langkah 3] | Sama dengan `sha256sum` | Must |
| FR-06.07 | Pemeriksaan HASH | Sistem HARUS membandingkan hash hasil hitung ulang dengan `documentHash.value`; hasilnya menjadi pemeriksaan HASH (lulus/gagal). [E Ov §5.4 langkah 4] | Dokumen asli → lulus; dokumen berubah 1 karakter → gagal (ERR-06) | Must |
| FR-06.08 | Pemeriksaan FINGERPRINT | Sistem HARUS membandingkan fingerprint kunci yang dipakai dengan `signer.publicKeyFingerprint`; hasilnya menjadi pemeriksaan FINGERPRINT. [E Ov §5.4 langkah 5] | Kunci pengguna lain → gagal (ERR-13) | Must |
| FR-06.09 | Rekonstruksi payload | Sistem HARUS membangun payload kanonis (CR-11) dengan `documentHash` = hash hasil hitung ulang (FR-06.06) dan `publicKeyFingerprint` = fingerprint hasil hitung (FR-06.05), serta field lain dari metadata yang telah divalidasi. Bila semua pemeriksaan sesuai, hasilnya identik dengan payload yang ditandatangani. [E Ov §5.4 langkah 6; A-04; OI-02] | Skenario 2: karena hash berbeda, payload berbeda sehingga ECDSA gagal (sesuai expected result Ov §11) | Must |
| FR-06.10 | Verifikasi ECDSA | Sistem HARUS memanggil `crypto.subtle.verify({name:"ECDSA",hash:"SHA-256"}, publicKey, signatureBytes64, payloadBytes)`; hasil boolean menjadi pemeriksaan ECDSA. Sistem HARUS tidak memberikan digest dokumen sebagai data `verify()` (CR-10). [E Ov §5.4 langkah 7, §6.2] | Signature asli + payload benar → `true`; signature acak 64 byte → `false` | Must |
| FR-06.11 | Penetapan VALID | Status **VALID** HARUS hanya ditetapkan bila METADATA lulus, HASH lulus, FINGERPRINT lulus, dan ECDSA `true`. Hash cocok saja HARUS tidak cukup. [E Ov §5.4] | JSON dengan hash benar tetapi signature acak → TIDAK VALID | Must |
| FR-06.12 | Penetapan status gagal | Status **TIDAK VALID** atau **FORMAT TIDAK DIDUKUNG** HARUS ditetapkan sesuai BR-11/BR-12, termasuk kegagalan operasi kriptografi tak terduga saat verifikasi (ERR-19 → TIDAK VALID). [E Ov §5.4] | Tabel BR-11/BR-12 terpenuhi untuk setiap baris | Must |
| FR-06.13 | Hasil per-pemeriksaan | UI HARUS menampilkan hasil tiap pemeriksaan (METADATA, HASH, FINGERPRINT, ECDSA: lulus/gagal/tidak dijalankan) beserta kode dan alasan yang dapat dipahami pengguna. [E Ov §5.4 langkah 8] | Skenario 2 menampilkan HASH gagal dan ECDSA gagal; Skenario 1 keempatnya lulus | Must |
| FR-06.14 | Lanjutkan pemeriksaan independen | Setelah satu pemeriksaan gagal, sistem SEBAIKNYA tetap menjalankan pemeriksaan independen lain yang masih dapat dijalankan agar seluruh alasan terlihat. [T Ov §5.5] | Skenario 3 dengan kunci salah menampilkan FINGERPRINT gagal dan ECDSA gagal | Should |
| FR-06.15 | Pernyataan makna VALID | Pada status VALID, UI HARUS menyatakan bahwa artinya: byte dokumen sama dengan saat ditandatangani oleh pemegang private key dengan fingerprint tertera; bukan verifikasi identitas hukum; timestamp adalah klaim penandatangan. [E Ov §1, §7, §13] | Teks tampil bersama status VALID | Must |
| FR-06.16 | Peringatan kunci tertanam | Bila kunci berasal dari signature (sumber 2), UI HARUS menampilkan peringatan bahwa kunci belum dikonfirmasi lewat kanal independen. [E Ov §6.6 catatan, §7; A-14] | Peringatan tampil hanya untuk sumber tertanam | Must |
| FR-06.17 | Tanpa efek samping jaringan | Verifikasi HARUS tidak mengirim dokumen, signature, atau hasil ke jaringan; jaringan hanya boleh dipakai untuk mengambil public key dari direktori. [E Ov §8.4] | Network log verifikasi dengan kunci lokal: nol request | Must |
| FR-06.18 | Pemberitahuan timestamp masa depan | Sistem DAPAT menampilkan pemberitahuan non-blokir bila timestamp lebih dari 5 menit di depan jam verifikator; status tidak berubah. [A-17] | Pemberitahuan muncul; status tetap ditentukan FR-06.11 | Could |
| FR-06.19 | Deterministik | Input identik HARUS menghasilkan status dan hasil per-pemeriksaan identik. [E Ov §9.3] | 100 kali verifikasi input yang sama memberi hasil sama | Must |

### FR-07 — Cryptographic Inspection Panel

| Atribut | Isi |
|---|---|
| Aktor | Alice (setelah signing), Bob (setelah verifikasi) |
| Input | Hasil komputasi aktual dari FR-04 atau FR-06 |
| Perilaku | Menampilkan nilai kriptografi yang benar-benar dihitung |
| Output | Panel inspeksi (read-only) |

| ID | Nama | Deskripsi | Acceptance Criteria | Prioritas |
|---|---|---|---|---|
| FR-07.01 | Nama dan ukuran dokumen | Panel HARUS menampilkan nama dan ukuran (byte dan format ringkas). [E Ov §5.5] | Nilai sama dengan atribut berkas | Must |
| FR-07.02 | SHA-256 | Panel HARUS menampilkan SHA-256 hasil hitung (hex); pada verifikasi, juga nilai yang diharapkan dari JSON dan indikator cocok/tidak. [E Ov §3.1, §5.5] | Skenario 2 menampilkan dua nilai berbeda dengan indikator tidak cocok | Must |
| FR-07.03 | Fingerprint | Panel HARUS menampilkan fingerprint kunci (hasil hitung dan, pada verifikasi, yang diharapkan dari JSON). [E Ov §5.5] | Dua nilai tampil pada verifikasi | Must |
| FR-07.04 | Algoritma | Panel HARUS menampilkan algoritma tanda tangan, hash, dan kurva. [E Ov §5.5] | "ECDSA", "SHA-256", "P-256" | Must |
| FR-07.05 | Timestamp | Panel HARUS menampilkan timestamp payload dengan label "klaim penandatangan". [E Ov §5.5, §6.3] | Label tampil | Must |
| FR-07.06 | Signature Base64url | Panel HARUS menampilkan signature Base64url. [E Ov §5.5] | Sama dengan `signature.value` | Must |
| FR-07.07 | Komponen r dan s | Panel HARUS memisahkan 32 byte pertama sebagai `r` dan 32 byte berikutnya sebagai `s` dari byte signature aktual dan menampilkannya sebagai hex (masing-masing 64 karakter). [E Ov §5.5, §6.4] | Nilai sama dengan decode independen signature | Must |
| FR-07.08 | Payload kanonis | Panel HARUS menampilkan string payload kanonis persis yang ditandatangani (pada signing) atau diverifikasi (pada verifikasi). [E Ov §5.5] | String tampil identik byte-per-byte dengan input `sign()`/`verify()` | Must |
| FR-07.09 | Status dan alasan | Panel HARUS menampilkan status dan alasan (kode ERR terkait). [E Ov §5.5] | Konsisten dengan FR-06.13 | Must |
| FR-07.10 | Nilai aktual | Semua nilai panel HARUS berasal dari komputasi aktual; DILARANG nilai simulasi atau konstanta. [E Ov §5.5] | Mengubah input mengubah nilai; tidak ada konstanta kriptografi tertanam di kode panel | Must |
| FR-07.11 | Tersedia di dua konteks | Panel HARUS tersedia pada hasil signing dan hasil verifikasi. [T Ov §2.5] | Terlihat pada kedua alur | Must |
| FR-07.12 | Tanpa data privat | Panel HARUS tidak menampilkan private key atau turunannya. [T Ov §9.1] | Pemindaian panel tidak menemukan materi private key | Must |
| FR-07.13 | Sorotan perbedaan hash | Panel SEBAIKNYA menyorot karakter hex yang berbeda antara hash diharapkan dan hasil hitung (demonstrasi avalanche). [E Ov §6.1] | Skenario 2 menyorot karakter berbeda | Should |
| FR-07.14 | Salin nilai | Panel DAPAT menyediakan tombol salin untuk hash, fingerprint, signature, dan payload. [T] | Clipboard berisi nilai yang sama | Could |
| FR-07.15 | Digest payload | Panel DAPAT menampilkan SHA-256 atas payload kanonis, diberi label bahwa nilai itu dihitung terpisah untuk inspeksi dan bahwa `sign()`/`verify()` menghitung hash payload secara internal. [T Ov §6.2] | Nilai sama dengan `sha256sum` payload | Could |

### FR-08 — Error Handling dan Validation

| Atribut | Isi |
|---|---|
| Aktor | Semua aktor; Direktori |
| Input | Input pengguna, respons API, eksepsi runtime/Web Crypto |
| Perilaku | Memvalidasi sebelum operasi kriptografi; memetakan kegagalan ke kode ERR; menjaga aplikasi tetap dapat dipakai |
| Output | Pesan error terstruktur; HTTP error JSON pada API |

| ID | Nama | Deskripsi | Acceptance Criteria | Prioritas |
|---|---|---|---|---|
| FR-08.01 | Validasi sebelum operasi | Semua input HARUS divalidasi sebelum operasi kriptografi dijalankan; input tidak sah HARUS mencegah operasi. [E Ov §9.1] | Spy pada `subtle.*` tidak terpanggil pada input tidak sah | Must |
| FR-08.02 | Struktur error | Tiap error klien HARUS menampilkan kode (Bagian 9), pesan bahasa Indonesia, dan petunjuk perbaikan. [T Ov §9.3] | Seluruh ERR di Bagian 9 memenuhi struktur | Must |
| FR-08.03 | Tanpa data sensitif | Pesan error HARUS tidak memuat private key, isi PEM, isi dokumen, atau stack trace. [E Ov §9.1] | Error paksa tidak membocorkan | Must |
| FR-08.04 | Katalog error | Setiap kondisi di Bagian 9 HARUS menghasilkan kode dan respons yang ditetapkan. [E Ov §9.3] | Uji parameterik katalog lulus | Must |
| FR-08.05 | Batas error global | Eksepsi tak tertangani HARUS ditangkap oleh error boundary yang menampilkan pesan generik dan membiarkan aplikasi tetap dapat dipakai. [T Ov §9.3] | Injeksi kegagalan menampilkan pesan generik dan state dapat di-reset | Must |
| FR-08.06 | Pemetaan eksepsi Web Crypto | `DOMException` dari Web Crypto HARUS dipetakan ke kode ERR (mis. ERR-01, ERR-02, ERR-19), bukan ditampilkan mentah. [T Ov §9.3] | `importKey` yang ditolak menghasilkan ERR-01/02 | Must |
| FR-08.07 | Error API | Backend HARUS mengembalikan error sebagai JSON `{"error":{"code","message"}}` dengan status HTTP yang sesuai (400/404/409/413/415/429/500) tanpa stack trace. [E Ov §8.2 "penanganan error API"] | Setiap status teruji | Must |
| FR-08.08 | Hasil kedaluwarsa | Hasil verifikasi/signing HARUS dibersihkan bila input yang menjadi dasarnya berubah, agar status lama tidak tampil untuk input baru. [T Ov §14, aturan 10 tugas] | Mengganti dokumen setelah VALID menghapus status | Must |

---

## 4. Non-Functional Requirements

Target kuantitatif bertanda [A-10] adalah target awal yang perlu divalidasi (OI-06). "Perangkat acuan" = laptop 4 core, RAM 8 GB, Chrome/Edge/Firefox stabil terbaru, tanpa throttling [A-10].

### 4.1 Security

| ID | Deskripsi | Metode/Ambang verifikasi | Prioritas |
|---|---|---|---|
| NFR-SEC-01 | Deployment HARUS memakai HTTPS (TLS ≥ 1.2); request HTTP dialihkan ke HTTPS atau ditolak. [E Ov §4, §9.1] | `curl -I http://…` → 301 ke `https://` atau koneksi ditolak; pemindai TLS tidak melaporkan versi <1.2 | Must |
| NFR-SEC-02 | Saat startup aplikasi HARUS memeriksa `window.isSecureContext` dan keberadaan `crypto.subtle`; bila gagal, seluruh fitur kriptografi dinonaktifkan dengan ERR-18. [E Ov §4, §9.1] | Uji di konteks non-aman memunculkan ERR-18 dan tombol kripto nonaktif | Must |
| NFR-SEC-03 | Kode HARUS tidak memakai `Math.random()` untuk keperluan kriptografi; keacakan hanya dari Web Crypto. [E Ov §9.1] | Aturan lint/grep `Math.random` pada `src/` nol temuan di jalur kriptografi | Must |
| NFR-SEC-04 | Private key dan dokumen HARUS tidak muncul pada request API. [E Ov §9.1, §11] | Network capture lintas semua skenario nol kecocokan | Must |
| NFR-SEC-05 | Log backend HARUS tidak mencatat body request; log frontend HARUS tidak mencatat material kunci. [E Ov §9.1] | Inspeksi log setelah suite uji: nol PEM/body | Must |
| NFR-SEC-06 | CORS HARUS dibatasi ke origin frontend yang dikonfigurasi. [E Ov §9.1] | Request dengan `Origin` lain tidak menerima `Access-Control-Allow-Origin` | Must |
| NFR-SEC-07 | Rate limiting HARUS aktif pada seluruh endpoint direktori; default: 60 request/menit/IP (baca) dan 10 request/menit/IP (tulis), dapat dikonfigurasi [A-08]. [E Ov §9.1] | Request ke-61 (baca) atau ke-11 (tulis) dalam 1 menit → 429 dengan `Retry-After` | Must |
| NFR-SEC-08 | Seluruh query SQL HARUS parameterized; tidak ada konkatenasi input ke SQL. [E Ov §9.1] | Payload `' OR 1=1 --` tidak mengubah hasil; tinjauan kode | Must |
| NFR-SEC-09 | Algoritma, kurva, dan hash HARUS dibatasi pada allowlist (ECDSA, P-256, SHA-256) pada klien dan server. [E Ov §9.1] | Nilai lain ditolak pada semua titik masuk | Must |
| NFR-SEC-10 | Body request API HARUS dibatasi 16.384 byte [A-09]; lebih → 413. | Body 16.385 byte → 413 | Must |
| NFR-SEC-11 | Data tak tepercaya (`displayName` dari signature atau direktori, nama berkas) HARUS dirender sebagai teks, bukan HTML. [T Ov §9.1] | `displayName` `<img src=x onerror=alert(1)>` tampil sebagai teks tanpa eksekusi | Must |
| NFR-SEC-12 | Aplikasi SEBAIKNYA menyajikan header keamanan: `Content-Security-Policy` ketat (tanpa `unsafe-inline`/`unsafe-eval` untuk skrip), `X-Content-Type-Options: nosniff`, `Strict-Transport-Security`. [T] | Pemindai header melaporkan ketiganya | Should |
| NFR-SEC-13 | Aplikasi SEBAIKNYA tidak memuat skrip pihak ketiga saat runtime dan memakai lockfile dependensi. [T] | Network log hanya ke origin aplikasi/API; lockfile ada di repositori | Should |
| NFR-SEC-14 | Aplikasi HARUS tidak mengeksekusi, mem-parse, atau merender isi dokumen (termasuk pratinjau); dokumen hanya diperlakukan sebagai byte. [E Ov §9.1] | Tidak ada elemen `<img>`/`<iframe>`/viewer yang memuat dokumen pengguna | Must |

### 4.2 Performance

| ID | Deskripsi | Ambang | Prioritas |
|---|---|---|---|
| NFR-PER-01 | Waktu generate key pair [A-10] | p95 ≤ 2 detik (30 kali ulang, perangkat acuan) | Must |
| NFR-PER-02 | Waktu baca + SHA-256 + signing, dan baca + SHA-256 + verifikasi untuk dokumen 10 MB [A-10] | p95 ≤ 5 detik | Must |
| NFR-PER-03 | Responsivitas UI selama operasi berkas: tidak ada long task main-thread > 200 ms (Long Tasks API); bila terlampaui, hashing HARUS dipindah ke Web Worker. [E Ov §9.3; A-10] | Pengukuran pada dokumen 10 MB | Must |
| NFR-PER-04 | Latensi API direktori [A-10] | p95 ≤ 300 ms pada 10 request konkuren dengan 10.000 record | Should |

### 4.3 Reliability

| ID | Deskripsi | Ambang | Prioritas |
|---|---|---|---|
| NFR-REL-01 | Verifikasi deterministik untuk input yang sama. [E Ov §9.3] | 100/100 hasil identik (TC-VER-13) | Must |
| NFR-REL-02 | Kegagalan direktori tidak menghalangi signing/verifikasi berbasis berkas lokal (FR-03.13). [T] | TC-DIR-11 lulus | Must |
| NFR-REL-03 | Batas ukuran berkas ditegakkan tepat pada 10.485.760 byte (diterima) dan 10.485.761 byte (ditolak). [E Ov §9.2; A-11] | TC-SIGN-01 | Must |
| NFR-REL-04 | Data direktori HARUS bertahan setelah restart backend; inisialisasi skema idempoten. [T Ov §8.3] | Restart tidak menghilangkan atau menduplikasi record | Must |

### 4.4 Usability

| ID | Deskripsi | Ambang | Prioritas |
|---|---|---|---|
| NFR-USA-01 | UI berbahasa Indonesia [A-21]; label status HARUS persis `VALID`, `TIDAK VALID`, `FORMAT TIDAK DIDUKUNG`. [E Ov §5.4] | Pemindaian teks UI | Must |
| NFR-USA-02 | Status tidak boleh disampaikan hanya lewat warna (wajib teks + ikon); kontras teks ≥ 4,5:1 (WCAG 2.1 AA). [T Ov §4 Tailwind responsif] | Pemindai aksesibilitas otomatis: nol pelanggaran serius/kritis pada halaman utama | Must |
| NFR-USA-03 | Seluruh alur utama (generate, sign, verify) HARUS dapat dioperasikan hanya dengan keyboard. [T] | Uji E2E keyboard-only | Should |
| NFR-USA-04 | Tata letak HARUS berfungsi pada lebar 360–1920 px tanpa scroll horizontal pada konten utama. [E Ov §4] | Uji viewport 360, 768, 1280, 1920 px | Must |
| NFR-USA-05 | Nilai panjang (hex, Base64url, PEM) HARUS ditampilkan monospace dengan pembungkusan baris dan tanpa pemotongan tak terbalik. [T Ov §5.5] | Hash 64 hex terbaca penuh pada 360 px | Must |
| NFR-USA-06 | Pengguna baru SEBAIKNYA menyelesaikan Skenario 1 tanpa bantuan dalam ≤ 5 menit (pilot ≥ 3 orang). [T] | Hasil pilot dicatat | Should |

### 4.5 Compatibility

| ID | Deskripsi | Ambang | Prioritas |
|---|---|---|---|
| NFR-COM-01 | Aplikasi HARUS berfungsi pada Chrome, Edge, dan Firefox versi stabil terbaru saat pengujian. [E Ov §9.3; A-19] | Tiga skenario wajib lulus di ketiganya | Must |
| NFR-COM-02 | Hasil verifikasi HARUS sama lintas browser untuk input yang sama, termasuk signature yang dibuat di browser A dan diverifikasi di browser B. [E Ov §9.3] | Matriks 3×3 seluruhnya VALID untuk dokumen asli | Must |
| NFR-COM-03 | Bila browser tidak mendukung ECDSA P-256/`SubtleCrypto`, aplikasi HARUS menampilkan ERR-18 sebelum operasi. [T Ov §4] | Probe kemampuan gagal → pesan | Must |
| NFR-COM-04 | Signature dan kunci buatan aplikasi SEBAIKNYA dapat diverifikasi implementasi independen (OpenSSL/Node `crypto` dengan `dsaEncoding:"ieee-p1363"`) atas payload kanonis. [T Ov §6.4–6.5] | Verifikasi independen → true | Should |
| NFR-COM-05 | Private key PKCS#8 P-256 buatan OpenSSL SEBAIKNYA dapat diimpor. [T Ov §6.5] | `openssl genpkey -algorithm EC -pkeyopt ec_paramgen_curve:P-256` berhasil diimpor dan dipakai | Should |

### 4.6 Maintainability

| ID | Deskripsi | Ambang | Prioritas |
|---|---|---|---|
| NFR-MNT-01 | Frontend dan backend HARUS memakai TypeScript mode `strict`. [E Ov §4] | `tsc --noEmit` nol error | Must |
| NFR-MNT-02 | Logika kriptografi HARUS terisolasi pada modul tersendiri tanpa dependensi UI, berupa fungsi yang dapat diuji tanpa React. [T Ov §4 alasan pemilihan] | Unit test modul berjalan tanpa render komponen | Must |
| NFR-MNT-03 | Cakupan uji unit modul kriptografi ≥ 90% baris dan cabang; setiap requirement Must memiliki ≥ 1 test otomatis kecuali yang bertanda review kode/manual [A-22]. | Laporan cakupan | Should |
| NFR-MNT-04 | Repositori HARUS memuat `README.md` berisi persyaratan, instalasi, variabel lingkungan, cara menjalankan, menguji, dan deploy. [E Ov §12, §14.8] | Pengulas mengikuti README pada lingkungan bersih dan aplikasi berjalan | Must |
| NFR-MNT-05 | Linter HARUS lulus tanpa error. [T] | Hasil lint | Should |
| NFR-MNT-06 | Tipe/skema detached signature dan kontrak API HARUS didefinisikan di satu tempat per sisi dan memuat `formatVersion`. [E Ov §6.6 "skema diberi versi"] | Tinjauan kode | Must |
| NFR-MNT-07 | Repositori HARUS memuat berkas contoh demo: dokumen asli, dokumen termodifikasi, pasangan kunci uji (berlabel "HANYA UNTUK UJI"), dan detached signature. [E Ov §12.5] | Berkas ada dan Skenario 1–3 dapat diulang dengannya | Must |
| NFR-MNT-08 | Konfigurasi (port, origin CORS, batas rate limit, path DB) HARUS melalui variabel lingkungan. [T Ov §8, §9.1] | Mengubah env mengubah perilaku tanpa mengubah kode | Must |

### 4.7 Privacy

| ID | Deskripsi | Ambang | Prioritas |
|---|---|---|---|
| NFR-PRV-01 | Dokumen diproses lokal dan tidak diunggah atau disimpan oleh aplikasi. [E Ov §9.4] | Network log signing/verifikasi nol request berisi byte dokumen | Must |
| NFR-PRV-02 | Database HARUS hanya memuat kolom DR-02; tidak ada dokumen atau private key. [E Ov §7, §8.3] | Inspeksi DB setelah seluruh suite uji | Must |
| NFR-PRV-03 | Aplikasi HARUS menjelaskan data apa yang dikirim ke direktori dan bahwa nama + public key bersifat publik (FR-03.01). [E Ov §9.4] | TC-DIR-01 | Must |
| NFR-PRV-04 | Aplikasi SEBAIKNYA tidak memakai analitik/pelacak dan tidak menyetel cookie pada baseline. [T] | Network log dan inspeksi cookie | Should |

### 4.8 Data Integrity

| ID | Deskripsi | Ambang | Prioritas |
|---|---|---|---|
| NFR-INT-01 | Byte dokumen HARUS diproses tanpa perubahan (tanpa konversi newline/encoding). [E Ov §5.3, §6.1] | Known-answer SHA-256 CRLF vs LF | Must |
| NFR-INT-02 | Serialisasi payload kanonis HARUS deterministik byte-per-byte [A-01]. | Vektor uji tetap | Must |
| NFR-INT-03 | Integritas DB: `UNIQUE(fingerprint)`, `CHECK` pada algoritma/kurva/status, fingerprint konsisten dengan PEM (FR-03.04), penyisipan atomik. [E Ov §8.3] | Uji pelanggaran constraint | Must |
| NFR-INT-04 | Round-trip signing → serialisasi JSON → parse → verifikasi HARUS menghasilkan VALID. [E Ov §14.5] | TC-SIG-04, TC-SIG-05 | Must |
| NFR-INT-05 | Parsing HARUS ketat: input tidak sah ditolak, bukan dikoreksi diam-diam (mis. hex huruf besar tidak dinormalkan). [T Ov §6.3 "tidak ada field diam-diam"; A-03] | TC-VER-04 | Must |
| NFR-INT-06 | Status UI HARUS diturunkan semata dari hasil pemeriksaan; tidak boleh ada keadaan VALID dengan pemeriksaan yang gagal. [E Ov §5.4] | Uji properti atas kombinasi hasil pemeriksaan | Must |

---

## 5. Cryptographic Requirements

| ID | Persyaratan | Acceptance Criteria | Prioritas |
|---|---|---|---|
| CR-01 | **SHA-256.** Satu-satunya fungsi hash dokumen dan fingerprint adalah SHA-256 via `crypto.subtle.digest("SHA-256", bytes)`. Digest 32 byte (256 bit), ditampilkan hex lowercase 64 karakter. [E Ov §6.1] | Known-answer: `""` → `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855`; `"abc"` → `ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad`; 1.000.000 × `"a"` → `cdc76e5c9914fb9281a1c7e284d73e67f1809a48a497200e046d39ccc7112cd0` | Must |
| CR-02 | **Input hash dokumen** adalah byte asli berkas, tanpa dekode/normalisasi. [E Ov §6.1] | TC-SIGN-02 | Must |
| CR-03 | **Efek avalanche.** Perubahan 1 karakter/byte pada dokumen HARUS menghasilkan digest berbeda; aplikasi HARUS mendemonstrasikannya pada Skenario 2. [E Ov §6.1] | Hash `original` ≠ hash `tampered`; sorotan perbedaan tampil | Must |
| CR-04 | **ECDSA P-256 saja.** Algoritma `ECDSA`, kurva NIST P-256 (`secp256r1`), hash SHA-256. Kurva/algoritma lain (P-384, P-521, Ed25519, RSA) HARUS ditolak. [E Ov §4, §6.2] | TC-CRY-02 | Must |
| CR-05 | **Key generation:** `generateKey({name:"ECDSA",namedCurve:"P-256"}, true, ["sign","verify"])` (extractable sementara untuk ekspor; lihat FR-02.03). [E Ov §5.2] | TC-KEY-01 | Must |
| CR-06 | **Format private key:** PEM berlabel `PRIVATE KEY`, struktur PKCS#8, algoritma EC, kurva P-256; format lain ditolak. [E Ov §6.5] | TC-KEY-01, TC-PK-04 | Must |
| CR-07 | **Format public key:** PEM berlabel `PUBLIC KEY`, struktur SPKI, EC P-256; format lain (`EC PUBLIC KEY`, `CERTIFICATE`) ditolak. [E Ov §6.5] | TC-KEY-01, TC-DIR-03 | Must |
| CR-08 | **Encoding PEM.** Keluaran: base64 standar berpadding atas DER, 64 karakter per baris, akhir baris LF, header/footer sesuai RFC 7468, diakhiri newline. Parser menoleransi CRLF/spasi di tepi dan HARUS menolak berkas tanpa tepat satu blok PEM. [T Ov §6.5; RFC 7468] | TC-KEY-01, TC-PK-05 | Must |
| CR-09 | **Fingerprint** = SHA-256 atas byte DER SPKI, hex lowercase 64 karakter tanpa pemisah (tampilan boleh dikelompokkan secara visual) [A-03]. Byte DER diambil dari `exportKey("spki")` atas `CryptoKey` hasil impor (public key diimpor `extractable=true` karena data publik) agar kanonis. [E Ov §6.5] | TC-KEY-02 | Must |
| CR-10 | **Tidak ada hashing ganda tak disengaja.** `sign()`/`verify()` HARUS menerima byte UTF-8 payload kanonis sebagai data dengan parameter `hash:"SHA-256"`; Web Crypto menghitung SHA-256 payload secara internal. Digest dokumen HARUS **tidak** diberikan sebagai data `sign()`/`verify()`. Dua lapis hash (hash dokumen di dalam payload; hash payload di dalam ECDSA) adalah desain yang disengaja. [E Ov §6.2, §6.3] | TC-SIGN-06 (spy pada `subtle.sign`/`verify`), TC-CRY-05 (analisis statis) | Must |
| CR-11 | **Payload kanonis:** objek 8 field dengan urutan tetap: `formatVersion`, `documentHash`, `hashAlgorithm`, `signatureAlgorithm`, `curve`, `timestamp`, `signerDisplayName`, `publicKeyFingerprint`. Serialisasi: JSON ringkas tanpa whitespace, key berurutan seperti di atas, string di-escape standar JSON (setara `JSON.stringify`), UTF-8 tanpa BOM [A-01; OI-01]. Pada payload `documentHash` adalah string hex (bukan objek). Vektor uji (nilai ilustratif; fingerprint dummy): `{"formatVersion":"1.0","documentHash":"ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad","hashAlgorithm":"SHA-256","signatureAlgorithm":"ECDSA","curve":"P-256","timestamp":"2026-12-10T14:30:00.000Z","signerDisplayName":"Alice","publicKeyFingerprint":"0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef"}` | TC-SIGN-05 | Must |
| CR-12 | **Nilai field payload:** `formatVersion="1.0"`; `documentHash` 64 hex lowercase; `hashAlgorithm="SHA-256"`; `signatureAlgorithm="ECDSA"`; `curve="P-256"`; `timestamp` ISO 8601 UTC `YYYY-MM-DDTHH:mm:ss.sssZ`; `signerDisplayName` sesuai DR-05; `publicKeyFingerprint` 64 hex lowercase. [E Ov §6.3] | TC-SIGN-05, TC-VER-04 | Must |
| CR-13 | **Tanpa field tambahan** pada payload; `publicKeyPem` dan nama berkas HARUS tidak masuk payload. [E Ov §6.3, §6.6] | TC-SIGN-05 | Must |
| CR-14 | **Representasi signature.** Keluaran `sign()` = 64 byte IEEE P1363 (`r‖s`, masing-masing 32 byte); disimpan sebagai Base64url tanpa padding [A-02]. Tidak ada konversi DER. `r` dan `s` dipisah dari byte tersebut untuk inspeksi. Signature yang panjangnya ≠ 64 byte HARUS ditolak. Tidak ada normalisasi nilai `s` (low-S). [E Ov §6.4] | TC-SIG-02, TC-INS-02, TC-VER-05 | Must |
| CR-15 | **Verifikasi.** Payload diverifikasi sesuai FR-06.09 (hash dan fingerprint hasil hitung verifikator); `verify()` dipanggil dengan kunci publik, signature 64 byte, dan payload; hasil `true` adalah syarat VALID. Eksepsi dari `verify()` → ERR-19 (TIDAK VALID). [E Ov §5.4; A-04] | TC-VER-06, TC-SC-02 | Must |
| CR-16 | **Nonce.** Nonce ECDSA ditangani sepenuhnya oleh Web Crypto; aplikasi tidak membuat nonce dan tidak memakai `Math.random()`. Akibatnya signature tidak deterministik: pengujian HARUS tidak membandingkan byte signature antar-eksekusi, melainkan memverifikasinya. [E Ov §6.2] | TC-CRY-07 | Must |
| CR-17 | **Timestamp.** Berasal dari jam browser, ikut ditandatangani sebagai klaim; UI/dokumentasi HARUS menyatakan bukan bukti waktu tepercaya; timestamp tidak dipakai untuk keputusan kedaluwarsa/validitas. [E Ov §4, §6.3, §13] | TC-SIGN-04, TC-VER-11, TC-VER-16 | Must |
| CR-18 | **Signature tidak valid dan key mismatch.** `verify()` = `false` → TIDAK VALID (ERR-14). Fingerprint kunci ≠ fingerprint metadata → TIDAK VALID (ERR-13), bahkan bila alasan lain tidak ada. Kegagalan satu pemeriksaan HARUS tidak pernah dikembalikan sebagai VALID. [E Ov §5.4, §11 Skenario 3] | TC-SC-03, TC-VER-07, TC-VER-08 | Must |
| CR-19 | **Pasangan kunci tidak cocok saat signing** HARUS terdeteksi melalui verifikasi mandiri (FR-04.09) sebelum signature diserahkan. [A-16] | TC-SIGN-07 | Must |
| CR-20 | **Kunci signing non-extractable** (FR-02.03). [E Ov §5.2] | TC-PK-03 | Must |
| CR-21 | **Tanpa algoritma dinamis.** Algoritma/kurva/hash adalah konstanta di kode; field JSON hanya dibandingkan terhadap allowlist dan tidak pernah dipakai memilih algoritma (mencegah downgrade). [T Ov §9.1] | TC-CRY-02 | Must |
| CR-22 | **Hanya Web Crypto untuk SHA-256/ECDSA.** Tidak ada implementasi kriptografi kustom maupun pustaka pihak ketiga untuk hash/sign/verify; semua dalam secure context. [E Ov §9.1] | TC-CRY-05, TC-CRY-06 | Must |
| CR-23 | **Decoding ketat.** Base64url: hanya alfabet `[A-Za-z0-9_-]`, tanpa `=`, panjang 86 karakter, bit sisa nol (kanonis). Hex: hanya `[0-9a-f]`. PEM: lihat CR-08. [T Ov §9.1; A-02, A-03] | TC-VER-04, TC-VER-05 | Must |
| CR-24 | **Interoperabilitas.** Signature atas payload kanonis SEBAIKNYA terverifikasi oleh implementasi independen memakai SPKI dan encoding P1363. [T Ov §6.4] | TC-CRY-03 | Should |

---

## 6. Data Requirements

### 6.1 DR-01 — Inventaris data dan penyimpanan

| Data | Diproses di | Disimpan di server | Disimpan persisten di klien | Catatan |
|---|---|---|---|---|
| Byte dokumen | Frontend (memori) | Tidak | Tidak | Hanya selama operasi |
| Private key (PEM/`CryptoKey`) | Frontend (memori) | **Dilarang** | **Dilarang** | Hanya unduhan lokal oleh pengguna |
| Public key PEM, fingerprint | Frontend; Backend (direktori) | Ya, bila dipublikasikan | Tidak | Data publik |
| Nama tampilan | Frontend; Backend | Ya, bila dipublikasikan | Tidak | Self-asserted, publik |
| Detached signature JSON | Frontend | Tidak | Hanya unduhan lokal | |
| Hasil verifikasi/inspeksi | Frontend (memori) | Tidak | Tidak | |

### 6.2 DR-02 — Skema database `public_keys` (SQLite)

| Kolom | Tipe | Constraint |
|---|---|---|
| `id` | TEXT | PRIMARY KEY; UUID v4 [A-13] |
| `display_name` | TEXT | NOT NULL; 1–64 code point |
| `public_key_pem` | TEXT | NOT NULL; PEM SPKI P-256 |
| `fingerprint` | TEXT | NOT NULL, **UNIQUE**; `^[0-9a-f]{64}$` |
| `algorithm` | TEXT | NOT NULL; `CHECK(algorithm='ECDSA')` |
| `curve` | TEXT | NOT NULL; `CHECK(curve='P-256')` |
| `created_at` | TEXT | NOT NULL; ISO 8601 UTC dari jam server |
| `status` | TEXT | NOT NULL DEFAULT `'active'`; `CHECK(status IN ('active','inactive'))` |

Indeks disarankan: `fingerprint` (implisit dari UNIQUE) dan `display_name` (NOCASE). Tidak ada tabel atau kolom lain yang menyimpan dokumen atau private key.

### 6.3 DR-03 — Objek record public key (API)

```json
{
  "id": "uuid-v4",
  "displayName": "Alice",
  "publicKeyPem": "-----BEGIN PUBLIC KEY-----\n...\n-----END PUBLIC KEY-----\n",
  "fingerprint": "<64-hex-lowercase>",
  "algorithm": "ECDSA",
  "curve": "P-256",
  "createdAt": "2026-12-10T14:30:00.000Z",
  "status": "active"
}
```

Body publikasi (`POST`) hanya memuat `displayName`, `publicKeyPem`, `fingerprint`, `algorithm`, `curve` (FR-03.02).

### 6.4 DR-04 — Skema detached signature (`formatVersion` "1.0")

| Path | Tipe | Nilai/Constraint | Masuk payload? |
|---|---|---|---|
| `formatVersion` | string | tepat `"1.0"` | Ya |
| `documentHash.algorithm` | string | tepat `"SHA-256"` | — (harus sama dengan `hashAlgorithm`) |
| `documentHash.encoding` | string | tepat `"hex"` | — |
| `documentHash.value` | string | `^[0-9a-f]{64}$` | Ya (`documentHash`) |
| `signatureAlgorithm` | string | tepat `"ECDSA"` | Ya |
| `hashAlgorithm` | string | tepat `"SHA-256"` | Ya |
| `curve` | string | tepat `"P-256"` | Ya |
| `timestamp` | string | ISO 8601 UTC ketat (DR-05) | Ya |
| `signer.displayName` | string | aturan DR-05 | Ya (`signerDisplayName`) |
| `signer.publicKeyFingerprint` | string | `^[0-9a-f]{64}$` | Ya |
| `signer.publicKeyPem` | string | PEM SPKI P-256 | **Tidak** |
| `signature.encoding` | string | tepat `"IEEE-P1363"` | — |
| `signature.format` | string | tepat `"base64url"` | — |
| `signature.value` | string | Base64url tanpa padding, 86 karakter, terdecode 64 byte | — (bukan bagian payload) |

Field di luar tabel ditolak pada versi 1.0 [A-15]. Field di luar payload tidak dilindungi signature (Ov §10).

### 6.5 DR-05 — Validasi dan batasan data

| Data | Aturan |
|---|---|
| Dokumen | Ekstensi `.pdf .docx .png .jpg .jpeg .txt`; 1 ≤ ukuran ≤ 10.485.760 byte [A-11] |
| Berkas signature | UTF-8; ≤ 65.536 byte [A-09] |
| Berkas PEM kunci | ≤ 4.096 byte; tepat satu blok PEM [A-09] |
| `displayName` | Trim; NFC saat signing/publikasi; 1–64 code point; tanpa karakter kontrol (Unicode Cc) dan pemisah baris/paragraf (Zl, Zp). Verifikator memvalidasi batas ini tetapi tidak menormalkan [A-06] |
| Hash, fingerprint | `^[0-9a-f]{64}$` |
| Timestamp | `^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$` **dan** `new Date(ts).toISOString() === ts` |
| Signature | `^[A-Za-z0-9_-]{86}$`, bit sisa nol, terdecode 64 byte |
| Query pencarian `q` | ≤ 64 karakter; `pageSize` 1–100 (default 20); `page` ≥ 1 |
| Body API | ≤ 16.384 byte; `Content-Type: application/json` (selain itu 415) |

### 6.6 DR-06 — Data yang dilarang

**Dilarang disimpan atau dikirim ke server:** private key (PEM, DER, JWK, atau bentuk lain); isi atau byte dokumen; detached signature JSON; nama berkas dokumen; hasil verifikasi. Backend HARUS menolak body yang memuat teks `PRIVATE KEY` (FR-03.03) dan tidak menyediakan endpoint unggah berkas (`multipart`).

**Dilarang disimpan persisten di klien:** private key (FR-02.02). Dokumen tidak disimpan oleh aplikasi.

### 6.7 DR-07 — Kontrak API direktori [A-07]

| Metode dan path | Fungsi | Respons sukses | Error |
|---|---|---|---|
| `POST /api/v1/public-keys` | Publikasi | 201 `{data: record}` | 400, 409, 413, 415, 429 |
| `GET /api/v1/public-keys?q=&page=&pageSize=` | Cari berdasarkan nama (terbaru dulu) | 200 `{data:[record], page, pageSize, total}` | 400, 429 |
| `GET /api/v1/public-keys/by-fingerprint/{fp}` | Ambil per fingerprint | 200 `{data: record}` | 400, 404, 429 |
| `GET /api/v1/public-keys/{id}` | Ambil per ID (Should) | 200 `{data: record}` | 400, 404, 429 |
| `GET /api/v1/health` | Pemeriksaan layanan (Should) | 200 `{status:"ok"}` | — |

Format error: `{"error":{"code":"<KODE>","message":"<pesan>"}}`.

### 6.8 DR-08 — Retensi

Record direktori bersifat persisten dan tidak dapat dihapus/dinonaktifkan melalui aplikasi pada baseline (tidak ada autentikasi) [A-12; OI-04]. Data dokumen dan private key tidak memiliki retensi karena tidak pernah disimpan.

---

## 7. Business Rules

| ID | Aturan | Sumber |
|---|---|---|
| BR-01 | Pengguna dapat membuat pasangan kunci tanpa batas jumlah; satu pasangan kunci dapat dipakai menandatangani banyak dokumen. | [T] |
| BR-02 | Private key hanya dipakai lokal di browser untuk signing. Kehilangan private key tidak dapat dipulihkan oleh aplikasi dan membuat pemilik tidak dapat membuat signature baru dengan identitas kunci itu. | [E Ov §5.2, §13] |
| BR-03 | Hanya ECDSA P-256 (PKCS#8/SPKI) yang diterima untuk pembuatan, impor, publikasi, dan verifikasi. | [E Ov §4, §6.5] |
| BR-04 | Publikasi public key bersifat opsional dan eksplisit. Satu fingerprint hanya boleh memiliki satu record. Publikasi bersifat publik dan pada baseline tidak dapat ditarik [A-12]. | [E Ov §7; A-12] |
| BR-05 | Nama pemilik pada direktori adalah klaim sendiri; fingerprint adalah identitas teknis kunci. Kunci dari direktori tidak otomatis dipercaya; pengguna disarankan mencocokkan fingerprint lewat kanal lain. | [E Ov §7] |
| BR-06 | Nama tampilan tidak harus unik; beberapa record dengan nama sama diizinkan dan dibedakan oleh fingerprint. | [T Ov §7] |
| BR-07 | Signing mensyaratkan: dokumen sah, private key sah, public key sah yang cocok dengan private key (terdeteksi FR-04.09), dan nama tampilan sah. Yang ditandatangani adalah payload kanonis, bukan berkas JSON signature. | [E Ov §5.3, §6.3] |
| BR-08 | Setiap aksi signing menghasilkan timestamp baru dan satu detached signature terikat pada tepat satu hash dokumen. | [T] |
| BR-09 | Verifikasi mensyaratkan dokumen, detached signature, dan satu public key (FR-06.04). | [E Ov §5.4] |
| BR-10 | **VALID** jika dan hanya jika: skema/metadata lulus, HASH cocok, FINGERPRINT cocok, dan ECDSA `true`. | [E Ov §5.4] |
| BR-11 | **TIDAK VALID** jika skema berbentuk benar tetapi salah satu terpenuhi: nilai field tidak sah (ERR-11); signature rusak atau panjang ≠ 64 byte (ERR-05); kunci tertanam tidak sah (ERR-11); HASH tidak cocok (ERR-06); FINGERPRINT tidak cocok (ERR-13); ECDSA `false` (ERR-14); eksepsi kripto saat verifikasi (ERR-19). [A-05] | [E Ov §5.4; A-05] |
| BR-12 | **FORMAT TIDAK DIDUKUNG** jika: berkas bukan JSON/objek; field wajib hilang, bertipe salah, atau field tidak dikenal ada; `formatVersion` ≠ "1.0"; algoritma, kurva, hash, atau encoding di luar allowlist (ERR-04). [A-05, A-15] | [E Ov §5.4; A-05] |
| BR-13 | **Tanpa status** (error input; verifikasi tidak dijalankan atau dihentikan): dokumen/signature/kunci hilang; tipe/ukuran/kosong tidak sah; kunci pilihan pengguna tidak sah (ERR-02); kunci tidak ditemukan di direktori (ERR-12); direktori tidak tersedia (ERR-16); kripto tidak didukung (ERR-18); berkas tidak terbaca (ERR-22). | [T Ov §9.3] |
| BR-14 | Pengguna tidak dapat memaksa VALID; hash cocok saja tidak cukup; aplikasi tidak pernah "memperbaiki" input yang tidak sah. | [E Ov §5.4] |
| BR-15 | Dokumen atau signature tidak valid ditampilkan dengan alasan; tidak ada yang disimpan atau dikirim; pengguna dapat mengulang dengan input lain. | [T] |
| BR-16 | VALID berarti konsistensi kriptografis, bukan verifikasi identitas hukum, bukan bukti waktu, dan bukan jaminan hukum non-repudiation; UI/dokumentasi HARUS tidak mengklaim sebaliknya. | [E Ov §1, §13] |
| BR-17 | Nama berkas dokumen tidak memengaruhi validitas; byte identik dengan nama berbeda menghasilkan hasil sama. | [E Ov §11 uji tambahan] |
| BR-18 | Kunci tertanam pada signature boleh dipakai bila pengguna tidak memilih kunci lain, dengan peringatan FR-06.16. | [E Ov §5.4; A-14] |
| BR-19 | Timestamp hanya informasional; tidak ada kedaluwarsa atau penolakan berdasarkan umur timestamp. | [E Ov §6.3; A-17] |

Urutan prioritas alasan utama saat beberapa pemeriksaan gagal: FORMAT/METADATA → HASH → FINGERPRINT → ECDSA; seluruh alasan tetap ditampilkan (FR-06.14).

---

## 8. Use Case Requirements

### UC-01 — Generate Key Pair
| Elemen | Isi |
|---|---|
| Aktor | Alice |
| Precondition | Browser mendukung Web Crypto dalam secure context (NFR-SEC-02) |
| Main flow | 1. Alice memilih "Generate key pair". 2. Sistem membuat kunci (FR-01.01). 3. Sistem mengekspor PEM (FR-01.02/03), menghitung fingerprint (FR-01.04). 4. Sistem mengimpor ulang private key non-extractable (FR-02.03). 5. Sistem menampilkan public key, fingerprint, dan peringatan (FR-01.07). 6. Alice mengunduh private key dan public key (FR-01.05/06) |
| Alternative flow | A1. Alice membuat pasangan baru; kunci sesi sebelumnya diganti. A2. Alice mengimpor private key yang sudah ada (FR-02.04) alih-alih generate |
| Exception flow | E1. Kripto tidak didukung → ERR-18. E2. Generate gagal → ERR-19. E3. Alice menutup halaman sebelum unduhan → konfirmasi (FR-01.08) |
| Postcondition | Pasangan kunci tersedia; private key hanya di memori sesi dan berkas unduhan; tidak ada data terkirim ke server |

### UC-02 — Publish Public Key
| Elemen | Isi |
|---|---|
| Aktor | Alice; Direktori |
| Precondition | Public key tersedia; nama tampilan terisi sah |
| Main flow | 1. Alice memilih "Publikasikan". 2. UI menampilkan data yang akan dikirim dan peringatan publik (FR-03.01). 3. Alice mengonfirmasi. 4. Klien mengirim body 5 field (FR-03.02). 5. Backend memvalidasi, menghitung ulang fingerprint, memeriksa duplikasi, menyimpan (FR-03.03–03.06). 6. UI menampilkan record dan ID |
| Alternative flow | A1. Alice membatalkan di langkah 3; tidak ada request. A2. Fingerprint sudah ada → ERR-15, UI menampilkan record yang ada |
| Exception flow | E1. Validasi gagal → ERR-20. E2. Direktori tidak tersedia → ERR-16. E3. Rate limit → ERR-17. E4. Body terlalu besar → ERR-21 |
| Postcondition | Satu record `active` ada (atau tidak berubah); tidak ada private key atau dokumen di server |

### UC-03 — Sign Document
| Elemen | Isi |
|---|---|
| Aktor | Alice |
| Precondition | Private key dan public key tersedia (sesi atau berkas) |
| Main flow | 1. Alice memilih dokumen, memasukkan nama tampilan, serta memilih/menggunakan kunci. 2. Sistem memvalidasi berkas dan input (FR-04.01, 04.04, 04.05). 3. Sistem membaca byte, menghitung SHA-256 dan fingerprint. 4. Sistem membuat timestamp dan payload kanonis. 5. Sistem menandatangani (FR-04.08). 6. Sistem memverifikasi mandiri (FR-04.09). 7. Sistem menampilkan hasil pada panel (FR-07) dan menyediakan UC-04 |
| Alternative flow | A1. Alice memakai kunci sesi dari UC-01 (FR-04.12) |
| Exception flow | E1. Berkas tidak didukung/terlalu besar/kosong → ERR-07/08/09. E2. Kunci tidak sah → ERR-01/02. E3. Pasangan tidak cocok → ERR-03. E4. Nama tidak sah → ERR-23. E5. Input hilang → ERR-10. E6. Gagal baca berkas → ERR-22. E7. Kegagalan kripto → ERR-19 |
| Postcondition | Dokumen tidak berubah; tidak ada data terkirim; signature siap diunduh bila sukses |

### UC-04 — Download Detached Signature
| Elemen | Isi |
|---|---|
| Aktor | Alice |
| Precondition | UC-03 sukses dan lulus verifikasi mandiri |
| Main flow | 1. Sistem menyusun JSON sesuai DR-04 (FR-05.01–05.03, 05.07–05.08). 2. Alice memilih unduh. 3. Sistem menyediakan `<nama>.sig.json` via Blob lokal (FR-05.05) |
| Alternative flow | A1. Alice mengunduh ulang selama hasil belum kedaluwarsa (FR-08.08) |
| Exception flow | E1. Verifikasi mandiri gagal (UC-03 E3) → tidak ada unduhan |
| Postcondition | Berkas signature berada di perangkat Alice dan dapat dipakai lintas sesi (FR-05.06) |

### UC-05 — Verify Document
| Elemen | Isi |
|---|---|
| Aktor | Bob; Direktori (opsional) |
| Precondition | Bob memiliki dokumen dan detached signature; Bob memiliki atau dapat memilih public key |
| Main flow | 1. Bob memilih dokumen dan signature JSON. 2. Bob memilih kunci: berkas lokal, hasil pencarian direktori, atau membiarkan kunci tertanam (FR-06.04). 3. Sistem memvalidasi input, parse, dan skema (FR-06.01–06.03). 4. Sistem mengimpor kunci, menghitung fingerprint (FR-06.05), meng-hash ulang dokumen (FR-06.06). 5. Sistem menjalankan pemeriksaan HASH dan FINGERPRINT (FR-06.07/08). 6. Sistem merekonstruksi payload (FR-06.09) dan menjalankan ECDSA (FR-06.10). 7. Sistem menetapkan status (FR-06.11/12), menampilkan hasil per-pemeriksaan dan pernyataan makna (FR-06.13, 06.15) |
| Alternative flow | A1. Kunci dari direktori: klien menghitung ulang fingerprint (FR-03.11) dan menampilkan peringatan self-asserted (FR-03.12). A2. Kunci tertanam: tampilkan FR-06.16 |
| Exception flow | E1. Input hilang/berkas tidak sah → error tanpa status (BR-13). E2. Skema/versi/algoritma tidak didukung → FORMAT TIDAK DIDUKUNG. E3. HASH/FINGERPRINT/ECDSA gagal atau nilai tidak sah → TIDAK VALID. E4. Kunci tidak ditemukan → ERR-12. E5. Direktori tidak tersedia → ERR-16 |
| Postcondition | Status ditampilkan; tidak ada dokumen/signature terkirim ke server |

### UC-06 — Inspect Cryptographic Results
| Elemen | Isi |
|---|---|
| Aktor | Alice atau Bob |
| Precondition | UC-03 atau UC-05 telah menghasilkan komputasi |
| Main flow | 1. Pengguna membuka panel inspeksi. 2. Sistem menampilkan nama/ukuran, SHA-256, fingerprint, algoritma/kurva, timestamp berlabel, signature Base64url, `r` dan `s`, payload kanonis, status dan alasan (FR-07.01–07.09). 3. Pada hash berbeda, sistem menyorot perbedaan (FR-07.13) |
| Alternative flow | A1. Pengguna menyalin nilai (FR-07.14). A2. Pengguna melihat digest payload (FR-07.15) |
| Exception flow | E1. Belum ada hasil → panel kosong dengan petunjuk. E2. Input berubah → hasil dibersihkan (FR-08.08) |
| Postcondition | Tidak ada perubahan state kriptografis; tidak ada data privat tampil (FR-07.12) |

---

## 9. Error Handling Requirements

Pesan bahasa Indonesia, memuat kode, penyebab, dan langkah perbaikan; tidak memuat data sensitif (FR-08.03). "Status" = efek pada hasil verifikasi.

| ID | Kode | Kondisi | Respons sistem | Status/efek | Req | Test |
|---|---|---|---|---|---|---|
| ERR-01 | `PRIVATE_KEY_INVALID` | Private key rusak, bukan PKCS#8, terenkripsi, SEC1, bukan EC P-256 | Tolak impor; jelaskan format yang diterima (PKCS#8 PEM `PRIVATE KEY`, P-256) | Signing tidak dapat dilanjutkan | FR-02.04 | TC-PK-04 |
| ERR-02 | `PUBLIC_KEY_INVALID` | Public key pilihan pengguna rusak, bukan SPKI, bukan P-256 | Tolak; jelaskan format | Tanpa status (verifikasi dihentikan) | FR-04.05, FR-06.05 | TC-SIGN-08, TC-VER-09 |
| ERR-03 | `KEY_PAIR_MISMATCH` | Verifikasi mandiri signing gagal | Tolak signing; sarankan memeriksa pasangan kunci | Tanpa unduhan | FR-04.09 | TC-SIGN-07 |
| ERR-04 | `SIGNATURE_FORMAT_UNSUPPORTED` | JSON tidak valid, skema/versi/algoritma/encoding di luar allowlist, field tak dikenal | Tampilkan status FORMAT TIDAK DIDUKUNG dan bagian yang melanggar | **FORMAT TIDAK DIDUKUNG** | FR-06.02 | TC-VER-03 |
| ERR-05 | `SIGNATURE_MALFORMED` | Base64url rusak, ada padding/karakter ilegal, panjang ≠ 64 byte | Tampilkan alasan spesifik | **TIDAK VALID** | FR-06.03 | TC-VER-05 |
| ERR-06 | `DOCUMENT_HASH_MISMATCH` | Hash hitung ulang ≠ `documentHash.value` (dokumen berubah/dokumen salah) | Tampilkan kedua hash dan sorotan | **TIDAK VALID** | FR-06.07 | TC-SC-02 |
| ERR-07 | `FILE_TYPE_UNSUPPORTED` | Ekstensi di luar allowlist | Tolak; daftar ekstensi diizinkan | Operasi tidak dijalankan | FR-04.01, FR-06.01 | TC-SIGN-01 |
| ERR-08 | `FILE_TOO_LARGE` | > 10.485.760 byte | Tolak; sebut batas 10 MB | Operasi tidak dijalankan | FR-04.01, FR-06.01 | TC-SIGN-01 |
| ERR-09 | `FILE_EMPTY` | 0 byte | Tolak | Operasi tidak dijalankan | FR-04.01, FR-06.01 | TC-SIGN-01 |
| ERR-10 | `INPUT_MISSING` | Dokumen, signature, kunci, atau nama tampilan belum diisi | Tandai field yang kurang; tombol aksi tidak menjalankan operasi | Tanpa status | FR-08.01 | TC-SIGN-08, TC-VER-02 |
| ERR-11 | `METADATA_INVALID` | Skema benar tetapi nilai field melanggar DR-05; kunci tertanam tidak sah | Tampilkan field dan aturan yang dilanggar | **TIDAK VALID** | FR-06.03, FR-06.05 | TC-VER-04 |
| ERR-12 | `PUBLIC_KEY_NOT_FOUND` | Direktori: fingerprint/ID tidak ada (HTTP 404) | Pesan "tidak ditemukan"; sarankan berkas lokal | Tanpa status | FR-03.08, FR-03.09 | TC-DIR-06 |
| ERR-13 | `FINGERPRINT_MISMATCH` | Fingerprint kunci ≠ `signer.publicKeyFingerprint` | Tampilkan kedua fingerprint | **TIDAK VALID** | FR-06.08 | TC-SC-03, TC-VER-08 |
| ERR-14 | `SIGNATURE_INVALID` | `verify()` mengembalikan `false` | Pesan: signature tidak cocok dengan payload dan kunci | **TIDAK VALID** | FR-06.10 | TC-SC-02, TC-SC-03 |
| ERR-15 | `DUPLICATE_FINGERPRINT` | Publikasi fingerprint yang sudah ada (HTTP 409) | Informasikan sudah terpublikasi; tampilkan record | Tidak ada record baru | FR-03.05 | TC-DIR-04 |
| ERR-16 | `DIRECTORY_UNAVAILABLE` | Jaringan gagal/5xx/timeout dari API | Pesan layanan tidak tersedia; sarankan berkas kunci lokal | Fitur lokal tetap berfungsi | FR-03.13 | TC-DIR-11 |
| ERR-17 | `RATE_LIMITED` | HTTP 429 | Tampilkan waktu tunggu (`Retry-After`) | Permintaan ditunda | NFR-SEC-07 | TC-DIR-10 |
| ERR-18 | `CRYPTO_UNSUPPORTED` | Bukan secure context, tidak ada `crypto.subtle`, atau ECDSA P-256 tak didukung | Nonaktifkan fitur kripto; jelaskan syarat (HTTPS, browser didukung) | Seluruh operasi kripto dinonaktifkan | NFR-SEC-02, NFR-COM-03 | TC-CRY-06 |
| ERR-19 | `CRYPTO_OPERATION_FAILED` | Eksepsi tak terduga dari Web Crypto | Pesan generik tanpa detail sensitif | Pada verifikasi: **TIDAK VALID**; pada operasi lain: operasi gagal | FR-08.06 | TC-ERR-02 |
| ERR-20 | `REQUEST_INVALID` | API 400: validasi gagal (PEM, nama, field, fingerprint tidak konsisten, penanda private key) | JSON error dengan field bermasalah (tanpa menggema isi sensitif) | Tidak ada record | FR-03.03, FR-03.04 | TC-DIR-03 |
| ERR-21 | `PAYLOAD_TOO_LARGE` | API 413 | Tolak | Tidak ada record | NFR-SEC-10 | TC-DIR-10 |
| ERR-22 | `FILE_READ_FAILED` | `File.arrayBuffer()` gagal | Minta pilih ulang berkas | Operasi tidak dijalankan | FR-04.02 | TC-ERR-01 |
| ERR-23 | `DISPLAY_NAME_INVALID` | Nama tidak memenuhi DR-05 | Sebut aturan yang dilanggar | Operasi tidak dijalankan | FR-04.04, FR-03.03 | TC-SIGN-03 |
| ERR-24 | `DIRECTORY_RECORD_INCONSISTENT` | Fingerprint hitung klien ≠ field `fingerprint` record | Tolak kunci; peringatkan data direktori tidak konsisten | Kunci tidak dapat dipakai | FR-03.11 | TC-DIR-07 |
| ERR-25 | `INTERNAL_ERROR` | API 500 | JSON error generik tanpa stack trace | — | FR-08.07 | TC-ERR-03 |

---

## 10. Testing and Acceptance Requirements

### 10.1 Prinsip

1. Penerimaan ditentukan oleh **hasil eksekusi test**, bukan keberadaan elemen UI. Requirement Must dianggap belum selesai bila test terkaitnya belum lulus.
2. Tingkat uji: unit (modul kripto, validator, serializer), integrasi (API + SQLite), E2E (browser nyata), keamanan (network capture, inspeksi penyimpanan/log), interoperabilitas (OpenSSL/Node), manual lintas browser.
3. Karena signature ECDSA tidak deterministik (CR-16), test memverifikasi signature, bukan membandingkan byte signature antar-eksekusi.
4. Alat uji ditentukan implementer; dokumen ini hanya menetapkan hasil yang harus diverifikasi.
5. Seluruh test case Must HARUS dijalankan pada Chrome, Edge, dan Firefox (NFR-COM-01).

### 10.2 Fixture uji

Alice, Charlie: pasangan kunci uji (berlabel "HANYA UNTUK UJI"); `original.txt` dan `tampered.txt` (beda tepat satu karakter); dokumen kedua `other.txt`; sampel `.pdf .docx .png .jpg`; `lf.txt` dan `crlf.txt`; kunci P-256 buatan OpenSSL; berkas signature rusak (terpotong, ekstra field, versi salah); berkas berukuran 0, 10.485.760, dan 10.485.761 byte.

### 10.3 Skenario wajib (pengujian utama)

**TC-SC-01 — Valid Signature (Skenario 1)**

| Langkah | Hasil yang diharapkan |
|---|---|
| 1. Alice generate key pair (UC-01). 2. Alice publikasikan public key (UC-02). 3. Alice menandatangani `original.txt` dan mengunduh signature (UC-03/04). 4. Bob memasukkan `original.txt`, signature, dan public key Alice (dari direktori; ulangi dengan berkas lokal). 5. Bob verifikasi | HASH cocok; FINGERPRINT cocok; ECDSA `true`; status **VALID**; pernyataan makna VALID tampil; panel menampilkan hash, fingerprint, `r`, `s`, payload |

**TC-SC-02 — Tampered Document (Skenario 2)**

| Langkah | Hasil yang diharapkan |
|---|---|
| 1. Pakai signature dan kunci dari TC-SC-01. 2. Verifikasi `tampered.txt` (satu karakter/spasi berbeda) | Hash hitung ≠ `documentHash.value`; HASH gagal (ERR-06) dengan sorotan perbedaan; payload direkonstruksi dengan hash baru sehingga ECDSA `false` (ERR-14); status **TIDAK VALID** |

**TC-SC-03 — Wrong Public Key / Signature (Skenario 3)**

| Varian | Langkah | Hasil yang diharapkan |
|---|---|---|
| 3a | Dokumen dan signature Alice diverifikasi dengan public key Charlie | FINGERPRINT gagal (ERR-13); ECDSA `false`; **TIDAK VALID** |
| 3b | `original.txt` diverifikasi dengan signature milik `other.txt` (kunci Alice yang benar) | HASH gagal (ERR-06); ECDSA `false`; **TIDAK VALID** |

### 10.4 Test case tambahan

**Kunci dan private key**

| ID | Skenario | Requirement |
|---|---|---|
| TC-KEY-01 | Atribut kunci hasil generate; PEM valid di OpenSSL; SPKI 91 byte; label/format PEM | FR-01.01–03, CR-05–08 |
| TC-KEY-02 | Fingerprint sama dengan perhitungan independen (`openssl` + `sha256sum`) | FR-01.04, FR-04.05, CR-09 |
| TC-KEY-03 | Unduhan kunci tanpa request jaringan; nama berkas; kedua peringatan tampil | FR-01.05–07, BR-02 |
| TC-KEY-04 | Dua generate menghasilkan fingerprint berbeda | FR-01.01 |
| TC-KEY-05 | Konfirmasi `beforeunload` sebelum unduhan | FR-01.08 |
| TC-PK-01 | Network capture seluruh alur: nol material private key | FR-02.01, NFR-SEC-04 |
| TC-PK-02 | Inspeksi `localStorage`/`sessionStorage`/IndexedDB/cookie/Cache setelah alur | FR-02.02 |
| TC-PK-03 | `extractable===false`; `exportKey` ditolak | FR-02.03, CR-20 |
| TC-PK-04 | Impor negatif: terpotong, SEC1, terenkripsi, P-384, RSA, bukan PEM → ERR-01 | FR-02.04, CR-06, BR-03 |
| TC-PK-05 | Impor kunci P-256 PKCS#8 buatan OpenSSL berhasil; PEM CRLF diterima | FR-02.04, CR-08, NFR-COM-05 |
| TC-PK-06 | Spy `console` dan log pada alur normal + error paksa: tanpa kebocoran | FR-02.05, FR-08.03, NFR-SEC-05 |
| TC-PK-07 | DOM tidak memuat PEM private key | FR-02.06 |
| TC-PK-08 | Reload → impor ulang wajib; "Hapus kunci" mereset state | FR-02.07, FR-02.08 |

**Direktori**

| ID | Skenario | Requirement |
|---|---|---|
| TC-DIR-01 | Publikasi sukses; pengungkapan data; konfirmasi sebelum POST; 201 | FR-03.01, FR-03.06, BR-04, NFR-PRV-03 |
| TC-DIR-02 | Body POST tepat 5 key | FR-03.02 |
| TC-DIR-03 | Validasi negatif: PEM rusak, P-384, RSA, blok private key, fingerprint salah, nama >64, key ekstra → 400 | FR-03.03, FR-03.04, CR-07, NFR-INT-03 |
| TC-DIR-04 | Duplikat fingerprint → 409; satu baris | FR-03.05, BR-04, NFR-INT-03 |
| TC-DIR-05 | Pencarian nama (case-insensitive, substring, wildcard di-escape, paginasi, hanya aktif) | FR-03.07, FR-03.10 |
| TC-DIR-06 | Ambil per fingerprint: 200/404/400 | FR-03.08, ERR-12 |
| TC-DIR-07 | Server tiruan dengan fingerprint salah → ERR-24 | FR-03.11 |
| TC-DIR-08 | Pemindaian teks UI tanpa "terverifikasi/terpercaya/resmi"; peringatan tampil | FR-03.12, BR-05 |
| TC-DIR-09 | Payload injeksi SQL tidak berefek | NFR-SEC-08 |
| TC-DIR-10 | Rate limit 429, CORS origin asing, body >16 KB → 413 | NFR-SEC-06, 07, 10 |
| TC-DIR-11 | Backend mati: signing/verifikasi dengan berkas lokal tetap berfungsi; ERR-16 | FR-03.13, NFR-REL-02 |
| TC-DIR-12 | Restart backend; inspeksi DB hanya kolom DR-02 tanpa data terlarang | NFR-REL-04, NFR-PRV-02, DR-02 |
| TC-DIR-13 | Prefix fingerprint dan pembanding manual | FR-03.14, FR-03.15 |
| TC-DIR-14 | Ambil per ID | FR-03.09 |
| TC-DIR-15 | Dua record bernama sama diizinkan | BR-06 |

**Signing dan detached signature**

| ID | Skenario | Requirement |
|---|---|---|
| TC-SIGN-01 | Matriks berkas: `a.PDF` ok, `a.pdf.exe` ditolak, 10.485.760 ok, 10.485.761 ditolak, 0 byte ditolak, MIME tak sesuai → peringatan | FR-04.01, NFR-REL-03, ERR-07–09 |
| TC-SIGN-02 | SHA-256 sama dengan `sha256sum`; CRLF vs LF berbeda | FR-04.02, FR-04.03, CR-02, NFR-INT-01 |
| TC-SIGN-03 | Validasi nama: kosong, 65 code point, kontrol, trim, NFC | FR-04.04, ERR-23 |
| TC-SIGN-04 | Format timestamp dan kedekatan dengan jam; berbeda tiap signing | FR-04.06, CR-17, BR-08 |
| TC-SIGN-05 | Payload sama byte-per-byte dengan vektor CR-11; tanpa field ekstra | FR-04.07, FR-07.08, CR-11–13, NFR-INT-02 |
| TC-SIGN-06 | Spy `subtle.sign`/`verify`: data = payload; keluaran 64 byte; tanpa pra-hash | FR-04.08, CR-10 |
| TC-SIGN-07 | Private key Alice + public key Charlie → ERR-03, tanpa unduhan | FR-04.09, CR-19 |
| TC-SIGN-08 | Tiap input wajib hilang → ERR-10; kunci/nama tidak sah menghentikan `subtle.*` | FR-04.05, FR-08.01 |
| TC-SIGN-09 | Dokumen tidak berubah; nol request memuat byte dokumen | FR-04.10, NFR-PRV-01 |
| TC-SIGN-10 | Klik ganda → satu signature | FR-04.11 |
| TC-SIGN-11 | Generate → sign memakai kunci sesi | FR-04.12 |
| TC-SIGN-12 | Satu kunci menandatangani dua dokumen; keduanya VALID | BR-01, BR-08 |
| TC-SIG-01 | Kesesuaian skema DR-04; konsistensi dengan payload; tanpa private key/isi/nama berkas; `publicKeyPem` konsisten | FR-05.01, 05.03, 05.07, 05.08 |
| TC-SIG-02 | `signature.value` 86 karakter, tanpa `=`, terdecode 64 byte | FR-05.02, CR-14 |
| TC-SIG-03 | Nama berkas, tipe konten, unduhan tanpa jaringan | FR-05.05 |
| TC-SIG-04 | Verifikasi di sesi/browser baru dengan berkas tersimpan → VALID | FR-05.06, NFR-INT-04 |
| TC-SIG-05 | JSON dipadatkan/di-indent/di-urut ulang tetap VALID | FR-05.04, NFR-INT-04 |

**Verifikasi**

| ID | Skenario | Requirement |
|---|---|---|
| TC-VER-01 | Alur VALID dengan kunci direktori, berkas lokal, dan tertanam; label sumber | FR-06.04, FR-06.05, BR-18 |
| TC-VER-02 | Input hilang/tidak sah → error tanpa status | FR-06.01, BR-09, FR-08.01 |
| TC-VER-03 | Skema negatif: bukan JSON, array, field hilang/ekstra, versi 2.0, `P-384`, `RSA`, encoding salah → FORMAT TIDAK DIDUKUNG | FR-06.02, BR-12 |
| TC-VER-04 | Nilai tidak sah: hex huruf besar/pendek, timestamp tanpa ms, `2026-02-30`, nama melanggar, fingerprint salah format → TIDAK VALID (ERR-11) | FR-06.03, CR-12, CR-23, NFR-INT-05 |
| TC-VER-05 | Signature 63/65 byte, karakter ilegal, `=`, bit sisa non-nol → ERR-05 | FR-06.03, CR-14, CR-23 |
| TC-VER-06 | Ubah `timestamp`/`displayName` → ECDSA gagal; ubah `documentHash` JSON agar cocok dengan dokumen termodifikasi → tetap TIDAK VALID | FR-06.09, CR-15 |
| TC-VER-07 | Hash benar + signature acak 64 byte → TIDAK VALID | FR-06.10, FR-06.11, BR-10, BR-14, CR-18, NFR-INT-06 |
| TC-VER-08 | Ubah `signer.publicKeyFingerprint` → ERR-13 dan ECDSA gagal | FR-06.08, CR-18 |
| TC-VER-09 | Ganti `publicKeyPem` tertanam dengan kunci lain tanpa kunci pilihan → TIDAK VALID; kunci pilihan rusak → ERR-02 | FR-06.05 |
| TC-VER-10 | Hasil per-pemeriksaan; kegagalan ganda tampil semua | FR-06.13, FR-06.14, BR-15, NFR-INT-06 |
| TC-VER-11 | Pernyataan makna VALID, peringatan kunci tertanam, label timestamp | FR-06.15, FR-06.16, FR-07.05, CR-17, BR-16, BR-18 |
| TC-VER-12 | Ganti input setelah verifikasi → hasil lama dibersihkan | FR-08.08 |
| TC-VER-13 | 100 verifikasi identik menghasilkan hasil sama | FR-06.19, NFR-REL-01 |
| TC-VER-14 | Byte identik, nama berkas berbeda → VALID | BR-17 |
| TC-VER-15 | Nol request berisi dokumen/signature saat verifikasi (kunci lokal) | FR-06.17, NFR-PRV-01, NFR-SEC-04 |
| TC-VER-16 | Signature dengan jam dimock tahun 2000 tetap VALID; timestamp >5 menit di depan memunculkan pemberitahuan | FR-06.18, BR-19, CR-17 |
| TC-VER-18 | Dokumen/signature/kunci tidak sah → tidak ada status VALID/TIDAK VALID ditampilkan | FR-06.01, BR-13 |

**Inspeksi, kripto, NFR, dan error**

| ID | Skenario | Requirement |
|---|---|---|
| TC-INS-01 | Seluruh field panel tampil pada signing dan verifikasi | FR-07.01–07.06, 07.08, 07.09, 07.11 |
| TC-INS-02 | `r`/`s` sama dengan decode independen (32+32 byte) | FR-07.07, CR-14 |
| TC-INS-03 | Ubah input → nilai berubah; nilai sama dengan hitung independen; tanpa konstanta tertanam | FR-07.10 |
| TC-INS-04 | Sorotan perbedaan hash pada Skenario 2 | FR-07.13, CR-03 |
| TC-INS-05 | Panel tanpa data privat | FR-07.12 |
| TC-INS-06 | Salin nilai; digest payload | FR-07.14, FR-07.15 |
| TC-CRY-01 | Known-answer SHA-256 (`""`, `"abc"`, 1.000.000 × `"a"`) | CR-01 |
| TC-CRY-02 | Algoritma/kurva di luar allowlist ditolak; ubah field algoritma tidak mengubah algoritma yang dipakai | CR-04, CR-21, NFR-SEC-09 |
| TC-CRY-03 | Verifikasi independen (Node `crypto`/OpenSSL, P1363) atas signature aplikasi | CR-24, NFR-COM-04 |
| TC-CRY-04 | Matriks lintas browser: sign di A, verify di B (Chrome, Edge, Firefox) | NFR-COM-01, NFR-COM-02 |
| TC-CRY-05 | Analisis statis: tanpa `Math.random` di jalur kripto, tanpa pustaka kripto pihak ketiga, tidak ada digest dokumen sebagai data `sign()` | NFR-SEC-03, CR-10, CR-22 |
| TC-CRY-06 | Konteks non-aman / API tak ada → ERR-18; HTTPS pada deployment | NFR-SEC-02, NFR-COM-03, CR-22 |
| TC-CRY-07 | Dua signing atas payload sama menghasilkan byte berbeda, keduanya terverifikasi | CR-16 |
| TC-NFR-01 | Pengukuran performa pada perangkat acuan | NFR-PER-01–04 |
| TC-NFR-02 | Pemindai aksesibilitas, kontras, keyboard-only | NFR-USA-02, NFR-USA-03 |
| TC-NFR-03 | Viewport 360–1920 px; hex penuh terbaca | NFR-USA-04, NFR-USA-05 |
| TC-NFR-04 | Pemeriksaan HTTP→HTTPS dan versi TLS pada deployment | NFR-SEC-01 |
| TC-NFR-05 | Nama berbahaya dirender sebagai teks; header CSP dan keamanan | NFR-SEC-11, NFR-SEC-12 |
| TC-NFR-06 | `tsc` strict, lint, isolasi modul kripto, cakupan | NFR-MNT-01, 02, 03, 05, 06 |
| TC-NFR-07 | Ikuti README di lingkungan bersih; env berpengaruh; fixture demo dapat mengulang tiga skenario | NFR-MNT-04, 07, 08 |
| TC-NFR-08 | Network log hanya ke origin aplikasi/API; tanpa cookie/analitik | NFR-SEC-13, NFR-PRV-04 |
| TC-NFR-09 | Pilot kegunaan (≥ 3 pengguna) | NFR-USA-06 |
| TC-NFR-10 | Tidak ada elemen yang merender/mengeksekusi isi dokumen | NFR-SEC-14 |
| TC-NFR-11 | Pemindaian label status dan bahasa UI; tidak ada klaim secure erasure/legal | NFR-USA-01, FR-02.09, BR-16 |
| TC-ERR-01 | Uji parameterik seluruh ERR-01…ERR-25 (kode, pesan, tanpa data sensitif) | FR-08.02–08.04, BR-15 |
| TC-ERR-02 | Injeksi kegagalan `subtle.*`: pesan generik, aplikasi tetap dapat dipakai | FR-08.05, FR-08.06, ERR-19 |
| TC-ERR-03 | Format error API dan HTTP 500 tanpa stack trace; log backend tanpa body | FR-08.07, ERR-25, NFR-SEC-05 |

### 10.5 Kriteria penerimaan akhir

Pemetaan terhadap Definisi Keberhasilan (Ov §14):

| Ov §14 | Kriteria | Bukti |
|---|---|---|
| 1 | Empat modul berfungsi | FR-01…FR-07; TC-SC-01, TC-INS-01 |
| 2 | SHA-256 256-bit dari byte dokumen | CR-01, CR-02; TC-CRY-01, TC-SIGN-02 |
| 3 | ECDSA P-256 menghasilkan dan memverifikasi signature | CR-04, CR-14, CR-15; TC-SC-01, TC-CRY-03 |
| 4 | Private key tidak dikirim ke backend | FR-02.01; TC-PK-01 |
| 5 | Detached signature dapat dipakai setelah browser ditutup | FR-05.06; TC-SIG-04 |
| 6 | Tiga skenario sesuai expected result | TC-SC-01/02/03 pada tiga browser |
| 7 | Panel menampilkan nilai kriptografi aktual | FR-07.10; TC-INS-03 |
| 8 | Aktif lewat HTTPS dan dokumentasi tersedia | NFR-SEC-01, NFR-MNT-04; TC-NFR-04, TC-NFR-07 |

**Kriteria selesai:** (a) seluruh test case yang terhubung ke requirement Must lulus; (b) tiga skenario wajib lulus pada Chrome, Edge, Firefox; (c) tidak ada temuan keamanan terbuka pada TC-PK-01, TC-PK-02, TC-PK-06, TC-DIR-09, TC-NFR-05; (d) item Should/Could yang tidak diimplementasikan dicatat beserta alasan; (e) open issue yang berdampak pada Must (OI-01, OI-02, OI-03) telah diputuskan atau asumsinya diterima tertulis.

**Deliverable non-sistem** (Ov §12; bukan requirement perangkat lunak, dilacak terpisah): repositori + README (NFR-MNT-04), aplikasi ter-deploy (NFR-SEC-01), video demo ≤ 5 menit, laporan teknis ≤ 5 halaman memuat arsitektur, tangkapan layar TC-SC-01/02/03, dan analisis keamanan, berkas contoh (NFR-MNT-07).

---

## 11. Requirement Traceability Matrix

Kolom AC merujuk `AC-<ID>` pada tabel requirement. Sumber: **[E]** eksplisit, **[T]** turunan, **[A-nn]** bergantung asumsi (lihat 1.3).

### 11.1 Fungsional

| Req ID | Modul | Sumber (Overview) | AC | Test |
|---|---|---|---|---|
| FR-01.01 | Key Pair Generator | [E] §5.2, §6.2 | AC-FR-01.01 | TC-KEY-01, TC-KEY-04, TC-SC-01 |
| FR-01.02 | Key Pair Generator | [E] §5.2, §6.5 | AC-FR-01.02 | TC-KEY-01 |
| FR-01.03 | Key Pair Generator | [E] §5.2, §6.5 | AC-FR-01.03 | TC-KEY-01 |
| FR-01.04 | Key Pair Generator | [E] §5.2, §6.5 | AC-FR-01.04 | TC-KEY-02 |
| FR-01.05 | Key Pair Generator | [E] §3.1 [A-18] | AC-FR-01.05 | TC-KEY-03 |
| FR-01.06 | Key Pair Generator | [E] §5.2 | AC-FR-01.06 | TC-KEY-03 |
| FR-01.07 | Key Pair Generator | [E] §5.2 | AC-FR-01.07 | TC-KEY-03 |
| FR-01.08 | Key Pair Generator | [T] §5.2 | AC-FR-01.08 | TC-KEY-05 |
| FR-02.01 | Private Key Mgmt | [E] §4, §5.2, §9.1 | AC-FR-02.01 | TC-PK-01 |
| FR-02.02 | Private Key Mgmt | [E] §5.2, §9.1 | AC-FR-02.02 | TC-PK-02 |
| FR-02.03 | Private Key Mgmt | [E] §5.2 | AC-FR-02.03 | TC-PK-03 |
| FR-02.04 | Private Key Mgmt | [E] §5.3, §6.5 [T] | AC-FR-02.04 | TC-PK-04, TC-PK-05 |
| FR-02.05 | Private Key Mgmt | [E] §9.1 | AC-FR-02.05 | TC-PK-06 |
| FR-02.06 | Private Key Mgmt | [T] §5.2 | AC-FR-02.06 | TC-PK-07 |
| FR-02.07 | Private Key Mgmt | [T] §5.2 | AC-FR-02.07 | TC-PK-08 |
| FR-02.08 | Private Key Mgmt | [E] §5.2 | AC-FR-02.08 | TC-PK-08 |
| FR-02.09 | Private Key Mgmt | [E] §5.2 catatan | AC-FR-02.09 | TC-NFR-11 |
| FR-03.01 | Public Key Directory | [E] §3.1, §9.4 | AC-FR-03.01 | TC-DIR-01 |
| FR-03.02 | Public Key Directory | [T] §7, §8.2 | AC-FR-03.02 | TC-DIR-02 |
| FR-03.03 | Public Key Directory | [E] §8.2, §9.1 [T] | AC-FR-03.03 | TC-DIR-03 |
| FR-03.04 | Public Key Directory | [T] §7, §8.3 | AC-FR-03.04 | TC-DIR-03 |
| FR-03.05 | Public Key Directory | [E] §8.2, §8.3 | AC-FR-03.05 | TC-DIR-04 |
| FR-03.06 | Public Key Directory | [E] §8.3 [A-13] | AC-FR-03.06 | TC-DIR-01, TC-DIR-12 |
| FR-03.07 | Public Key Directory | [E] §3.1 [A-07] | AC-FR-03.07 | TC-DIR-05 |
| FR-03.08 | Public Key Directory | [E] §3.1 [A-07] | AC-FR-03.08 | TC-DIR-06 |
| FR-03.09 | Public Key Directory | [A-07] | AC-FR-03.09 | TC-DIR-14 |
| FR-03.10 | Public Key Directory | [E] §7 | AC-FR-03.10 | TC-DIR-05 |
| FR-03.11 | Public Key Directory | [T] §7 | AC-FR-03.11 | TC-DIR-07 |
| FR-03.12 | Public Key Directory | [E] §7 | AC-FR-03.12 | TC-DIR-08 |
| FR-03.13 | Public Key Directory | [T] §4, §8 | AC-FR-03.13 | TC-DIR-11 |
| FR-03.14 | Public Key Directory | [T] | AC-FR-03.14 | TC-DIR-13 |
| FR-03.15 | Public Key Directory | [T] §7 | AC-FR-03.15 | TC-DIR-13 |
| FR-04.01 | Document Signing | [E] §5.3, §9.2 [A-11] | AC-FR-04.01 | TC-SIGN-01 |
| FR-04.02 | Document Signing | [E] §5.3, §6.1 | AC-FR-04.02 | TC-SIGN-02 |
| FR-04.03 | Document Signing | [E] §5.3, §6.1 | AC-FR-04.03 | TC-SIGN-02, TC-CRY-01 |
| FR-04.04 | Document Signing | [E] §5.3, §6.3 [A-06] | AC-FR-04.04 | TC-SIGN-03 |
| FR-04.05 | Document Signing | [E] §5.3 | AC-FR-04.05 | TC-SIGN-08, TC-KEY-02, TC-PK-04 |
| FR-04.06 | Document Signing | [E] §4, §6.3 | AC-FR-04.06 | TC-SIGN-04 |
| FR-04.07 | Document Signing | [E] §5.3, §6.3 [A-01] | AC-FR-04.07 | TC-SIGN-05 |
| FR-04.08 | Document Signing | [E] §5.3, §6.2 | AC-FR-04.08 | TC-SIGN-06, TC-CRY-07 |
| FR-04.09 | Document Signing | [T] §5.3 [A-16] | AC-FR-04.09 | TC-SIGN-07 |
| FR-04.10 | Document Signing | [E] §5.3, §8.4 | AC-FR-04.10 | TC-SIGN-09 |
| FR-04.11 | Document Signing | [T] §9.3 | AC-FR-04.11 | TC-SIGN-10 |
| FR-04.12 | Document Signing | [T] | AC-FR-04.12 | TC-SIGN-11 |
| FR-05.01 | Detached Signature | [E] §5.3, §6.6 | AC-FR-05.01 | TC-SIG-01 |
| FR-05.02 | Detached Signature | [E] §6.4 [A-02] | AC-FR-05.02 | TC-SIG-02 |
| FR-05.03 | Detached Signature | [T] §6.3, §6.6 | AC-FR-05.03 | TC-SIG-01, TC-SC-01 |
| FR-05.04 | Detached Signature | [E] §5.4, §6.6 | AC-FR-05.04 | TC-SIG-05 |
| FR-05.05 | Detached Signature | [E] §5.3 [A-18] | AC-FR-05.05 | TC-SIG-03 |
| FR-05.06 | Detached Signature | [E] §14.5 | AC-FR-05.06 | TC-SIG-04 |
| FR-05.07 | Detached Signature | [T] §3.2, §6.6 | AC-FR-05.07 | TC-SIG-01 |
| FR-05.08 | Detached Signature | [E] §6.6 | AC-FR-05.08 | TC-SIG-01 |
| FR-06.01 | Document Verification | [E] §5.4, §9.2 [A-11] | AC-FR-06.01 | TC-VER-02, TC-VER-18 |
| FR-06.02 | Document Verification | [E] §5.4 [A-05, A-15] | AC-FR-06.02 | TC-VER-03 |
| FR-06.03 | Document Verification | [E] §9.1 [A-05] | AC-FR-06.03 | TC-VER-04, TC-VER-05 |
| FR-06.04 | Document Verification | [E] §5.4 [A-14] | AC-FR-06.04 | TC-VER-01 |
| FR-06.05 | Document Verification | [E] §5.4 [A-05] | AC-FR-06.05 | TC-VER-01, TC-VER-09 |
| FR-06.06 | Document Verification | [E] §5.4 | AC-FR-06.06 | TC-SC-02, TC-CRY-01 |
| FR-06.07 | Document Verification | [E] §5.4 | AC-FR-06.07 | TC-SC-02 |
| FR-06.08 | Document Verification | [E] §5.4 | AC-FR-06.08 | TC-SC-03, TC-VER-08 |
| FR-06.09 | Document Verification | [E] §5.4, §11 [A-04] | AC-FR-06.09 | TC-VER-06, TC-SC-02 |
| FR-06.10 | Document Verification | [E] §5.4, §6.2 | AC-FR-06.10 | TC-SC-01, TC-SC-03, TC-VER-07 |
| FR-06.11 | Document Verification | [E] §5.4 | AC-FR-06.11 | TC-SC-01, TC-VER-07 |
| FR-06.12 | Document Verification | [E] §5.4 | AC-FR-06.12 | TC-SC-02, TC-SC-03, TC-VER-03 |
| FR-06.13 | Document Verification | [E] §5.4 | AC-FR-06.13 | TC-VER-10 |
| FR-06.14 | Document Verification | [T] §5.5 | AC-FR-06.14 | TC-VER-10 |
| FR-06.15 | Document Verification | [E] §1, §7, §13 | AC-FR-06.15 | TC-VER-11 |
| FR-06.16 | Document Verification | [E] §6.6, §7 [A-14] | AC-FR-06.16 | TC-VER-11 |
| FR-06.17 | Document Verification | [E] §8.4 | AC-FR-06.17 | TC-VER-15 |
| FR-06.18 | Document Verification | [A-17] | AC-FR-06.18 | TC-VER-16 |
| FR-06.19 | Document Verification | [E] §9.3 | AC-FR-06.19 | TC-VER-13 |
| FR-07.01 | Inspection Panel | [E] §5.5 | AC-FR-07.01 | TC-INS-01 |
| FR-07.02 | Inspection Panel | [E] §3.1, §5.5 | AC-FR-07.02 | TC-INS-01, TC-SC-02 |
| FR-07.03 | Inspection Panel | [E] §5.5 | AC-FR-07.03 | TC-INS-01 |
| FR-07.04 | Inspection Panel | [E] §5.5 | AC-FR-07.04 | TC-INS-01 |
| FR-07.05 | Inspection Panel | [E] §5.5, §6.3 | AC-FR-07.05 | TC-INS-01, TC-VER-11 |
| FR-07.06 | Inspection Panel | [E] §5.5 | AC-FR-07.06 | TC-INS-01 |
| FR-07.07 | Inspection Panel | [E] §5.5, §6.4 | AC-FR-07.07 | TC-INS-02 |
| FR-07.08 | Inspection Panel | [E] §5.5 | AC-FR-07.08 | TC-INS-01, TC-SIGN-05 |
| FR-07.09 | Inspection Panel | [E] §5.5 | AC-FR-07.09 | TC-INS-01, TC-VER-10 |
| FR-07.10 | Inspection Panel | [E] §5.5 | AC-FR-07.10 | TC-INS-03 |
| FR-07.11 | Inspection Panel | [T] §2.5 | AC-FR-07.11 | TC-INS-01 |
| FR-07.12 | Inspection Panel | [T] §9.1 | AC-FR-07.12 | TC-INS-05 |
| FR-07.13 | Inspection Panel | [E] §6.1 | AC-FR-07.13 | TC-INS-04 |
| FR-07.14 | Inspection Panel | [T] | AC-FR-07.14 | TC-INS-06 |
| FR-07.15 | Inspection Panel | [T] §6.2 | AC-FR-07.15 | TC-INS-06 |
| FR-08.01 | Error Handling | [E] §9.1 | AC-FR-08.01 | TC-SIGN-08, TC-VER-02 |
| FR-08.02 | Error Handling | [T] §9.3 | AC-FR-08.02 | TC-ERR-01 |
| FR-08.03 | Error Handling | [E] §9.1 | AC-FR-08.03 | TC-PK-06, TC-ERR-01 |
| FR-08.04 | Error Handling | [E] §9.3 | AC-FR-08.04 | TC-ERR-01 |
| FR-08.05 | Error Handling | [T] §9.3 | AC-FR-08.05 | TC-ERR-02 |
| FR-08.06 | Error Handling | [T] §9.3 | AC-FR-08.06 | TC-ERR-02 |
| FR-08.07 | Error Handling | [E] §8.2 | AC-FR-08.07 | TC-ERR-03 |
| FR-08.08 | Error Handling | [T] §14 | AC-FR-08.08 | TC-VER-12 |

### 11.2 Nonfungsional

| Req ID | Kategori | Sumber | AC | Test |
|---|---|---|---|---|
| NFR-SEC-01 | Security | [E] §4, §9.1 | AC-NFR-SEC-01 | TC-NFR-04 |
| NFR-SEC-02 | Security | [E] §4, §9.1 | AC-NFR-SEC-02 | TC-CRY-06 |
| NFR-SEC-03 | Security | [E] §9.1 | AC-NFR-SEC-03 | TC-CRY-05 |
| NFR-SEC-04 | Security | [E] §9.1, §11 | AC-NFR-SEC-04 | TC-PK-01, TC-SIGN-09, TC-VER-15 |
| NFR-SEC-05 | Security | [E] §9.1 | AC-NFR-SEC-05 | TC-PK-06, TC-ERR-03 |
| NFR-SEC-06 | Security | [E] §9.1 | AC-NFR-SEC-06 | TC-DIR-10 |
| NFR-SEC-07 | Security | [E] §9.1 [A-08] | AC-NFR-SEC-07 | TC-DIR-10 |
| NFR-SEC-08 | Security | [E] §9.1 | AC-NFR-SEC-08 | TC-DIR-09 |
| NFR-SEC-09 | Security | [E] §9.1 | AC-NFR-SEC-09 | TC-CRY-02 |
| NFR-SEC-10 | Security | [T] §9.1 [A-09] | AC-NFR-SEC-10 | TC-DIR-10 |
| NFR-SEC-11 | Security | [T] §9.1 | AC-NFR-SEC-11 | TC-NFR-05 |
| NFR-SEC-12 | Security | [T] | AC-NFR-SEC-12 | TC-NFR-05 |
| NFR-SEC-13 | Security | [T] | AC-NFR-SEC-13 | TC-NFR-08 |
| NFR-SEC-14 | Security | [E] §9.1 | AC-NFR-SEC-14 | TC-NFR-10 |
| NFR-PER-01…03 | Performance | [E] §9.3 [A-10] | AC-NFR-PER-01…03 | TC-NFR-01 |
| NFR-PER-04 | Performance | [T] §8.3 [A-10] | AC-NFR-PER-04 | TC-NFR-01 |
| NFR-REL-01 | Reliability | [E] §9.3 | AC-NFR-REL-01 | TC-VER-13 |
| NFR-REL-02 | Reliability | [T] §4 | AC-NFR-REL-02 | TC-DIR-11 |
| NFR-REL-03 | Reliability | [E] §9.2 [A-11] | AC-NFR-REL-03 | TC-SIGN-01 |
| NFR-REL-04 | Reliability | [T] §8.3 | AC-NFR-REL-04 | TC-DIR-12 |
| NFR-USA-01 | Usability | [E] §5.4 [A-21] | AC-NFR-USA-01 | TC-NFR-11 |
| NFR-USA-02 | Usability | [T] §4 | AC-NFR-USA-02 | TC-NFR-02 |
| NFR-USA-03 | Usability | [T] | AC-NFR-USA-03 | TC-NFR-02 |
| NFR-USA-04 | Usability | [E] §4 | AC-NFR-USA-04 | TC-NFR-03 |
| NFR-USA-05 | Usability | [T] §5.5 | AC-NFR-USA-05 | TC-NFR-03 |
| NFR-USA-06 | Usability | [T] | AC-NFR-USA-06 | TC-NFR-09 |
| NFR-COM-01 | Compatibility | [E] §9.3 [A-19] | AC-NFR-COM-01 | TC-CRY-04 |
| NFR-COM-02 | Compatibility | [E] §9.3 | AC-NFR-COM-02 | TC-CRY-04 |
| NFR-COM-03 | Compatibility | [T] §4 | AC-NFR-COM-03 | TC-CRY-06 |
| NFR-COM-04 | Compatibility | [T] §6.4–6.5 | AC-NFR-COM-04 | TC-CRY-03 |
| NFR-COM-05 | Compatibility | [T] §6.5 | AC-NFR-COM-05 | TC-PK-05 |
| NFR-MNT-01 | Maintainability | [E] §4 | AC-NFR-MNT-01 | TC-NFR-06 |
| NFR-MNT-02 | Maintainability | [T] §4 | AC-NFR-MNT-02 | TC-NFR-06 |
| NFR-MNT-03 | Maintainability | [A-22] | AC-NFR-MNT-03 | TC-NFR-06 |
| NFR-MNT-04 | Maintainability | [E] §12, §14.8 | AC-NFR-MNT-04 | TC-NFR-07 |
| NFR-MNT-05 | Maintainability | [T] | AC-NFR-MNT-05 | TC-NFR-06 |
| NFR-MNT-06 | Maintainability | [E] §6.6 | AC-NFR-MNT-06 | TC-NFR-06 |
| NFR-MNT-07 | Maintainability | [E] §12.5 | AC-NFR-MNT-07 | TC-NFR-07 |
| NFR-MNT-08 | Maintainability | [T] §8, §9.1 | AC-NFR-MNT-08 | TC-NFR-07 |
| NFR-PRV-01 | Privacy | [E] §9.4 | AC-NFR-PRV-01 | TC-SIGN-09, TC-VER-15 |
| NFR-PRV-02 | Privacy | [E] §7, §8.3 | AC-NFR-PRV-02 | TC-DIR-12 |
| NFR-PRV-03 | Privacy | [E] §9.4 | AC-NFR-PRV-03 | TC-DIR-01 |
| NFR-PRV-04 | Privacy | [T] | AC-NFR-PRV-04 | TC-NFR-08 |
| NFR-INT-01 | Data Integrity | [E] §5.3, §6.1 | AC-NFR-INT-01 | TC-SIGN-02 |
| NFR-INT-02 | Data Integrity | [E] §6.3 [A-01] | AC-NFR-INT-02 | TC-SIGN-05 |
| NFR-INT-03 | Data Integrity | [E] §8.3 | AC-NFR-INT-03 | TC-DIR-03, TC-DIR-04, TC-DIR-12 |
| NFR-INT-04 | Data Integrity | [E] §14.5 | AC-NFR-INT-04 | TC-SIG-04, TC-SIG-05 |
| NFR-INT-05 | Data Integrity | [T] §6.3 [A-03] | AC-NFR-INT-05 | TC-VER-04 |
| NFR-INT-06 | Data Integrity | [E] §5.4 | AC-NFR-INT-06 | TC-VER-07, TC-VER-10 |

### 11.3 Kriptografi

| Req ID | Sumber | AC | Test |
|---|---|---|---|
| CR-01 | [E] §6.1 | AC-CR-01 | TC-CRY-01 |
| CR-02 | [E] §6.1 | AC-CR-02 | TC-SIGN-02 |
| CR-03 | [E] §6.1 | AC-CR-03 | TC-INS-04, TC-SC-02 |
| CR-04 | [E] §4, §6.2 | AC-CR-04 | TC-CRY-02 |
| CR-05 | [E] §5.2 | AC-CR-05 | TC-KEY-01 |
| CR-06 | [E] §6.5 | AC-CR-06 | TC-KEY-01, TC-PK-04 |
| CR-07 | [E] §6.5 | AC-CR-07 | TC-KEY-01, TC-DIR-03 |
| CR-08 | [T] §6.5 | AC-CR-08 | TC-KEY-01, TC-PK-05 |
| CR-09 | [E] §6.5 | AC-CR-09 | TC-KEY-02 |
| CR-10 | [E] §6.2, §6.3 | AC-CR-10 | TC-SIGN-06, TC-CRY-05 |
| CR-11 | [E] §6.3 [A-01] | AC-CR-11 | TC-SIGN-05 |
| CR-12 | [E] §6.3 | AC-CR-12 | TC-SIGN-05, TC-VER-04 |
| CR-13 | [E] §6.3, §6.6 | AC-CR-13 | TC-SIGN-05 |
| CR-14 | [E] §6.4 [A-02] | AC-CR-14 | TC-SIG-02, TC-INS-02, TC-VER-05 |
| CR-15 | [E] §5.4 [A-04] | AC-CR-15 | TC-VER-06, TC-SC-02 |
| CR-16 | [E] §6.2 | AC-CR-16 | TC-CRY-07 |
| CR-17 | [E] §4, §6.3, §13 | AC-CR-17 | TC-SIGN-04, TC-VER-11, TC-VER-16 |
| CR-18 | [E] §5.4, §11 | AC-CR-18 | TC-SC-03, TC-VER-07, TC-VER-08 |
| CR-19 | [T] §5.3 [A-16] | AC-CR-19 | TC-SIGN-07 |
| CR-20 | [E] §5.2 | AC-CR-20 | TC-PK-03 |
| CR-21 | [T] §9.1 | AC-CR-21 | TC-CRY-02 |
| CR-22 | [E] §9.1 | AC-CR-22 | TC-CRY-05, TC-CRY-06 |
| CR-23 | [T] §9.1 [A-02, A-03] | AC-CR-23 | TC-VER-04, TC-VER-05 |
| CR-24 | [T] §6.4 | AC-CR-24 | TC-CRY-03 |

### 11.4 Aturan bisnis dan data

| Req ID | Sumber | Test |
|---|---|---|
| BR-01 | [T] | TC-SIGN-12 |
| BR-02 | [E] §5.2, §13 | TC-KEY-03 |
| BR-03 | [E] §4, §6.5 | TC-PK-04, TC-DIR-03 |
| BR-04 | [E] §7 [A-12] | TC-DIR-01, TC-DIR-04 |
| BR-05 | [E] §7 | TC-DIR-08 |
| BR-06 | [T] §7 | TC-DIR-15 |
| BR-07 | [E] §5.3, §6.3 | TC-SIGN-05…07 |
| BR-08 | [T] | TC-SIGN-04, TC-SIGN-12 |
| BR-09 | [E] §5.4 | TC-VER-02 |
| BR-10 | [E] §5.4 | TC-SC-01, TC-VER-07 |
| BR-11 | [E] §5.4 [A-05] | TC-SC-02, TC-SC-03, TC-VER-04, TC-VER-05 |
| BR-12 | [E] §5.4 [A-05, A-15] | TC-VER-03 |
| BR-13 | [T] §9.3 | TC-VER-18, TC-VER-02 |
| BR-14 | [E] §5.4 | TC-VER-07 |
| BR-15 | [T] | TC-VER-10, TC-ERR-01 |
| BR-16 | [E] §1, §13 | TC-VER-11, TC-NFR-11 |
| BR-17 | [E] §11 | TC-VER-14 |
| BR-18 | [E] §5.4 [A-14] | TC-VER-01, TC-VER-11 |
| BR-19 | [E] §6.3 [A-17] | TC-VER-16 |
| DR-02, DR-06 | [E] §7, §8.3 | TC-DIR-03, TC-DIR-12, TC-PK-01 |
| DR-04, DR-05 | [E] §6.6, §9.1, §9.2 | TC-SIG-01, TC-VER-03, TC-VER-04 |
| DR-07 | [A-07] | TC-DIR-01, 05, 06, 14 |

Pemeriksaan kelengkapan: setiap ERR-nn pada Bagian 9 memiliki kolom Test; setiap requirement Must pada 11.1–11.4 memiliki ≥ 1 test case. Jumlah requirement tanpa test = 0.

---

## 12. Assumptions, Constraints, and Open Issues

### 12.1 Asumsi (BUKAN keputusan yang telah disetujui; perlu validasi)

| ID | Asumsi | Dasar | Dampak bila berbeda |
|---|---|---|---|
| A-01 | Serialisasi kanonis: JSON ringkas tanpa whitespace, urutan key tetap (Ov §6.3), escape standar JSON, UTF-8 tanpa BOM | Overview menyebut "aturan serialisasi kanonis proyek" tetapi tidak merinci sintaks | Mengubah CR-11, FR-04.07, TC-SIGN-05 |
| A-02 | Base64url tanpa padding (RFC 4648 §5); decoder ketat (tanpa `=`, bit sisa nol) | Overview hanya menyebut "Base64url" | Mengubah panjang signature (86 vs 88 karakter), CR-14/23 |
| A-03 | Hash dan fingerprint pada data/payload adalah hex lowercase 64 karakter tanpa pemisah; tampilan boleh dikelompokkan | Overview: "heksadesimal" (lowercase untuk hash) | Mengubah payload dan validasi |
| A-04 | Verifikator membangun payload dengan `documentHash` dan `publicKeyFingerprint` hasil hitung ulang sendiri, agar "ECDSA verification gagal" pada Skenario 2 (Ov §11) benar-benar terjadi. Bila payload dibangun dari `documentHash` dalam JSON, ECDSA pada Skenario 2 justru `true` dan hanya HASH yang gagal. Keputusan keamanan (status TIDAK VALID) sama pada kedua opsi | Resolusi ambiguitas Ov §5.4 langkah 6 vs §11 | Mengubah FR-06.09, CR-15, TC-SC-02 |
| A-05 | Klasifikasi status FORMAT TIDAK DIDUKUNG vs TIDAK VALID dan "tanpa status" seperti BR-11–BR-13 | Overview tumpang tindih antara "skema" dan "metadata tidak valid" | Mengubah BR-11–13, ERR-04/05/11 |
| A-06 | Aturan `displayName`: trim, NFC, 1–64 code point, tanpa karakter kontrol | Overview tidak menetapkan batas | Mengubah DR-05, FR-04.04 |
| A-07 | Path, format respons, paginasi API (DR-07) | Overview hanya menyatakan REST JSON | Mengubah DR-07, TC-DIR |
| A-08 | Rate limit default 60/menit baca dan 10/menit tulis per IP; dapat dikonfigurasi | Overview: "pembatasan request dasar" | Mengubah NFR-SEC-07 |
| A-09 | Batas: berkas signature 64 KB, berkas PEM 4 KB, body API 16 KB | Tidak ditetapkan | DR-05, NFR-SEC-10 |
| A-10 | Target performa (p95) dan perangkat acuan | Overview tidak mengukur performa | NFR-PER-01–04 |
| A-11 | Allowlist dan batas 10 MB (=10.485.760 byte) juga berlaku saat verifikasi; berkas kosong ditolak; MIME tak sesuai hanya peringatan | Overview §9.2 menyebut validasi berkas umum | FR-04.01, FR-06.01, ERR-07–09 |
| A-12 | Direktori tanpa autentikasi: tidak ada endpoint ubah/hapus/nonaktifkan; semua record `active` | Overview §7: status "jika mekanisme pengelolaan status diterapkan" | FR-03.10, BR-04, DR-08 |
| A-13 | `id` = UUID v4; `created_at` dari jam server ISO 8601 UTC | Overview hanya menyebut "ID record" | DR-02 |
| A-14 | Prioritas sumber kunci verifikasi: pilihan pengguna, lalu kunci tertanam; kunci tertanam diberi peringatan | Overview §5.4 mengizinkan ketiga sumber tanpa prioritas | FR-06.04, FR-06.16, BR-18 |
| A-15 | Field tak dikenal pada JSON signature versi 1.0 ditolak | Overview: tidak ada field tambahan diam-diam pada payload | FR-06.02, BR-12 |
| A-16 | Verifikasi mandiri setelah signing untuk mendeteksi pasangan kunci tidak cocok | Overview mewajibkan "public key pasangan yang sesuai" dan error "key tidak cocok" (Ov §9.3) | FR-04.09, ERR-03 |
| A-17 | Timestamp masa depan tidak ditolak; hanya pemberitahuan opsional (Could) | Overview: timestamp hanya klaim | FR-06.18, BR-19 |
| A-18 | Pola nama berkas unduhan (`ecdsa-p256-private-<fp8>.pem`, `<nama>.sig.json`) | Tidak ditetapkan | FR-01.05, FR-05.05 |
| A-19 | "Versi stabil terbaru" Chrome/Edge/Firefox diartikan versi stabil saat tanggal pengujian | Ov §9.3 | NFR-COM-01 |
| A-21 | Bahasa UI: Indonesia | Konsisten dengan label status Indonesia | NFR-USA-01 |
| A-22 | Ambang cakupan uji (≥ 90% modul kripto) | Tidak ditetapkan | NFR-MNT-03 |

### 12.2 Batasan (constraints) proyek

1. Teknologi: React + TypeScript + Vite + Tailwind CSS; Node.js + Express + TypeScript; SQLite; Web Crypto API; REST JSON. Tidak boleh diubah tanpa hambatan teknis nyata atau instruksi baru pengampu (Ov §4).
2. Kriptografi: SHA-256, ECDSA, P-256; PKCS#8/SPKI PEM; signature IEEE P1363 + Base64url (Ov §4, §6).
3. Backend tidak menerima private key atau dokumen dan tidak menandatangani atas nama pengguna (Ov §8.2).
4. Ruang lingkup 3.2 Overview: tanpa X.509/CA, TSA, PAdES, enkripsi, multi-signer.
5. Aplikasi menandatangani byte dokumen, bukan struktur internal PDF/DOCX; perubahan metadata berkas yang mengubah byte menghasilkan hash berbeda (Ov §13).
6. Keterbatasan kepercayaan: nama direktori self-asserted; timestamp jam browser; kehilangan private key tidak dapat dipulihkan; perangkat yang terinfeksi dapat mengekspos kunci (Ov §10, §13).
7. Signature ECDSA P1363 bersifat malleable ((r, n−s) juga valid secara matematis); aplikasi HARUS tidak memakai nilai signature sebagai pengenal unik atau bukti keaslian tersendiri.
8. Aplikasi tidak mengklaim secure memory erasure (FR-02.09).
9. Tanpa autentikasi, siapa pun dapat mempublikasikan public key dengan nama tampilan apa pun, termasuk nama orang lain; mitigasi hanya berupa fingerprint dan peringatan (BR-05).

### 12.3 Informasi yang belum tersedia

- Hosting, domain, dan topologi deployment final (satu domain vs layanan terpisah) → memengaruhi CORS dan konfigurasi proxy (identifikasi IP untuk rate limiting di belakang proxy).
- Perangkat acuan dan versi browser spesifik untuk pengujian performa/kompatibilitas.
- Pustaka driver SQLite, rate limiter, dan kerangka pengujian (sengaja tidak ditetapkan; bebas selama memenuhi requirement).
- Kebijakan retensi/penghapusan data direktori dan persyaratan privasi untuk permintaan penghapusan.

### 12.4 Open issues yang memerlukan keputusan/validasi

| ID | Isu | Rekomendasi sementara | Dampak |
|---|---|---|---|
| OI-01 | Sintaks serialisasi kanonis belum dirinci di Overview | Terapkan A-01; minta persetujuan pengampu sebelum implementasi crypto | Must; mengubah semua signature |
| OI-02 | Konflik Ov §5.4 langkah 6 vs §11 Skenario 2 (apakah ECDSA gagal atau hanya HASH gagal) | Terapkan A-04 (payload memakai hash/fingerprint hasil hitung verifikator) | Must; FR-06.09, TC-SC-02 |
| OI-03 | Pembagian FORMAT TIDAK DIDUKUNG vs TIDAK VALID untuk JSON rusak/field salah | Terapkan A-05 | Must; BR-11/12 |
| OI-04 | Direktori tanpa autentikasi: tidak ada penarikan/penonaktifan, rawan peniruan nama, dan tidak ada proses penghapusan data pribadi (nama) | Terima sebagai keterbatasan edukatif (A-12); dokumentasikan pada README dan laporan | Should; privasi |
| OI-05 | Padding Base64url (A-02) | Tanpa padding | Must; format berkas |
| OI-06 | Target performa dan perangkat acuan | Gunakan A-10; revisi setelah pengukuran | Should |
| OI-07 | Apakah allowlist/10 MB berlaku pada dokumen saat verifikasi | Terapkan A-11 | Should |
| OI-08 | Apakah verifikasi dengan kunci tertanam boleh menghasilkan VALID tanpa penanda tambahan pada status | Tetap VALID + peringatan wajib (FR-06.16) | Should |
| OI-09 | Normalisasi NFC nama tampilan (A-06) | NFC saat input; verifikator tidak menormalkan | Could |
| OI-10 | Pelepasan referensi key extractable (FR-02.03) dan "kunci hanya di memori selama proses diperlukan" tidak dapat dibuktikan black-box | Verifikasi lewat review kode + uji `extractable`; tidak menjanjikan penghapusan memori | Must; metode verifikasi |
| OI-11 | Perlakuan timestamp masa depan (A-17) | Pemberitahuan non-blokir (Could) | Could |
| OI-12 | Apakah ketidaksesuaian MIME harus memblokir (A-11) | Peringatan saja | Could |
| OI-13 | Cakupan browser: Safari/mobile di luar target (Ov §9.3) | Tidak diuji; dicatat sebagai di luar cakupan | Could |

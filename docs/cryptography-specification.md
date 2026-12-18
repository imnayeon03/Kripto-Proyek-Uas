# Cryptography Specification — Aplikasi Web Tanda Tangan Digital Dokumen (SHA-256 + ECDSA P-256)

## 1. Document Information

| Atribut | Nilai |
|---|---|
| Nama dokumen | Cryptography Specification (`cryptography-specification.md`) |
| Produk | Aplikasi Web Tanda Tangan Digital Dokumen (SHA-256 + ECDSA P-256) |
| Versi | 1.0 (Draft untuk review) |
| Tanggal | 11 Desember 2026 |
| Pembaca sasaran | AI coding agent, developer, penguji, pengampu tugas |
| Bahasa | Indonesia formal; istilah teknis baku dipertahankan |
| Status | Spesifikasi kriptografi turunan; berlaku setelah OA-01 dan OA-02 diputuskan atau asumsinya diterima tertulis (lihat Bagian 1.5) |

### 1.1 Tujuan

Dokumen ini adalah acuan tunggal untuk **seluruh mekanisme kriptografi** aplikasi: pembangkitan kunci, hashing dokumen, canonical payload, penandatanganan, format detached signature, fingerprint, verifikasi, penanganan kesalahan, dan test vector. Spesifikasi ditulis cukup presisi agar dua implementasi independen menghasilkan byte yang identik dan keputusan status yang identik.

### 1.2 Ruang lingkup

**Termasuk:** SHA-256; ECDSA P-256; Web Crypto API; PEM PKCS#8/SPKI; fingerprint; canonical payload; signature IEEE P1363 + Base64url; skema JSON detached signature; pipeline verifikasi; validasi ketat; test vector.

**Tidak termasuk (tidak boleh diimplementasikan atau diklaim):** enkripsi/penyembunyian dokumen, pemulihan dokumen/hash dari signature, X.509/CA/PKI, Trusted Timestamp Authority, PAdES, multi-signer, penyimpanan dokumen atau private key di server, klaim tanda tangan elektronik tersertifikasi (Ov §3.2). Dokumen ini **tidak berisi source code aplikasi**; hanya pseudocode, tabel, diagram, dan data uji.

### 1.3 Hubungan dengan dokumen referensi

| Kode | Dokumen | Peran terhadap dokumen ini |
|---|---|---|
| Ov | `project-overview.md` v1.0 (10 Des 2026) | Baseline keputusan proyek. Tidak diubah. |
| Req | `requirements.md` v1.0 (11 Des 2026) | Sumber ID `FR-`, `CR-`, `ERR-`, `BR-`, `DR-`, `A-nn`, `OI-nn`. Tidak diubah. |
| Arch | `architecture.md` v1.0 (11 Des 2026) | Sumber struktur modul `crypto/`, aliran data, `K-nn`, `OA-nn`, `ADR-nn`. Tidak diubah. |

Hierarki sumber kebenaran: (1) ketentuan eksplisit dokumen tugas sebagaimana dirujuk Ov; (2) Ov; (3) Req; (4) Arch; (5) dokumen ini. Dokumen ini hanya merinci. Setiap keputusan baru ditandai **[CS-nn]** (Bagian 1.5) dan tidak mengubah keputusan di atasnya.

### 1.4 Konvensi

| Konvensi | Arti |
|---|---|
| **HARUS / DILARANG** | Mengikat (Must). Ketidakpatuhan = cacat. |
| **SEBAIKNYA** | Should; boleh ditunda dengan alasan tertulis. |
| **DAPAT** | Could. |
| Label sumber | **[STD]** ketentuan standar/API (rujukan Bagian 17); **[PRJ]** keputusan desain proyek (Ov/Req/Arch); **[REK]** rekomendasi implementasi dokumen ini; **[UJI]** perilaku yang diamati lewat percobaan pada Node.js v22 `node:crypto.webcrypto`, OpenSSL, dan `node:crypto` (dicatat agar dapat diulang; bukan klaim standar) |
| ID baru | `SP-nn` aturan kriptografi, `VEC-nn` test vector, `TC-CS-nn` test case, `CS-nn` keputusan/temuan dokumen ini |
| Notasi | `‖` = konkatenasi byte. `H(x)` = SHA-256. `hex()` = hex lowercase. `b64u()` = Base64url tanpa padding. |

### 1.5 Analisis konsistensi ketiga dokumen dan keputusan dokumen ini

Sesuai instruksi, konflik **tidak diselesaikan diam-diam**. Berikut temuan yang berdampak pada kriptografi. Temuan Arch K-01…K-08 diwarisi; yang berdampak kripto diulang di sini agar implementer tidak perlu mencari silang.

| ID | Temuan | Posisi dokumen | Perlakuan di dokumen ini |
|---|---|---|---|
| **CS-01** (= K-01, A-04, OI-02, OA-01) | Ov §6.3 menyatakan verifikator "membangun ulang payload dari metadata signature". Ov §5.4 langkah 6 menyebut rekonstruksi dari "field yang telah divalidasi". Ov §11 Skenario 2 menyatakan "ECDSA verification gagal" untuk dokumen termodifikasi. Bila payload dibangun dari `documentHash` **di JSON** (Opsi B), ECDSA justru `true` pada dokumen termodifikasi dan hanya HASH yang gagal; hanya Opsi A (payload dari hash **hasil hitung verifikator**) konsisten dengan Ov §11. | Req A-04 dan Arch memilih Opsi A. Ov tidak eksplisit. **Belum disetujui pengampu.** | **Opsi A diadopsi sebagai spesifikasi normatif** (Bagian 10.4) karena memenuhi Ov §11 apa adanya. Test vector memuat hasil **kedua opsi** (VEC-08, TC-CS-VER-05) agar migrasi ke Opsi B hanya mengubah satu masukan builder. Status akhir (TIDAK VALID) **identik** pada kedua opsi. Keputusan akhir milik pengampu. |
| **CS-02** (= K-02, A-01, OI-01, OA-02) | Ov §5.3 langkah 6 menyebut "aturan serialisasi kanonis proyek" tanpa sintaks. | Req A-01 mengisinya: JSON ringkas, urutan tetap, UTF-8 tanpa BOM. Belum disetujui. | Diadopsi apa adanya dan dirinci (Bagian 8). Bukan RFC 8785 (JCS), karena urutan key tetap, bukan leksikografis. **Perubahan apa pun membatalkan semua signature lama.** |
| **CS-03** | Fingerprint dihitung dari "DER SPKI". Req CR-09: klien memakai `exportKey("spki")` atas `CryptoKey` hasil impor. Req FR-03.04 / Arch §7.3: server memakai DER dari PEM yang di-parse, lalu menolak bila re-ekspor `node:crypto` tidak identik. Tidak ada aturan simetris di klien. Bila ada SPKI non-kanonis yang diterima impor Web Crypto tetapi byte re-ekspornya berbeda dari input, fingerprint klien dan server dapat berbeda untuk PEM yang sama. | Tidak dinyatakan di Ov/Req/Arch. | **[REK] CS-03:** klien HARUS menolak (ERR-02 / ERR-11 sesuai sumber kunci) public key yang DER input-nya ≠ 91 byte **atau** yang byte hasil `exportKey("spki")` ≠ byte DER input. Dengan aturan ini fingerprint klien = fingerprint server untuk setiap kunci yang diterima. Ini penegakan kanonikalitas, bukan perubahan keputusan; perlu konfirmasi (OA-12). |
| **CS-04** | Ov §6.6 menyebut `documentHash` berupa objek (`algorithm`, `encoding`, `value`) pada JSON, dan string hex pada payload. Urutan key `signatureAlgorithm`/`hashAlgorithm` di contoh JSON berlawanan dengan urutan payload Ov §6.3. | Konsisten (K-07 Arch). | Bukan konflik. Urutan berkas JSON tidak relevan; urutan payload ditetapkan Bagian 8. Builder payload **DILARANG** membaca urutan key dari objek JSON/properti objek. |
| **CS-05** | Req CR-22 ("hanya Web Crypto untuk SHA-256/ECDSA") vs Req FR-03.03/03.04 (server menghitung SHA-256 dan mem-parse SPKI). | Arch K-08/OA-09: CR-22 berlaku untuk operasi dokumen di klien; server memakai `node:crypto` bawaan **hanya** memvalidasi data publik. Perlu konfirmasi. | Diikuti. Server **DILARANG** menandatangani atau memverifikasi signature (Bagian 2.4). |
| **CS-06** | Ov §5.2 menyatakan referensi key extractable dilepas "sejauh dapat dilakukan aplikasi", sementara Req FR-01.05 dan FR-04.12 mengharuskan material (Blob PEM dan `signingKey`) bertahan sampai unduhan/sesi berakhir. | Arch K-03/OA-03. | Diikuti: Blob PEM hidup hanya sampai diunduh atau "Hapus kunci"; `signingKey` non-extractable hidup selama sesi (Bagian 4.4). |
| **CS-07** | Req dan Arch merujuk "Ov §2.5" dan "aturan 10 tugas" yang tidak ada di Ov (K-04). | Hanya traceability. | Tidak berdampak; tidak dirujuk di sini. |
| **CS-08** | Katalog ERR-01…ERR-25 tidak memiliki kode untuk HTTP 415 dan rute tak dikenal (K-05). | Hanya API backend. | Di luar kripto klien; tidak ditambahkan di sini. |
| **CS-09** | Ov §6.4 melarang mengasumsikan DER; Req CR-14 menyatakan "tidak ada normalisasi low-S". ECDSA bersifat *malleable*: `(r, n−s)` juga valid. | Konsisten; hanya perlu dinyatakan sebagai keterbatasan. | Terbukti pada VEC-02 (Bagian 14.3): signature uji berbentuk high-S dan varian `(r, n−s)` tetap terverifikasi `true`. Signature **DILARANG** dipakai sebagai pengenal unik atau bukti keaslian tersendiri (Bagian 16). |

Tidak ditemukan konflik pada pilihan algoritma, kurva, format kunci, format signature, atau daftar delapan field payload antara Ov, Req, dan Arch.

---

## 2. Cryptographic Overview

### 2.1 Alur umum

```mermaid
flowchart LR
    subgraph K["Pembuatan kunci"]
        G["generateKey ECDSA P-256"] --> E1["export PKCS#8 dan SPKI"]
        E1 --> FP["fingerprint = SHA-256 atas DER SPKI"]
        E1 --> R["re-import PKCS#8 non-extractable"]
    end
    subgraph S["Penandatanganan"]
        D["byte dokumen"] --> H1["documentHash = SHA-256 hex"]
        H1 --> P["canonical payload 8 field"]
        FP --> P
        T["timestamp jam browser, nama tampilan"] --> P
        P --> SG["sign: ECDSA dengan SHA-256 internal atas byte payload"]
        R --> SG
        SG --> SIG["signature 64 byte r dan s"]
        SIG --> J["detached signature JSON"]
    end
    subgraph V["Verifikasi"]
        D2["byte dokumen diterima"] --> H2["hash hitung ulang"]
        J --> M["validasi skema dan nilai"]
        M --> PP["rekonstruksi payload"]
        H2 --> PP
        PP --> VF["verify: ECDSA"]
        J --> VF
        VF --> ST["status diturunkan dari 4 pemeriksaan"]
    end
```

### 2.2 Komponen dan algoritma

| Komponen | Pilihan | Sumber |
|---|---|---|
| Hash | SHA-256 (FIPS 180-4), digest 32 byte | [PRJ] Ov §6.1 |
| Tanda tangan | ECDSA (FIPS 186-5), digest SHA-256 | [PRJ] Ov §6.2 |
| Kurva | NIST P-256 = `secp256r1` = `prime256v1` | [PRJ] Ov §4 |
| Mesin | Web Crypto API `SubtleCrypto` di browser | [PRJ] Ov §4; [STD] W3C |
| Format private key | PEM `PRIVATE KEY`, PKCS#8 | [PRJ] Ov §6.5 |
| Format public key | PEM `PUBLIC KEY`, SubjectPublicKeyInfo | [PRJ] Ov §6.5 |
| Format signature | IEEE P1363 `r‖s` 64 byte → Base64url tanpa padding | [PRJ] Ov §6.4; Req A-02 |
| Payload ditandatangani | Canonical payload 8 field | [PRJ] Ov §6.3 |
| Penanda identitas teknis kunci | Fingerprint SHA-256 atas DER SPKI | [PRJ] Ov §6.5 |
| Detached signature | JSON `formatVersion` "1.0" | [PRJ] Ov §6.6 |

### 2.3 Dua lapis hash (disengaja)

1. SHA-256 **dokumen** dihitung dengan `digest()` dan ditanam sebagai string hex di payload.
2. `sign()`/`verify()` dengan parameter `hash: "SHA-256"` menghitung SHA-256 atas **byte payload** secara internal.

Ini bukan double hashing yang tidak disengaja. Yang dilarang adalah memberikan digest (32 byte atau hex-nya) sebagai `data` ke `sign()`/`verify()` sebagai pengganti payload (CR-10). VEC-02 menunjukkan bahwa `verify()` atas hash dokumen mentah menghasilkan `false`.

### 2.4 Batas tanggung jawab frontend dan backend

| Operasi | Frontend | Backend |
|---|---|---|
| Generate/impor/ekspor kunci | Ya | **Tidak pernah** |
| SHA-256 dokumen | Ya | **Tidak pernah** |
| Payload, sign, verify, signature JSON | Ya | **Tidak pernah** |
| Fingerprint dari kunci pengguna | Ya | Tidak untuk operasi dokumen |
| Validasi SPKI dan hitung ulang fingerprint kunci yang dipublikasikan | Pemeriksaan ulang klien (FR-03.11) | Ya, `node:crypto` hanya memvalidasi data publik (CS-05) |
| Penyimpanan | Tidak ada persisten | Hanya `public_keys` (data publik) |
| Penerimaan private key, dokumen, signature JSON | — | **Dilarang**; body memuat `PRIVATE KEY` ditolak 400 |

Tidak ada endpoint signing atau verification.

---

## 3. Cryptographic Standards and Parameters

### 3.1 SHA-256

| Parameter | Nilai | Sumber |
|---|---|---|
| Standar | FIPS 180-4, SHA-256 | [STD] |
| Ukuran blok / output | 512 bit / 256 bit (32 byte) | [STD] |
| Fungsi API | `crypto.subtle.digest("SHA-256", bytes)` → `ArrayBuffer` 32 byte | [STD] W3C; [PRJ] Ov §6.1 |
| Representasi tampil dan data | hex lowercase, 64 karakter, tanpa pemisah | [PRJ] Ov §6.1; Req A-03 |
| Pemakaian | hash dokumen; fingerprint kunci | [PRJ] |

### 3.2 ECDSA

| Parameter | Nilai | Sumber |
|---|---|---|
| Standar | FIPS 186-5 (DSS) | [STD] |
| Objek algoritma `generateKey`/`importKey` | `{ name: "ECDSA", namedCurve: "P-256" }` | [STD] W3C |
| Objek algoritma `sign`/`verify` | `{ name: "ECDSA", hash: "SHA-256" }` (juga sah `hash: { name: "SHA-256" }`) | [STD] W3C |
| Usage private key | `["sign"]` | [STD] |
| Usage public key | `["verify"]` | [STD] |
| Nonce `k` | Dibuat implementasi Web Crypto; aplikasi DILARANG membuat nonce dan memakai `Math.random()` | [PRJ] Ov §6.2; [STD] |
| Determinisme | Signature **tidak deterministik** ([UJI] dua `sign()` atas payload sama menghasilkan byte berbeda, keduanya valid) | [PRJ] CR-16 |

### 3.3 Kurva NIST P-256 (`secp256r1`)

| Parameter | Nilai | Sumber |
|---|---|---|
| Nama | P-256 (NIST) = `secp256r1` (SECG) = `prime256v1` (OpenSSL) | [STD] SP 800-186 |
| OID | `1.2.840.10045.3.1.7` | [STD] |
| Orde grup `n` | `FFFFFFFF00000000FFFFFFFFFFFFFFFFBCE6FAADA7179E84F3B9CAC2FC632551` | [STD] SP 800-186 |
| Ukuran skalar | 32 byte | [STD] |
| Ukuran signature P1363 | 64 byte (`r` 32 + `s` 32) | [STD] W3C; [PRJ] Ov §6.4 |
| Ukuran SPKI kunci tak terkompresi | 91 byte | [UJI] (VEC-01); konsisten Req FR-01.01 |
| Prefiks DER SPKI P-256 | `3059301306072a8648ce3d020106082a8648ce3d030107034200` + titik 65 byte (`04‖X‖Y`) | [UJI] VEC-01 |

Kurva lain (P-384, P-521, Ed25519) dan algoritma lain (RSA) **HARUS ditolak** pada semua titik masuk (CR-04, NFR-SEC-09). [UJI]: impor PKCS#8 maupun SPKI P-384 sebagai `namedCurve: "P-256"` gagal dengan `DataError`.

### 3.4 Web Crypto API (`SubtleCrypto`)

| Metode | Pemakaian proyek | Catatan [STD] |
|---|---|---|
| `generateKey` | Sekali per pasangan kunci, `extractable=true` | Public key selalu extractable [UJI] |
| `exportKey("pkcs8")` | Private key → DER | Hanya bila `extractable=true`; kunci non-extractable ditolak |
| `exportKey("spki")` | Public key → DER; juga dipakai kanonikalisasi fingerprint | — |
| `importKey("pkcs8")` | Re-import `extractable=false`, `["sign"]`; impor kunci pengguna | Hanya PKCS#8 |
| `importKey("spki")` | Impor public key `["verify"]`, `extractable=true` | — |
| `digest` | SHA-256 dokumen, DER SPKI, (opsional) payload untuk inspeksi | — |
| `sign` | ECDSA atas byte payload → 64 byte | Format P1363 |
| `verify` | ECDSA → boolean | Eksepsi hanya untuk kesalahan operasi (mis. kunci/usage salah) |

Persyaratan lingkungan: **secure context** (HTTPS, atau `localhost` saat pengembangan). `crypto.subtle` tidak tersedia di konteks tak aman → ERR-18. Format PEM **tidak** disediakan Web Crypto; implementasi membungkus/membuka DER ↔ PEM sendiri (Bagian 15.3).

### 3.5 Standar format

| Format | Standar | Ketentuan proyek |
|---|---|---|
| PEM | RFC 7468 | Label tepat `PRIVATE KEY` / `PUBLIC KEY`; base64 standar berpadding; 64 kolom; LF; newline akhir (CR-08) |
| PKCS#8 | RFC 5958 (`OneAsymmetricKey`) | `PrivateKeyInfo` tak terenkripsi, algoritma EC, kurva P-256. Label `ENCRYPTED PRIVATE KEY` ditolak |
| SPKI EC | RFC 5480 | OID `id-ecPublicKey` + parameter `prime256v1`, titik tak terkompresi |
| Base64url | RFC 4648 §5 | Tanpa padding; decoder ketat (Bagian 15.2) |
| Signature ECDSA | IEEE P1363 `r‖s` | Tanpa konversi DER |
| JSON | RFC 8259 | UTF-8 |

[UJI] kompatibilitas: PKCS#8 P-256 buatan OpenSSL (`openssl genpkey -algorithm EC -pkeyopt ec_paramgen_curve:P-256`) berhasil diimpor; format SEC1 (`BEGIN EC PRIVATE KEY`, hasil `openssl ecparam -genkey`) ditolak `DataError` oleh Web Crypto dan harus ditolak sebagai ERR-01 sebelum/atau sesudahnya (label salah ditolak lebih dulu).

---

## 4. Key Pair Generation

### 4.1 Prosedur normatif (SP-KEY)

| ID | Aturan | Sumber |
|---|---|---|
| SP-KEY-01 | Periksa `window.isSecureContext`, `crypto.subtle`, dan probe `generateKey` P-256; gagal → ERR-18 dan seluruh fitur kripto nonaktif | [PRJ] NFR-SEC-02 |
| SP-KEY-02 | `generateKey({name:"ECDSA",namedCurve:"P-256"}, true, ["sign","verify"])` | [PRJ] CR-05 |
| SP-KEY-03 | `exportKey("pkcs8", privateKey)` → DER (138 byte [UJI]) → PEM `PRIVATE KEY` → langsung dibungkus `Blob` (`application/x-pem-file`); string/buffer perantara tidak disimpan di state | [PRJ] FR-01.02, Arch §8.A |
| SP-KEY-04 | `exportKey("spki", publicKey)` → DER 91 byte → PEM `PUBLIC KEY` | [PRJ] FR-01.03 |
| SP-KEY-05 | Fingerprint = `hex(SHA-256(DER SPKI))` (Bagian 9) | [PRJ] FR-01.04 |
| SP-KEY-06 | **Re-import** DER PKCS#8 sebagai `{ECDSA,P-256}`, `extractable=false`, usages `["sign"]` → `signingKey` | [PRJ] FR-02.03, CR-20 |
| SP-KEY-07 | Referensi ke pasangan kunci extractable awal hanya berupa variabel lokal fungsi; DILARANG masuk state, konteks, closure berumur panjang | [PRJ] FR-02.03 |
| SP-KEY-08 | Sesi menyimpan: `signingKey`, `publicKeyPem`, `publicKeyFingerprint`, `privateKeyBlob`, `privateKeyDownloaded` (Arch §6.4) | [PRJ] |

### 4.2 Pseudocode

```
function generateKeyMaterial():
    assertCryptoSupported()                                   # SP-KEY-01
    pair   := subtle.generateKey({ECDSA,P-256}, extractable=true, [sign,verify])
    pkcs8  := subtle.exportKey("pkcs8", pair.privateKey)       # bytes DER
    spki   := subtle.exportKey("spki",  pair.publicKey)        # 91 byte
    assert length(spki) == 91
    privateBlob := Blob(derToPem("PRIVATE KEY", pkcs8), "application/x-pem-file")
    publicPem   := derToPem("PUBLIC KEY", spki)
    fingerprint := hex(subtle.digest("SHA-256", spki))
    signingKey  := subtle.importKey("pkcs8", pkcs8, {ECDSA,P-256}, extractable=false, [sign])
    zero-out TIDAK DIJANJIKAN; hanya lepas referensi (Bagian 4.4)
    return { signingKey, publicKeyPem, fingerprint, privateBlob }
```

### 4.3 Format ekspor dan impor

| Material | DER | PEM | Validasi impor |
|---|---|---|---|
| Private key | PKCS#8 `PrivateKeyInfo` (138 byte pada pembangkitan Web Crypto [UJI]; OpenSSL dapat menghasilkan panjang berbeda tetapi tetap sah) | `-----BEGIN PRIVATE KEY-----` | Tepat satu blok; label tepat; ≤ 4.096 byte berkas; `importKey("pkcs8")` sukses dengan P-256. Label lain / kurva lain / PEM rusak → ERR-01 |
| Public key | SPKI 91 byte | `-----BEGIN PUBLIC KEY-----` | Tepat satu blok; label tepat; DER 91 byte; `importKey("spki")` sukses; re-ekspor identik (CS-03). Selain itu → ERR-02 (kunci pilihan) atau ERR-11 (tertanam) |

**Impor private key (FR-02.04)** tidak menurunkan public key (kunci non-extractable tidak dapat diekspor). Public key pasangan diberikan terpisah melalui PEM (Ov §5.3 memang mensyaratkan keduanya). Pasangan yang tidak cocok terdeteksi pada verifikasi mandiri saat signing (Bagian 6.4, ERR-03).

### 4.4 Ketentuan keamanan private key

| ID | Ketentuan | Verifikasi |
|---|---|---|
| SP-PK-01 | Private key (PEM/DER/JWK/turunan) **DILARANG** muncul di URL, header, body, WebSocket, `console`, pesan error, telemetri, atau DOM | TC-PK-01, TC-PK-06, TC-PK-07 |
| SP-PK-02 | **DILARANG** disimpan di `localStorage`, `sessionStorage`, IndexedDB, cookie, Cache Storage, DB server | TC-PK-02 |
| SP-PK-03 | `signingKey` HARUS `extractable === false`, usages `["sign"]`. `exportKey` atasnya HARUS ditolak ([UJI]: ditolak; nama `DOMException` per standar `InvalidAccessError`, Node dapat melaporkan nama berbeda; uji **penolakan**, bukan string nama) | TC-PK-03 |
| SP-PK-04 | PEM private key tidak dirender; hanya unduhan lokal (`Blob` + object URL, URL dicabut) | FR-02.06, FR-01.05 |
| SP-PK-05 | Blob PEM bertahan hanya sampai unduhan pertama atau aksi "Hapus kunci"; `signingKey` sampai reload atau "Hapus kunci"; tidak dipulihkan setelah reload | FR-02.07, FR-02.08, CS-06 |
| SP-PK-06 | UI wajib menampilkan dua peringatan sebelum unduhan: kehilangan kunci tidak dapat dipulihkan; jangan bagikan | FR-01.07 |
| SP-PK-07 | UI dan dokumentasi **DILARANG** mengklaim *secure memory erasure*; aplikasi hanya meminimalkan masa hidup dan paparan | FR-02.09 |

**Batas jujur non-extractable:** mencegah JavaScript *membaca* byte kunci; tidak mencegah kode berbahaya di halaman yang sama memanggil `sign()` selama sesi (Arch §12.3). Perangkat terinfeksi tetap berisiko.

---

## 5. Document Hashing

### 5.1 Aturan normatif (SP-HASH)

| ID | Aturan | Sumber |
|---|---|---|
| SP-HASH-01 | Input hash dokumen adalah **byte asli berkas** (`File.arrayBuffer()`), tanpa dekode teks, normalisasi newline, trimming, konversi encoding, kompresi, atau parsing isi | [PRJ] FR-04.02, CR-02, NFR-INT-01 |
| SP-HASH-02 | Fungsi: `crypto.subtle.digest("SHA-256", bytes)`; keluaran 32 byte | [PRJ] Ov §6.1 |
| SP-HASH-03 | Representasi: `hex()` lowercase 64 karakter, tanpa awalan `0x`, tanpa spasi/pemisah | [PRJ] Req A-03 |
| SP-HASH-04 | Berkas kosong (0 byte) **ditolak sebelum hashing** (ERR-09), walaupun SHA-256 string kosong terdefinisi | [PRJ] FR-04.01 |
| SP-HASH-05 | Nama berkas, MIME type, dan metadata sistem **tidak** masuk hash | [PRJ] BR-17 |
| SP-HASH-06 | Dokumen **DILARANG** dibaca via `FileReader.readAsText`, `TextDecoder`, atau jalur yang mengubah byte; **DILARANG** dirender/pratinjau | [PRJ] NFR-SEC-14, Arch §6.6 |
| SP-HASH-07 | Dokumen tidak dikirim ke jaringan | [PRJ] FR-04.10 |

### 5.2 Determinisme

SHA-256 adalah fungsi murni atas byte. Dokumen yang sama byte-per-byte menghasilkan hash yang sama pada browser, OS, dan alat apa pun (`sha256sum`, OpenSSL, Node). Perubahan satu byte menghasilkan digest berbeda dengan probabilitas sangat tinggi (efek avalanche, CR-03; didemonstrasikan VEC-03).

Hal-hal yang **mengubah hash walaupun tampilan dokumen sama**: perbedaan newline (CRLF vs LF), BOM, metadata internal PDF/DOCX, ulang-simpan. Ini sifat yang diharapkan (Ov §13). [UJI] `a\nb\n` dan `a\r\nb\r\n` menghasilkan hash berbeda (VEC-03).

### 5.3 Pseudocode

```
function hashDocument(file):
    validateDocument(file)                         # ekstensi, 1..10485760 byte, bukan kosong
    bytes := await file.arrayBuffer()              # gagal -> ERR-22
    digest := await subtle.digest("SHA-256", bytes)
    assert length(digest) == 32
    return hex(digest)                             # ^[0-9a-f]{64}$
```

Hashing awalnya di main thread; bila Long Task > 200 ms pada dokumen 10 MB (NFR-PER-03), pindahkan ke Web Worker tanpa mengubah antarmuka `sha256Hex(bytes)` (OA-08). Hasil hash identik di kedua mode.

---

## 6. Digital Signing Process

### 6.1 Masukan, keluaran, prasyarat

| Masukan | Aturan |
|---|---|
| Dokumen | Satu berkas sah (Bagian 5) |
| `signingKey` | `CryptoKey` private ECDSA P-256 non-extractable, usage `sign` |
| `publicKeyPem` | PEM SPKI P-256 pasangan kunci (sesi atau berkas) |
| `signerDisplayName` | Bagian 7.4 (DR-05) |
| Keluaran | `documentHash`, `fingerprint`, `timestamp`, payload kanonis (teks + byte), signature 64 byte, detached signature JSON, `InspectionData` |

### 6.2 Langkah normatif (SP-SIGN)

| # | Langkah | Gagal → |
|---|---|---|
| 1 | Validasi **semua** input sebelum panggilan `subtle.*` apa pun: berkas, nama, public key (struktur, 91 byte), keberadaan kunci | ERR-07/08/09/10/23/02/01 |
| 2 | `bytes := file.arrayBuffer()` | ERR-22 |
| 3 | `documentHash := hex(digest(SHA-256, bytes))` | ERR-19 |
| 4 | Impor public key `["verify"]`, `extractable=true`; `der := exportKey("spki")`; periksa `der == DER input` dan panjang 91 (CS-03); `fingerprint := hex(digest(SHA-256, der))` | ERR-02 |
| 5 | `timestamp := new Date().toISOString()` | — |
| 6 | Bangun payload kanonis (Bagian 8): `{text, bytes}` dari delapan field | — |
| 7 | `signature := sign({ECDSA, hash:"SHA-256"}, signingKey, payload.bytes)` → tepat 64 byte | ERR-19 |
| 8 | **Verifikasi mandiri:** `verify({ECDSA,SHA-256}, publicKey, signature, payload.bytes)` harus `true` | ERR-03 dan **tanpa unduhan** |
| 9 | `signatureB64u := b64u(signature)` → 86 karakter | — |
| 10 | Susun detached signature JSON (Bagian 7) dan `InspectionData` | — |
| 11 | Tawarkan unduhan `<nama-tanpa-ekstensi>.sig.json` via Blob lokal | — |

### 6.3 Pseudocode

```
function signDocument(bytes, signingKey, publicKeyPem, displayName):
    name  := normalizeDisplayName(displayName)               # trim, NFC; validasi 7.4
    pubDer, pubKey := importPublicKeyCanonical(publicKeyPem) # CS-03
    docHash     := hex(digest(SHA-256, bytes))
    fingerprint := hex(digest(SHA-256, pubDer))
    ts          := new Date().toISOString()
    payload     := buildCanonicalPayload({
                      formatVersion:"1.0", documentHash:docHash,
                      hashAlgorithm:"SHA-256", signatureAlgorithm:"ECDSA",
                      curve:"P-256", timestamp:ts,
                      signerDisplayName:name, publicKeyFingerprint:fingerprint })
    sig := sign({ECDSA, hash:"SHA-256"}, signingKey, payload.bytes)   # BUKAN digest dokumen
    assert length(sig) == 64
    if not verify({ECDSA, hash:"SHA-256"}, pubKey, sig, payload.bytes): raise ERR-03
    return { json: buildSignatureJson(docHash, ts, name, fingerprint, publicKeyPem, b64u(sig)),
             payload, sig }
```

### 6.4 Verifikasi mandiri pasca-signing

Pasangan private/public key yang tidak cocok tidak dapat dideteksi dari `CryptoKey` private non-extractable. Karena itu signature yang baru dibuat **HARUS** diverifikasi dengan public key yang diberikan sebelum diserahkan (Req A-16, FR-04.09, CR-19). Hasil `false` → ERR-03 `KEY_PAIR_MISMATCH`; tidak ada berkas signature ditawarkan.

### 6.5 Signature: format dan encoding

| Aspek | Ketentuan |
|---|---|
| Keluaran `sign()` | `ArrayBuffer` 64 byte = `r‖s`, masing-masing 32 byte big-endian, zero-padded [STD W3C] ([UJI] 64 byte) |
| Bukan DER | Tidak ada `SEQUENCE{INTEGER r, INTEGER s}`. Konversi DER **DILARANG** kecuali untuk interoperabilitas eksternal yang dilakukan di luar aplikasi |
| Encoding berkas | Base64url RFC 4648 §5, tanpa padding `=` → tepat **86 karakter** |
| Karakter terakhir kanonis | Karena 512 bit data = 85 karakter penuh + 2 bit data pada karakter ke-86 (4 bit pengisi harus nol), karakter ke-86 ∈ **`{A, Q, g, w}`**. Selainnya = bit sisa non-nol → ditolak (CR-23, ERR-05). [UJI] decoder longgar menerima `…B` dan menghasilkan 64 byte yang identik dengan `…A`; ini alasan decoder ketat wajib |
| Pemisahan `r`, `s` | `r = bytes[0..32)`, `s = bytes[32..64)`, hex 64 karakter masing-masing, nol di depan dipertahankan (FR-07.07) |
| Normalisasi low-S | **Tidak ada** (CR-14) |
| Perbandingan antar-eksekusi | DILARANG (CR-16); uji dengan `verify` |

### 6.6 Bagaimana hash dokumen terikat pada signature

1. `documentHash` (hex 64) adalah field ke-2 payload. Payload dihash internal oleh ECDSA dan ditandatangani; menukar satu nilai hash mengubah payload dan membatalkan signature.
2. Bukti kriptografis bahwa signature tertuju pada dokumen tertentu = signature terverifikasi atas payload yang memuat **hash hasil hitung ulang** dokumen yang diterima (Opsi A, Bagian 10.4).
3. Field `publicKeyFingerprint`, `timestamp`, `signerDisplayName`, algoritma, kurva, dan versi ikut terikat; mengubahnya membatalkan signature (TC-CS-VER-06).
4. Yang **tidak** terikat: field di luar delapan field payload (Bagian 7.6) — `publicKeyPem`, label `encoding`/`format`, `documentHash.algorithm`/`encoding`. Perlindungannya melalui validasi ketat dan pencocokan fingerprint, bukan signature.

---

## 7. Signature File Specification

### 7.1 Ringkasan

Detached signature adalah berkas JSON UTF-8 `<nama-dokumen-tanpa-ekstensi>.sig.json`, MIME `application/json`, maksimum 65.536 byte [PRJ]. Berkas **tidak** memuat private key, isi dokumen, atau nama berkas dokumen (FR-05.07).

### 7.2 Skema `formatVersion` "1.0" (DR-04)

| Path | Tipe | Aturan nilai | Wajib | Masuk payload |
|---|---|---|---|---|
| `formatVersion` | string | tepat `"1.0"` | ya | ya |
| `documentHash` | object | tepat tiga key di bawah | ya | — |
| `documentHash.algorithm` | string | tepat `"SHA-256"` (harus sama dengan `hashAlgorithm`) | ya | — |
| `documentHash.encoding` | string | tepat `"hex"` | ya | — |
| `documentHash.value` | string | `^[0-9a-f]{64}$` | ya | ya (sebagai `documentHash`, string) |
| `signatureAlgorithm` | string | tepat `"ECDSA"` | ya | ya |
| `hashAlgorithm` | string | tepat `"SHA-256"` | ya | ya |
| `curve` | string | tepat `"P-256"` | ya | ya |
| `timestamp` | string | Bagian 7.4 | ya | ya |
| `signer` | object | tepat tiga key di bawah | ya | — |
| `signer.displayName` | string | Bagian 7.4 | ya | ya (`signerDisplayName`) |
| `signer.publicKeyFingerprint` | string | `^[0-9a-f]{64}$` | ya | ya |
| `signer.publicKeyPem` | string | PEM SPKI P-256 tepat satu blok, ≤ 4.096 byte | ya | **tidak** |
| `signature` | object | tepat tiga key di bawah | ya | — |
| `signature.encoding` | string | tepat `"IEEE-P1363"` | ya | tidak |
| `signature.format` | string | tepat `"base64url"` | ya | tidak |
| `signature.value` | string | Base64url kanonis, 86 karakter, terdecode 64 byte | ya | tidak |

Aturan skema (**ketat**, tanpa koreksi diam-diam):

- Objek akar harus objek JSON (bukan array/primitif). Key duplikat dalam satu objek **DISARANKAN ditolak** [REK]: `JSON.parse` mengambil nilai terakhir tanpa memberi tahu, sehingga implementasi yang memakai parser berbeda dapat berbeda tafsir; bila deteksi tak praktis, dokumentasikan sebagai keterbatasan.
- **Field tak dikenal** pada versi 1.0 di level mana pun → FORMAT TIDAK DIDUKUNG (A-15, ERR-04).
- Field wajib hilang atau bertipe salah → FORMAT TIDAK DIDUKUNG.
- Urutan key dan whitespace JSON **tidak berpengaruh** pada validitas (FR-05.04): payload direkonstruksi dari nilai, bukan dari teks JSON.

### 7.3 Representasi nilai

| Nilai | Representasi |
|---|---|
| Hash dokumen | hex lowercase 64 |
| Fingerprint | hex lowercase 64 (tampilan UI boleh dikelompokkan; data tidak) |
| Public key | PEM SPKI (CR-08), `\n` sebagai LF di dalam string JSON (`\n` ter-escape) |
| Signature | Base64url tanpa padding 86 karakter |
| Timestamp | ISO 8601 UTC dengan milidetik dan `Z` |

### 7.4 Aturan validasi nilai (DR-05)

| Data | Aturan | Pelanggaran |
|---|---|---|
| Hash, fingerprint | `^[0-9a-f]{64}$` (huruf besar **ditolak**, tidak dinormalkan) | ERR-11 |
| `timestamp` | Regex `^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$` **dan** `new Date(ts).toISOString() === ts` (menolak mis. `2026-02-30`, tanpa milidetik, zona selain Z) | ERR-11 |
| `displayName` (signing) | `trim()` → `normalize("NFC")` → panjang 1–64 **code point** (hitung dengan iterasi code point, bukan `.length`) → tanpa karakter kontrol Unicode Cc (termasuk U+007F dan U+0080–U+009F) dan tanpa pemisah baris/paragraf Zl (U+2028) dan Zp (U+2029). SEBAIKNYA juga tolak surrogate tunggal (*lone surrogate*; `String.prototype.isWellFormed` tersedia di ES2024, atau periksa manual) [REK] | ERR-23 |
| `displayName` (verifikasi) | Aturan panjang dan karakter yang sama; verifikator **tidak** menormalkan NFC dan **tidak** mensyaratkan bentuk NFC (A-06) | ERR-11 |
| `signature.value` | `^[A-Za-z0-9_-]{86}$`, bit sisa nol, 64 byte | ERR-05 |
| Berkas signature | UTF-8 ketat (`TextDecoder` `fatal:true`); ≤ 65.536 byte; tanpa BOM yang tak ditangani [REK] | FORMAT / ERR-22 |
| `publicKeyPem` | Bagian 3.5, 4.3 | ERR-11 (tertanam) |

Mengapa kontrol/Zl/Zp dilarang pada nama: `JSON.stringify` **tidak** meng-escape U+007F maupun U+2028/U+2029 ([UJI]: keluaran mentah); melarangnya pada validasi menghilangkan perbedaan antar-serializer pada kasus tersebut.

### 7.5 Contoh JSON valid (VEC-05)

Seluruh nilai di bawah dihasilkan dan diverifikasi sebenarnya (Bagian 14). Kunci adalah kunci uji **HANYA UNTUK UJI**.

```json
{
  "formatVersion": "1.0",
  "documentHash": {
    "algorithm": "SHA-256",
    "encoding": "hex",
    "value": "e83421d09097ceda4cb574a9601f5fd49c1162bfc588cc1b59812292342a071d"
  },
  "signatureAlgorithm": "ECDSA",
  "hashAlgorithm": "SHA-256",
  "curve": "P-256",
  "timestamp": "2026-12-11T10:00:00.000Z",
  "signer": {
    "displayName": "Alice",
    "publicKeyFingerprint": "7e4ad5a8beb683eceade0e4b4d596a3f2bb4e200119de4b538cdd5c00daa93e4",
    "publicKeyPem": "-----BEGIN PUBLIC KEY-----\nMFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEHohUHC8B/wMoeCApfPijkSJ8nXp6\nOpbhPoZmhUrcM/csGM4UzGLWj8myl2wZH2LQnF9610XzaJw3oV4xkVeEzQ==\n-----END PUBLIC KEY-----\n"
  },
  "signature": {
    "encoding": "IEEE-P1363",
    "format": "base64url",
    "value": "o6CDcVlyoW6QYUmpXK0I3xNm_L-NOHqpM4YZ97AW0iyyno79REBFWTna8-EbxW1DyXhLZcQyDKTlBcpgOHQBiA"
  }
}
```

### 7.6 Field di luar payload

| Field | Tidak dilindungi signature | Kompensasi |
|---|---|---|
| `signer.publicKeyPem` | ya | Fingerprint dihitung dari kunci aktual dan dicocokkan ke `signer.publicKeyFingerprint` (terikat payload) |
| `signature.encoding`, `signature.format` | ya | Allowlist tepat satu nilai |
| `documentHash.algorithm`, `documentHash.encoding` | ya | Allowlist; `algorithm` harus = `hashAlgorithm` |

### 7.7 Versi dan kompatibilitas

| Ketentuan | Isi |
|---|---|
| Penanda versi | `formatVersion`, string `"1.0"`, juga field payload sehingga tidak dapat diubah tanpa membatalkan signature |
| Perilaku verifikator v1.0 | Versi ≠ `"1.0"` → FORMAT TIDAK DIDUKUNG (ERR-04); **tanpa** upaya baca sebagian atau "best effort" |
| Perubahan yang **mewajibkan** versi baru | penambahan/penghapusan/penggantian urutan field payload; perubahan aturan serialisasi; perubahan encoding hash/signature; perubahan algoritma/kurva; perubahan aturan field JSON |
| Perubahan yang **tidak** mewajibkan versi baru | hanya dokumentasi dan pesan UI |
| Kompatibilitas mundur | Signature versi lama tetap dapat diverifikasi hanya oleh implementasi yang masih memuat aturan versi tersebut; v1.0 tidak berkewajiban membaca versi lain |
| Dampak CS-01/CS-02 | Perubahan sintaks serialisasi (OA-02) pasca-rilis membatalkan seluruh signature lama; karena itu keputusan **harus final sebelum implementasi crypto** |

---

## 8. Canonicalization Specification

### 8.1 Definisi

**Canonical payload** adalah rangkaian byte yang menjadi argumen `data` pada `sign()` dan `verify()`. Ia diperoleh dari delapan field dengan urutan tetap, diserialisasi sebagai JSON ringkas, lalu di-encode UTF-8 tanpa BOM. Aturan ini adalah keputusan proyek (Req A-01 / CS-02), bukan standar kanonikalisasi eksternal.

### 8.2 Urutan dan nilai field (CR-11…13)

| # | Key (persis) | Tipe di payload | Nilai |
|---|---|---|---|
| 1 | `formatVersion` | string | `"1.0"` |
| 2 | `documentHash` | **string** hex | `^[0-9a-f]{64}$` (bukan objek) |
| 3 | `hashAlgorithm` | string | `"SHA-256"` |
| 4 | `signatureAlgorithm` | string | `"ECDSA"` |
| 5 | `curve` | string | `"P-256"` |
| 6 | `timestamp` | string | ISO 8601 UTC Bagian 7.4 |
| 7 | `signerDisplayName` | string | Bagian 7.4 |
| 8 | `publicKeyFingerprint` | string | `^[0-9a-f]{64}$` |

Tidak ada field ke-9. `publicKeyPem`, nama berkas, `signature` **DILARANG** masuk payload.

### 8.3 Aturan serialisasi (SP-CAN)

| ID | Aturan |
|---|---|
| SP-CAN-01 | Keluaran adalah **satu baris** JSON: `{` + tepat delapan pasangan `"key":value` dipisah `,` + `}`. **Tidak ada** spasi, tab, newline, atau karakter lain di luar string nilai |
| SP-CAN-02 | Setiap key ditulis literal persis seperti tabel 8.2, dalam tanda kutip ganda |
| SP-CAN-03 | Setiap nilai string diserialisasi dengan aturan string JSON standar (setara `JSON.stringify(value)`): `"` → `\"`, `\` → `\\`, kontrol U+0000–U+001F → `\b \f \n \r \t` atau `\u00xx` (hex huruf **kecil**), karakter lain (termasuk non-ASCII) ditulis **mentah** |
| SP-CAN-04 | Perakitan **eksplisit** dalam urutan 8.2; DILARANG memakai `JSON.stringify(objek)` yang bergantung pada urutan properti objek, atau iterasi atas objek JSON masukan |
| SP-CAN-05 | Encoding: UTF-8 tanpa BOM (`TextEncoder`), tidak ada normalisasi tambahan. Surrogate tunggal tidak boleh sampai ke tahap ini (ditolak di validasi nama); `TextEncoder` akan mengganti surrogate tunggal dengan U+FFFD secara diam-diam [STD WHATWG Encoding] |
| SP-CAN-06 | Tidak ada `\u` escape untuk karakter non-ASCII yang sah; tidak ada escape `/` |
| SP-CAN-07 | Tidak ada trailing newline |
| SP-CAN-08 | Panjang byte bergantung nama; untuk `signerDisplayName` ASCII 5 huruf pada VEC-04 = **333 byte** |
| SP-CAN-09 | Penanda: key `documentHash` dan `publicKeyFingerprint` pada payload bernilai **string**, bukan objek `{algorithm,encoding,value}` |

[UJI]: `JSON.stringify` (ES2019 *well-formed*) meng-escape surrogate tunggal sebagai `\udXXX` dan **tidak** meng-escape U+007F, U+2028, U+2029 (diamati: keluaran mentah). Perilaku ini **bukan** diandalkan karena validasi nama sudah menolak U+007F/Zl/Zp dan surrogate tunggal. Implementasi non-JS wajib mereproduksi aturan SP-CAN-03.

### 8.4 Kesamaan byte sign/verify

Satu fungsi pembangun `buildCanonicalPayload(fields)` dipakai **oleh signing dan verifikasi** (Arch §8.6), menerima delapan nilai eksplisit dan mengembalikan `{text, bytes}`. Perbedaan Opsi A/B hanya pada **nilai** `documentHash` dan `publicKeyFingerprint` yang diberikan pemanggil.

Syarat byte identik:

| Sumber perbedaan | Pengendalian |
|---|---|
| Urutan key | Perakitan eksplisit (SP-CAN-04) |
| Whitespace | Tidak ada (SP-CAN-01) |
| Escape | Aturan tunggal (SP-CAN-03) |
| Case hex | Lowercase ketat; huruf besar ditolak |
| Normalisasi nama | Signing: trim+NFC; verifikasi: nilai apa adanya (A-06) |
| Encoding | UTF-8 tanpa BOM |
| Timestamp | Nilai string apa adanya dari JSON (sudah divalidasi round-trip); verifikator **DILARANG** membangun ulang dari `Date` |
| Tipe `documentHash` | String hex |

### 8.5 Contoh canonical payload (VEC-04)

Field masukan:

| Field | Nilai |
|---|---|
| `formatVersion` | `1.0` |
| `documentHash` | `e83421d09097ceda4cb574a9601f5fd49c1162bfc588cc1b59812292342a071d` |
| `hashAlgorithm` | `SHA-256` |
| `signatureAlgorithm` | `ECDSA` |
| `curve` | `P-256` |
| `timestamp` | `2026-12-11T10:00:00.000Z` |
| `signerDisplayName` | `Alice` |
| `publicKeyFingerprint` | `7e4ad5a8beb683eceade0e4b4d596a3f2bb4e200119de4b538cdd5c00daa93e4` |

Hasil serialisasi (satu baris, 333 byte UTF-8; SHA-256 atas byte ini = `736736df89acdcd297f958a2c94db7b243e1a8b8cff33bb09d774d259ce06bcd`, hanya untuk inspeksi FR-07.15):

```
{"formatVersion":"1.0","documentHash":"e83421d09097ceda4cb574a9601f5fd49c1162bfc588cc1b59812292342a071d","hashAlgorithm":"SHA-256","signatureAlgorithm":"ECDSA","curve":"P-256","timestamp":"2026-12-11T10:00:00.000Z","signerDisplayName":"Alice","publicKeyFingerprint":"7e4ad5a8beb683eceade0e4b4d596a3f2bb4e200119de4b538cdd5c00daa93e4"}
```

Delapan byte pertama dalam hex: `7b22666f726d6174...` (`{"format…`).

### 8.6 Contoh karakter khusus (VEC-04b)

`signerDisplayName` = `Alice "A" \ Ünï` (kutip ganda, backslash, huruf non-ASCII, setelah NFC). Payload (348 byte UTF-8; SHA-256 = `94f159faf146a6f0187a6f116a492696d3b03ef72bfb628a1835d101ebb7cb05`):

```
{"formatVersion":"1.0","documentHash":"e83421d09097ceda4cb574a9601f5fd49c1162bfc588cc1b59812292342a071d","hashAlgorithm":"SHA-256","signatureAlgorithm":"ECDSA","curve":"P-256","timestamp":"2026-12-11T10:00:00.000Z","signerDisplayName":"Alice \"A\" \\ Ünï","publicKeyFingerprint":"7e4ad5a8beb683eceade0e4b4d596a3f2bb4e200119de4b538cdd5c00daa93e4"}
```

Catatan: `Ü` dan `ï` ditulis mentah (masing-masing 2 byte UTF-8), `"` menjadi `\"`, `\` menjadi `\\`.

### 8.7 Pseudocode pembangun payload

```
function buildCanonicalPayload(f):                 # f memiliki 8 nilai eksplisit
    assert f.formatVersion == "1.0" and f.hashAlgorithm == "SHA-256"
    assert f.signatureAlgorithm == "ECDSA" and f.curve == "P-256"
    assert matches(f.documentHash, ^[0-9a-f]{64}$)
    assert matches(f.publicKeyFingerprint, ^[0-9a-f]{64}$)
    assert validTimestamp(f.timestamp) and validDisplayName(f.signerDisplayName)
    text := '{"formatVersion":'        + jsonString(f.formatVersion)
         + ',"documentHash":'          + jsonString(f.documentHash)
         + ',"hashAlgorithm":'         + jsonString(f.hashAlgorithm)
         + ',"signatureAlgorithm":'    + jsonString(f.signatureAlgorithm)
         + ',"curve":'                 + jsonString(f.curve)
         + ',"timestamp":'             + jsonString(f.timestamp)
         + ',"signerDisplayName":'     + jsonString(f.signerDisplayName)
         + ',"publicKeyFingerprint":'  + jsonString(f.publicKeyFingerprint) + '}'
    bytes := utf8Encode(text)                      # tanpa BOM
    return { text, bytes }
```

### 8.8 Kesalahan kanonikalisasi yang umum

| Kesalahan | Dampak | Pencegahan |
|---|---|---|
| Menandatangani `JSON.stringify(sigFile)` atau berkas `.sig.json` | Melanggar Ov §6.3; format JSON memengaruhi validitas | SP-CAN-04; TC-SIG-05 |
| Menyisipkan `publicKeyPem`/`signature` ke payload | Signature tidak dapat dibangun ulang | CR-13 |
| Urutan key mengikuti contoh JSON berkas (K-07) | Verifikasi gagal massal | Perakitan eksplisit |
| `documentHash` sebagai objek | Byte berbeda | SP-CAN-09 |
| Hex uppercase/NFD tanpa penanganan | Mismatch tak terduga | Validasi ketat |
| Mengandalkan `localeCompare`/sort | Urutan tidak tetap | Urutan literal |
| Menghitung ulang timestamp dari `Date` | Format berbeda | Pakai string JSON |

---

## 9. Public Key Fingerprint

### 9.1 Definisi (SP-FP)

| ID | Aturan | Sumber |
|---|---|---|
| SP-FP-01 | Fingerprint = `hex(SHA-256(DER SPKI))`, 64 karakter lowercase tanpa pemisah | [PRJ] Ov §6.5, CR-09, A-03 |
| SP-FP-02 | DER SPKI diambil dari `exportKey("spki")` atas `CryptoKey` hasil impor (public key diimpor `extractable=true` karena data publik) | [PRJ] CR-09 |
| SP-FP-03 | **[REK] CS-03:** DER yang diterima impor harus tepat 91 byte dan identik dengan byte hasil `exportKey("spki")`; selain itu ditolak. Dengan demikian fingerprint klien = server | CS-03 |
| SP-FP-04 | Fingerprint hanya dihitung dari **kunci aktual**, tidak pernah disalin dari JSON atau respons direktori sebagai kebenaran | [PRJ] FR-03.11, FR-06.08 |
| SP-FP-05 | Tampilan UI boleh dikelompokkan (mis. per 8 hex); data, perbandingan, dan payload tidak | [PRJ] Req A-03 |
| SP-FP-06 | Perbandingan dengan string hex lowercase, sama persis; tidak ada pemotongan | — |

Ekuivalensi independen [UJI]: `openssl pkey -pubin -in pub.pem -outform DER | sha256sum` menghasilkan nilai yang sama dengan fingerprint (VEC-01).

### 9.2 Fungsi fingerprint

| Fungsi | Penjelasan |
|---|---|
| Identitas **teknis** kunci | Penanda ringkas 256 bit yang unik secara praktis untuk satu kunci |
| Konsistensi | `signer.publicKeyFingerprint` terikat payload; tertanam `publicKeyPem` dan kunci pilihan pengguna diperiksa terhadapnya (pemeriksaan FINGERPRINT) |
| Kunci unik direktori | `UNIQUE(fingerprint)` pada `public_keys` |
| Pembanding lintas kanal | Pengguna mencocokkan fingerprint lewat kanal independen untuk membangun kepercayaan |
| **Bukan** | Bukan bukti identitas pemilik; bukan jaminan hukum; nama tampilan tetap self-asserted |

### 9.3 Pseudocode

```
function fingerprintOf(publicKeyPem):
    der := pemToDer("PUBLIC KEY", publicKeyPem)               # tepat satu blok
    key := subtle.importKey("spki", der, {ECDSA,P-256}, extractable=true, [verify])
    out := subtle.exportKey("spki", key)
    if length(out) != 91 or out != der: raise PUBLIC_KEY_INVALID     # CS-03
    return hex(subtle.digest("SHA-256", out))
```

---

## 10. Signature Verification Process

### 10.1 Prinsip

1. Verifikasi adalah **pipeline pemeriksaan independen**; status akhir **diturunkan** oleh fungsi murni `deriveStatus()` (NFR-INT-06). Tidak ada penetapan manual VALID.
2. Hash cocok saja **tidak pernah cukup** (BR-14). VALID mensyaratkan ECDSA `true`.
3. Parsing ketat; input tak sah ditolak, tidak diperbaiki.
4. Kegagalan satu pemeriksaan tidak menghentikan pemeriksaan independen lain agar semua alasan terlihat (FR-06.14).
5. Verifikasi tidak mendekripsi apa pun dan tidak memulihkan hash dari signature; ia hanya menjawab benar/salah untuk tuple `(public key, payload, signature)`.

### 10.2 Langkah normatif

| # | Langkah | Hasil jika gagal |
|---|---|---|
| 0 | Validasi kehadiran/batas dokumen (Bagian 5), berkas signature (≤ 65.536 byte, UTF-8 ketat), kunci pilihan | Error input **tanpa status** (ERR-07/08/09/10/22) |
| 1 | `JSON.parse` | **FORMAT TIDAK DIDUKUNG** (ERR-04) |
| 2 | Validasi skema DR-04 (Bagian 7.2): struktur, tipe, `formatVersion`, allowlist algoritma/kurva/encoding, field tak dikenal | **FORMAT TIDAK DIDUKUNG** (ERR-04) |
| 3 | Validasi nilai (Bagian 7.4) | METADATA gagal → **TIDAK VALID** (ERR-11, atau ERR-05 untuk signature) |
| 4 | Tentukan public key (Bagian 10.3), impor SPKI P-256 `["verify"]`, ekspor ulang, periksa CS-03, hitung fingerprint | Kunci pilihan tidak sah: ERR-02 **tanpa status**. Kunci tertanam tidak sah: **TIDAK VALID** (ERR-11) |
| 5 | `computedDocHash := hex(digest(SHA-256, docBytes))` | ERR-19 → TIDAK VALID |
| 6 | **HASH:** `computedDocHash == documentHash.value`? | gagal → ERR-06 |
| 7 | **FINGERPRINT:** `computedFingerprint == signer.publicKeyFingerprint`? | gagal → ERR-13 |
| 8 | Rekonstruksi payload (Bagian 10.4) | — |
| 9 | `verify({ECDSA,SHA-256}, publicKey, sig64, payload.bytes)` | `false` → ERR-14; eksepsi → ERR-19 (TIDAK VALID) |
| 10 | `deriveStatus(checks)` | — |

Pemeriksaan yang tidak dapat berjalan (signature rusak, kunci tak dapat diimpor) ditandai **tidak dijalankan**; ini tidak pernah dihitung sebagai lulus.

### 10.3 Penentuan public key

| Prioritas | Sumber | Label UI | Keadaan |
|---|---|---|---|
| 1 | Berkas PEM lokal pilihan pengguna | "Berkas lokal" | — |
| 1 | Hasil pencarian direktori | "Direktori" | Klien menghitung ulang fingerprint dari `publicKeyPem` hasil direktori; beda → ERR-24 dan kunci tidak dipakai (FR-03.11); tampilkan peringatan self-asserted |
| 2 | `signer.publicKeyPem` | "Tertanam dalam signature" | Tampilkan peringatan: kunci belum dikonfirmasi lewat kanal independen (FR-06.16) |

Hanya satu kunci dipakai per verifikasi. Kegagalan direktori (ERR-16) tidak menghalangi sumber lokal (FR-03.13).

### 10.4 Rekonstruksi payload

**Opsi A — normatif (Req A-04, Arch):**

```
payloadFields := {
    formatVersion        : meta.formatVersion,                  # "1.0"
    documentHash         : computedDocHash,                     # dari dokumen yang DITERIMA
    hashAlgorithm        : meta.hashAlgorithm,
    signatureAlgorithm   : meta.signatureAlgorithm,
    curve                : meta.curve,
    timestamp            : meta.timestamp,                      # string JSON apa adanya
    signerDisplayName    : meta.signer.displayName,             # apa adanya, tanpa NFC
    publicKeyFingerprint : computedFingerprint                  # dari kunci yang DIPAKAI
}
payload := buildCanonicalPayload(payloadFields)
```

**Opsi B — alternatif (belum dipilih):** `documentHash := meta.documentHash.value` dan `publicKeyFingerprint := meta.signer.publicKeyFingerprint`.

| Skenario | Opsi A: HASH | Opsi A: ECDSA | Opsi B: HASH | Opsi B: ECDSA | Status (A dan B) |
|---|---|---|---|---|---|
| 1 Normal | lulus | `true` | lulus | `true` | VALID |
| 2 Dokumen diubah | **gagal** | **`false`** | **gagal** | `true` | TIDAK VALID |
| 3a Kunci Charlie | lulus | **`false`** | lulus | `false` | TIDAK VALID (FINGERPRINT gagal) |
| 3b Signature `other.txt` | **gagal** | **`false`** | **gagal** | `false` | TIDAK VALID |

Opsi A memenuhi Ov §11 apa adanya ("ECDSA verification gagal" pada Skenario 2). Opsi B ECDSA tetap `true` pada Skenario 2 karena signature memang sah atas payload yang memuat hash asli. **Keduanya mengamankan keputusan akhir** karena HASH gagal. Lihat CS-01 dan OA-01.

### 10.5 `deriveStatus` (BR-10…BR-14, NFR-INT-06)

```
function deriveStatus(r):
    if r.schemaUnsupported:                                  return FORMAT_TIDAK_DIDUKUNG
    if r.metadata == lulus and r.hash == lulus
       and r.fingerprint == lulus and r.ecdsa == lulus:      return VALID
    return TIDAK_VALID
# error input (langkah 0, ERR-02 untuk kunci pilihan, ERR-12, ERR-16, ERR-18, ERR-22)
# tidak menghasilkan report sama sekali -> tidak ada status (BR-13)
```

Sifat yang harus dipenuhi (uji properti): untuk setiap kombinasi 3^4 hasil pemeriksaan, `VALID` ⇔ keempat `lulus`; tidak ada kombinasi dengan satu `gagal` atau `tidak dijalankan` yang menghasilkan VALID.

### 10.6 Interpretasi hasil

| Status | Makna kriptografis | Yang **tidak** dinyatakan |
|---|---|---|
| **VALID** | Byte dokumen yang diterima sama dengan yang dihash saat signing; signature ECDSA sah atas payload yang memuat hash itu; kunci yang dipakai memiliki fingerprint tertera; payload (nama, timestamp, algoritma) tidak berubah sejak ditandatangani | Identitas hukum pemilik kunci; kebenaran nama tampilan; waktu objektif; bahwa kunci tidak dicuri; bahwa isi dokumen benar/layak |
| **TIDAK VALID** | Setidaknya satu pemeriksaan gagal atau nilai tak sah | Penyebab niat jahat (bisa salah dokumen/kunci/korupsi) |
| **FORMAT TIDAK DIDUKUNG** | Berkas signature di luar skema/versi/algoritma v1.0 | Apa pun tentang dokumen |

Tanda tangan valid secara kriptografis ≠ penanda tangan terpercaya: VALID hanya membuktikan bahwa seseorang yang menguasai private key berfingerprint F menandatangani byte ini. Pengikatan F ke manusia tertentu **tidak** disediakan aplikasi (Bagian 16). UI wajib menampilkan pernyataan makna VALID (FR-06.15) dan, untuk kunci tertanam, peringatan FR-06.16.

### 10.7 Diagram urutan

```mermaid
sequenceDiagram
    autonumber
    actor Bob
    participant UI as UI / useVerification
    participant VF as crypto/verify
    participant SF as crypto/signatureFile
    participant WC as SubtleCrypto
    Bob->>UI: dokumen, signature JSON, sumber kunci
    UI->>VF: verifyDocument
    VF->>SF: parse dan validasi skema/nilai
    SF-->>VF: metadata, atau FORMAT TIDAK DIDUKUNG
    VF->>WC: importKey spki, exportKey spki, digest (fingerprint)
    WC-->>VF: fingerprint hitung
    VF->>WC: digest SHA-256 atas byte dokumen
    WC-->>VF: hash hitung
    VF->>VF: cek HASH dan FINGERPRINT
    VF->>VF: buildCanonicalPayload (Opsi A)
    VF->>WC: verify ECDSA SHA-256 atas byte payload
    WC-->>VF: true atau false
    VF->>VF: deriveStatus
    VF-->>UI: VerificationReport
    UI-->>Bob: status, per-pemeriksaan, inspeksi
```

---

## 11. Cryptographic Data Flow

### 11.1 Data yang boleh dan tidak boleh dikirim ke backend

| Data | Dikirim ke backend? | Alasan |
|---|---|---|
| `displayName`, `publicKeyPem`, `fingerprint`, `algorithm`, `curve` | **Boleh**, hanya pada publikasi eksplisit setelah konfirmasi | Data publik (FR-03.01/02) |
| `q`, `page`, `pageSize`, `fp`, `id` | Boleh (pencarian/pengambilan) | — |
| Private key (semua bentuk) | **DILARANG** | P2, FR-02.01 |
| Byte dokumen, nama berkas dokumen | **DILARANG** | NFR-PRV-01 |
| Detached signature JSON, `signature.value`, `r`, `s`, payload kanonis | **DILARANG** | DR-06 |
| Hasil verifikasi/inspeksi | **DILARANG** | DR-06 |
| `documentHash` | **DILARANG** (tidak ada kebutuhan) | minimalisasi |

### 11.2 Key generation dan publikasi

```mermaid
sequenceDiagram
    autonumber
    actor Alice
    participant FE as Frontend
    participant WC as SubtleCrypto
    participant API as Backend API
    participant DB as SQLite
    Alice->>FE: Generate key pair
    FE->>WC: generateKey ECDSA P-256 extractable
    WC-->>FE: pasangan kunci
    FE->>WC: exportKey pkcs8 dan spki
    FE->>WC: digest SHA-256 atas DER SPKI
    FE->>WC: importKey pkcs8 non-extractable sign
    FE-->>Alice: public key, fingerprint, peringatan, unduh PEM lokal
    Note over FE,API: private key TIDAK PERNAH melintasi jaringan
    opt Alice memilih publikasi dan mengonfirmasi
        FE->>API: POST 5 field publik (HTTPS)
        API->>API: validasi SPKI P-256, hitung ulang fingerprint
        API->>DB: INSERT parameterized (UNIQUE fingerprint)
        DB-->>API: ok atau constraint
        API-->>FE: 201 record atau 409
    end
```

### 11.3 Signing (nol lalu lintas jaringan)

```mermaid
sequenceDiagram
    autonumber
    actor Alice
    participant FE as Frontend
    participant WC as SubtleCrypto
    Alice->>FE: dokumen, nama, kunci
    FE->>FE: validasi semua input
    FE->>WC: digest SHA-256 atas byte dokumen
    FE->>WC: importKey spki, exportKey spki, digest (fingerprint)
    FE->>FE: timestamp, canonical payload UTF-8
    FE->>WC: sign ECDSA SHA-256 atas byte payload
    WC-->>FE: signature 64 byte
    FE->>WC: verify (verifikasi mandiri)
    WC-->>FE: true
    FE-->>Alice: unduh .sig.json (Blob lokal)
    Note over FE: tidak ada request jaringan pada jalur ini
```

### 11.4 Verification

Diagram verifikasi pada Bagian 10.7. Satu-satunya jaringan yang diizinkan: `GET` kunci dari direktori (opsional); dokumen, signature, dan hasil tidak pernah dikirim (FR-06.17).

---

## 12. Security Requirements and Threat Analysis

### 12.1 Persyaratan keamanan kriptografi

| ID | Persyaratan | Sumber |
|---|---|---|
| SEC-01 | Hanya Web Crypto untuk SHA-256/ECDSA di klien; tanpa pustaka kripto pihak ketiga atau implementasi kustom | CR-22 |
| SEC-02 | Tanpa `Math.random()` pada jalur kripto | NFR-SEC-03 |
| SEC-03 | Algoritma/kurva/hash = konstanta kode; field JSON hanya dibandingkan dengan allowlist, tidak memilih algoritma | CR-21 |
| SEC-04 | Validasi sebelum operasi kripto; input tak sah tidak memicu `subtle.*` | FR-08.01 |
| SEC-05 | Parsing ketat tanpa koreksi diam-diam | NFR-INT-05 |
| SEC-06 | Data tak tepercaya dirender sebagai teks | NFR-SEC-11 |
| SEC-07 | Pesan error tanpa material kunci, PEM, isi dokumen, stack trace | FR-08.03 |
| SEC-08 | Status diturunkan; tidak ada VALID bila ada kegagalan | NFR-INT-06 |
| SEC-09 | HTTPS wajib; secure context diperiksa saat startup | NFR-SEC-01/02 |
| SEC-10 | CSP ketat tanpa `unsafe-inline`/`unsafe-eval` pada skrip; tanpa skrip pihak ketiga | NFR-SEC-12/13 |

### 12.2 Analisis ancaman kriptografi

| ID | Ancaman | Mitigasi | Residual risk |
|---|---|---|---|
| CT-01 | **Pencurian/penyalahgunaan private key** (XSS, ekstensi, malware, backup tak aman) | Tidak dikirim/disimpan; non-extractable; tidak di DOM/log; CSP; peringatan pengguna | Kode di halaman dapat memanggil `sign()` selama sesi; perangkat terinfeksi |
| CT-02 | **Manipulasi dokumen** | Hash ulang + ECDSA atas payload (Opsi A); status TIDAK VALID | Tidak mencegah dokumen baru ditandatangani pihak lain |
| CT-03 | **Manipulasi metadata** (`timestamp`, `displayName`, algoritma, kurva, versi, hash, fingerprint) | Delapan field dalam payload; perubahan → ECDSA `false` (VEC-07) | Field di luar payload tidak dilindungi signature (7.6); dikompensasi validasi/fingerprint |
| CT-04 | **Penggantian public key** (kunci tertanam diganti penyerang) | Prioritas kunci pilihan; fingerprint dihitung dari kunci aktual dan dicocokkan; peringatan; saran kanal independen | Penyerang yang mengganti kunci tertanam, fingerprint, **dan** menandatangani ulang menghasilkan VALID untuk kunci *miliknya*; hanya pencocokan fingerprint lewat kanal tepercaya menutup celah |
| CT-05 | **Replay** (signature + dokumen lama diserahkan ulang) | Tidak dicegah secara desain: tidak ada nonce server, kedaluwarsa, atau pelacakan | Diterima; timestamp bukan kontrol replay. Signature sah atas dokumen yang sama tetap sah selamanya |
| CT-06 | **Pemalsuan/pengubahan timestamp** | Timestamp ikut ditandatangani (mengubah → ECDSA gagal) | Penandatangan dapat mengisi waktu apa saja (jam browser); bukan trusted timestamp (TSA di luar lingkup). Tidak dipakai untuk keputusan validitas (BR-19) |
| CT-07 | **Kesalahan canonicalization** (urutan, whitespace, escape, tipe `documentHash`, hex case, NFC) | Satu pembangun payload, perakitan eksplisit, test vector byte-per-byte, spy test | Regresi saat perawatan |
| CT-08 | **Hashing ganda keliru** (digest dokumen sebagai data `sign()`) | Kontrak modul; spy test; analisis statis; VEC-02 menunjukkan `false` | Regresi |
| CT-09 | **Downgrade/penukaran algoritma** | Konstanta + allowlist | — |
| CT-10 | **Signature malleability** `(r, n−s)` | Signature tidak dipakai sebagai pengenal/bukti tersendiri (VEC-02) | Tidak berdampak pada keamanan verifikasi |
| CT-11 | **Hex/Base64url longgar** (bit sisa, uppercase, `=`) | Decoder ketat; TC-CS-VER-04/05 | — |
| CT-12 | **Input berbahaya** (JSON bom, PEM berukuran besar, berkas besar/ekstensi ilegal) | Batas 65.536/4.096/10 MB; allowlist ekstensi; tidak mengeksekusi/merender/mem-parse dokumen | Aplikasi bukan antivirus |
| CT-13 | **Injeksi lewat `displayName`/nama berkas** (XSS, karakter kontrol, bidi) | Render teks; larangan Cc/Zl/Zp; unduhan nama disanitasi | Karakter bidi non-kontrol (mis. U+202E) tidak dilarang oleh DR-05 sehingga spoofing tampilan mungkin; SEBAIKNYA ditampilkan dalam elemen terisolasi [REK] |
| CT-14 | **Nonce lemah** | Dikelola Web Crypto; tidak ada nonce buatan aplikasi | Bergantung implementasi browser |
| CT-15 | **Kunci direktori tak konsisten** | Server dan klien menghitung ulang fingerprint; ERR-24 | — |
| CT-16 | **Kebocoran lewat log/error** | Lint `console`; pesan generik; log server tanpa body | — |
| CT-17 | **Salah paham pengguna atas VALID** | Pernyataan makna wajib (FR-06.15) | Persepsi pengguna |

### 12.3 Validasi input dan berkas berbahaya

Dokumen hanya diperlakukan sebagai byte: tidak dieksekusi, di-parse, di-render, atau dipratinjau; makro/skrip di PDF/DOCX tidak disentuh. Nama dan MIME tidak tepercaya (MIME tak sesuai = peringatan). Validasi ekstensi dinilai dari ekstensi terakhir (`a.pdf.exe` ditolak). Batas: 1 s.d. 10.485.760 byte; kosong ditolak. Aplikasi bukan antivirus atau content sanitizer (Ov §10).

---

## 13. Error Handling

### 13.1 Prinsip

1. Setiap kegagalan dipetakan ke **kode katalog** Req §9 (ERR-01…ERR-25). Dokumen ini tidak menambah kode.
2. Pesan berbahasa Indonesia memuat kode, penyebab, dan langkah perbaikan; **tidak** memuat private key, isi PEM, isi dokumen, stack trace, atau `error.message` mentah dari `DOMException`.
3. Kegagalan verifikasi adalah **hasil** (`VerificationReport`), bukan eksepsi; error input adalah `input-error` tanpa status.
4. `DOMException` Web Crypto dipetakan oleh `mapDomException`.

### 13.2 Kategori dan pemetaan kripto

| Kategori | Kondisi | ERR | Efek |
|---|---|---|---|
| Lingkungan | Bukan secure context; tak ada `crypto.subtle`; P-256 tak didukung | ERR-18 `CRYPTO_UNSUPPORTED` | Semua fitur kripto nonaktif |
| Hashing | `digest` melempar; baca berkas gagal | ERR-19; ERR-22 | Operasi gagal; pada verifikasi TIDAK VALID untuk ERR-19 |
| Input berkas | Ekstensi/ukuran/kosong | ERR-07/08/09 | Tanpa hashing |
| Impor private key | Rusak, label salah (`EC PRIVATE KEY`, `ENCRYPTED PRIVATE KEY`, `RSA PRIVATE KEY`), bukan P-256 | ERR-01 `PRIVATE_KEY_INVALID` | Signing tidak jalan |
| Impor public key | Rusak, bukan SPKI/P-256, bukan 91 byte, re-ekspor tidak identik | ERR-02 (pilihan) / ERR-11 (tertanam) | Tanpa status / TIDAK VALID |
| Generate/ekspor | `generateKey`/`exportKey` gagal | ERR-19 | Operasi gagal |
| Signing | Pasangan tak cocok | ERR-03 `KEY_PAIR_MISMATCH` | Tanpa unduhan |
| Signing | `sign()` gagal | ERR-19 | Operasi gagal |
| Nama | Tidak sah | ERR-23 | Tanpa kripto |
| Input hilang | Dokumen/signature/kunci/nama | ERR-10 | Tanpa status |
| Format signature | Bukan JSON, field/versi/algoritma/encoding di luar skema | ERR-04 `SIGNATURE_FORMAT_UNSUPPORTED` | **FORMAT TIDAK DIDUKUNG** |
| Nilai tak sah | Hex/timestamp/nama/kunci tertanam | ERR-11 `METADATA_INVALID` | TIDAK VALID |
| Signature rusak | Panjang ≠ 64, karakter ilegal, `=`, bit sisa | ERR-05 `SIGNATURE_MALFORMED` | TIDAK VALID |
| Hash | Beda | ERR-06 `DOCUMENT_HASH_MISMATCH` | TIDAK VALID |
| Fingerprint | Beda | ERR-13 `FINGERPRINT_MISMATCH` | TIDAK VALID |
| ECDSA | `verify()` = false | ERR-14 `SIGNATURE_INVALID` | TIDAK VALID |
| Verifikasi | `verify()` melempar | ERR-19 | TIDAK VALID |
| Direktori | Fingerprint hitung ≠ record | ERR-24 | Kunci tak dapat dipakai |

### 13.3 Pemetaan `DOMException`

| `DOMException` | Konteks | ERR |
|---|---|---|
| `DataError` | `importKey` (rusak, kurva salah, format salah) | ERR-01 (pkcs8) / ERR-02 atau ERR-11 (spki) |
| `NotSupportedError` | Algoritma/kurva tak didukung | ERR-18 (probe), selain itu ERR-19 |
| `InvalidAccessError` | `verify`/`sign` dengan kunci/usage tak sesuai; ekspor kunci non-extractable | ERR-19 |
| `OperationError` | `sign`/`generateKey`/`digest` gagal | ERR-19 |
| `SyntaxError`, `TypeError` | Parameter salah (bug) | ERR-19 dengan pesan generik |
| Lainnya | — | ERR-19 |

Catatan: `verify()` yang menerima signature panjang ≠ 64 byte atau nol penuh mengembalikan **`false`** ([UJI]), bukan melempar. Karena itu panjang HARUS divalidasi **sebelum** `verify()` agar ERR-05 dibedakan dari ERR-14.

### 13.4 Pesan (contoh normatif)

| Kode | Pesan | Petunjuk |
|---|---|---|
| ERR-01 | "Private key tidak valid atau formatnya tidak didukung." | "Gunakan PEM berlabel PRIVATE KEY (PKCS#8) untuk kurva P-256, tidak terenkripsi." |
| ERR-02 | "Public key tidak valid atau bukan ECDSA P-256." | "Gunakan PEM berlabel PUBLIC KEY (SPKI) P-256." |
| ERR-03 | "Private key dan public key bukan pasangan." | "Periksa berkas kunci yang dipilih." |
| ERR-04 | "Format berkas signature tidak didukung." | "Gunakan signature versi 1.0 buatan aplikasi ini." |
| ERR-05 | "Nilai signature rusak atau panjangnya tidak sesuai." | "Gunakan berkas signature asli." |
| ERR-06 | "Hash dokumen tidak cocok dengan hash pada signature." | "Dokumen berubah atau bukan dokumen yang ditandatangani." |
| ERR-11 | "Metadata signature berisi nilai yang tidak sah." (sebutkan field dan aturan) | "Gunakan berkas signature asli." |
| ERR-13 | "Fingerprint public key tidak cocok dengan signature." | "Gunakan public key milik penandatangan." |
| ERR-14 | "Signature tidak cocok dengan payload dan public key." | — |
| ERR-18 | "Fungsi kriptografi tidak tersedia." | "Gunakan HTTPS dan Chrome/Edge/Firefox terbaru." |
| ERR-19 | "Operasi kriptografi gagal." | "Coba lagi; jika berulang, muat ulang halaman." |
| ERR-23 | "Nama tampilan tidak sah." (sebutkan aturan) | "Gunakan 1–64 karakter tanpa karakter kontrol." |

Pesan **tidak** menggema isi PEM, nilai field sensitif, atau data dokumen.

---

## 14. Test Vectors and Cryptographic Test Cases

### 14.1 Asal data uji

Seluruh **VEC-01…VEC-08** dihasilkan nyata dengan `crypto.subtle` pada Node.js v22 (implementasi Web Crypto), lalu diverifikasi silang dengan `node:crypto` (`dsaEncoding:"ieee-p1363"`) dan OpenSSL (fingerprint, SHA-256, format kunci). Kunci di bawah adalah kunci uji **HANYA UNTUK UJI** dan **DILARANG** dipakai di luar pengujian. Karena signature ECDSA tidak deterministik, VEC-02 hanya dapat diverifikasi, **bukan** direproduksi byte-per-byte; implementer **tidak** boleh mengharapkan signature yang sama dari sign ulang.

**Peringatan:** kunci publik pada VEC-01 sengaja dibuat berbeda dari kunci mana pun yang akan digunakan implementer. Gunakan hanya sebagai fixture statis.

### 14.2 VEC-01 — Kunci (Alice dan Charlie)

**Alice** (HANYA UNTUK UJI):

```
-----BEGIN PRIVATE KEY-----
MIGHAgEAMBMGByqGSM49AgEGCCqGSM49AwEHBG0wawIBAQQgKa8ukxaDAA+ZhkY/
xiHavKb8w+SYeYTxW6EvP93BO06hRANCAAQeiFQcLwH/Ayh4ICl8+KORInydeno6
luE+hmaFStwz9ywYzhTMYtaPybKXbBkfYtCcX3rXRfNonDehXjGRV4TN
-----END PRIVATE KEY-----
```

```
-----BEGIN PUBLIC KEY-----
MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEHohUHC8B/wMoeCApfPijkSJ8nXp6
OpbhPoZmhUrcM/csGM4UzGLWj8myl2wZH2LQnF9610XzaJw3oV4xkVeEzQ==
-----END PUBLIC KEY-----
```

| Atribut | Nilai |
|---|---|
| Fingerprint Alice | `7e4ad5a8beb683eceade0e4b4d596a3f2bb4e200119de4b538cdd5c00daa93e4` |
| DER SPKI | 91 byte; prefiks `3059301306072a8648ce3d020106082a8648ce3d030107034200` |
| DER PKCS#8 | 138 byte |
| Hasil `openssl pkey -pubin -outform DER \| sha256sum` | sama dengan fingerprint |

**Charlie** (kunci pengguna lain, hanya public key diperlukan):

```
-----BEGIN PUBLIC KEY-----
MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE6mxbmfvPbZBBXGqPpfjXs6mWNxj9
af3r4WpfvNgfOvfkAXxzfZOPk9Am+yzxhkHx832lm4X/GmNx1UFIZtpZ5A==
-----END PUBLIC KEY-----
```

Fingerprint Charlie: `c4ddc33a66d127aed8750be70c2d8f0bb86ddddc015855cf36e3903df7242d01`.

### 14.3 VEC-02 — Signature referensi atas payload VEC-04

| Atribut | Nilai |
|---|---|
| Payload | VEC-04 (333 byte) |
| `signature.value` | `o6CDcVlyoW6QYUmpXK0I3xNm_L-NOHqpM4YZ97AW0iyyno79REBFWTna8-EbxW1DyXhLZcQyDKTlBcpgOHQBiA` |
| `r` (hex) | `a3a083715972a16e906149a95cad08df1366fcbf8d387aa9338619f7b016d22c` |
| `s` (hex) | `b29e8efd4440455939daf3e11bc56d43c9784b65c4320ca4e505ca6038740188` |
| Panjang | 64 byte; 86 karakter; karakter terakhir `A` |
| `verify` Web Crypto + kunci Alice | `true` |
| `verify` `node:crypto` (`ieee-p1363`) | `true` |
| `verify` + kunci Charlie | `false` |
| `verify` atas **hash dokumen hex** (bukan payload) sebagai data | `false` (bukti: jangan beri digest sebagai data) |
| Perubahan satu bit pada byte ke-10 signature | `false` |
| Varian `(r, n−s)` (`s` di sini > n/2) | `true` (malleability; bukan bug) |
| Signature 63 byte, 65 byte, 0 byte, 64 byte nol | `false` (tanpa eksepsi) |
| Signature kedua atas payload sama | byte berbeda, `true` (nonce acak) |

### 14.4 VEC-03 — Hash dokumen

| Masukan (byte) | SHA-256 hex |
|---|---|
| `""` (kosong; hanya KAT, aplikasi menolak berkas kosong) | `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` |
| `abc` | `ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad` |
| 1.000.000 × `a` | `cdc76e5c9914fb9281a1c7e284d73e67f1809a48a497200e046d39ccc7112cd0` |
| `original.txt` = `Dokumen asli untuk pengujian tanda tangan digital.` + LF (52 byte) | `e83421d09097ceda4cb574a9601f5fd49c1162bfc588cc1b59812292342a071d` |
| `tampered.txt` = sama, tetapi `.` diganti `,` (satu karakter) | `2db8172786d21bdf3b2dff59d245be8135fab15521a52986274ab8ac11550520` |
| `other.txt` = `Dokumen lain untuk pengujian.` + LF | `625d20982ff0848cc2c262d4ba69fd1f196dffb908bfc2aef88b35c9fbf4f0e1` |
| `a`LF`b`LF | `911169ddaaf146aff539f58c26c489af3b892dff0fe283c1c264c65ae5aa59a2` |
| `a`CRLF`b`CRLF | `58055bdcc73787eb88c78d36f0b4939e9c5dc1c3ad17e25cc85a6833cf1a0cab` |

Pada `original.txt`/`tampered.txt`, byte terakhir adalah LF (`0x0a`) tanpa CR. Nilai `e3b0…` dan `ba78…` dan `cdc7…` juga diverifikasi dengan `sha256sum` dan sesuai KAT NIST.

### 14.5 VEC-04 — Canonical payload

Lihat Bagian 8.5 (payload standar, 333 byte) dan 8.6 (karakter khusus, 348 byte). Keduanya HARUS dihasilkan **identik byte-per-byte** oleh `buildCanonicalPayload`.

### 14.6 VEC-05 — Detached signature valid

Bagian 7.5. Pada verifikasi dengan `original.txt` dan kunci Alice (sumber mana pun) semua pemeriksaan lulus → **VALID**.

### 14.7 VEC-06 — Signature atas `other.txt` (untuk Skenario 3b)

| Atribut | Nilai |
|---|---|
| Payload | VEC-04 tetapi `documentHash` = `625d20982ff0848cc2c262d4ba69fd1f196dffb908bfc2aef88b35c9fbf4f0e1` |
| `signature.value` | `B2xcCBqeJ3QnmMdR8q7mUmrXEsVgyxe-Cb53Z-Zw2_77Cy3px5bnBDv0b6BbaQlQBAj92aUpuTdeE-1728jEGg` |
| Karakter terakhir | `g` (kanonis) |
| `verify` atas payload `other.txt` + Alice | `true` |
| `verify` atas payload `original.txt` (VEC-04) dengan signature ini | `false` |

### 14.8 VEC-07 — Metadata termodifikasi (dengan signature VEC-02)

| Perubahan pada payload | `verify` Alice |
|---|---|
| `timestamp` → `2026-12-11T10:00:01.000Z` | `false` |
| `signerDisplayName` → `Alicia` | `false` |
| `documentHash` → hash `tampered.txt` | `false` |
| `publicKeyFingerprint` → fingerprint Charlie | `false` |
| `curve` → `P-384`; `formatVersion` → `1.1`; `signatureAlgorithm` → `ECDSB` | `false` (masing-masing) |
| Spasi disisipkan setelah koma (payload tidak ringkas) | `false` |
| Urutan field `hashAlgorithm` dan `signatureAlgorithm` ditukar | `false` |
| Perubahan satu karakter pada field lain mana pun | `false` |

### 14.9 VEC-08 — Hasil per skenario (Opsi A dan Opsi B, lihat 10.4)

Masukan semua: signature VEC-05, kunci Alice kecuali dinyatakan lain.

| Kasus | Dokumen | Kunci | METADATA | HASH | FINGERPRINT | ECDSA (A) | ECDSA (B) | Status |
|---|---|---|---|---|---|---|---|---|
| S1 | `original.txt` | Alice | lulus | lulus | lulus | true | true | **VALID** |
| S2 | `tampered.txt` | Alice | lulus | gagal (ERR-06) | lulus | **false** (ERR-14) | true | **TIDAK VALID** |
| S3a | `original.txt` | Charlie | lulus | lulus | gagal (ERR-13) | false | false | **TIDAK VALID** |
| S3b | `original.txt` + signature VEC-06 | Alice | lulus | **gagal** | lulus | false | false | **TIDAK VALID** |

### 14.10 Test case otomatis (TC-CS)

Format: masukan → hasil yang diharapkan. Semuanya otomatis kecuali yang bertanda **(manual)**.

**Kunci (TC-CS-KEY)**

| ID | Masukan | Hasil |
|---|---|---|
| TC-CS-KEY-01 | `generateKey` P-256 | SPKI 91 byte berprefiks VEC-01; PKCS#8 dikenali `openssl pkey -text` sebagai P-256 |
| TC-CS-KEY-02 | Dua generate | Fingerprint berbeda; panjang 64 hex lowercase |
| TC-CS-KEY-03 | Fingerprint kunci VEC-01 | `7e4a…93e4` dan sama dengan `openssl … \| sha256sum` |
| TC-CS-KEY-04 | Re-import PKCS#8 | `extractable === false`, usages `["sign"]`; `exportKey` ditolak |
| TC-CS-KEY-05 | PEM CRLF; PEM dengan spasi tepi | Diterima (dinormalkan saat parse) |
| TC-CS-KEY-06 | Dua blok PEM; tanpa blok; `EC PRIVATE KEY`; `ENCRYPTED PRIVATE KEY`; `RSA PRIVATE KEY`; PEM P-384; Base64 rusak; PEM terpotong | ERR-01 |
| TC-CS-KEY-07 | PKCS#8 P-256 buatan OpenSSL | Impor sukses |
| TC-CS-KEY-08 | SPKI P-384; SPKI RSA; SPKI dengan byte sisa; titik terkompresi; label `EC PUBLIC KEY` / `CERTIFICATE` | ERR-02 / ERR-11 |
| TC-CS-KEY-09 | Kunci publik 91 byte kanonis | Re-ekspor identik; diterima |
| TC-CS-KEY-10 | Reload halaman (manual/E2E) | Kunci tidak ada; impor ulang diperlukan |

**Hashing (TC-CS-HASH)**

| ID | Masukan | Hasil |
|---|---|---|
| TC-CS-HASH-01 | VEC-03 (semua baris) | Sama dengan tabel dan dengan `sha256sum` |
| TC-CS-HASH-02 | `lf.txt` vs `crlf.txt` | Hash berbeda |
| TC-CS-HASH-03 | `original.txt` dengan nama berkas berbeda | Hash identik |
| TC-CS-HASH-04 | `original.txt` vs `tampered.txt` | Berbeda; sorotan perbedaan di UI |
| TC-CS-HASH-05 | 0 byte; 10.485.760; 10.485.761 byte | ERR-09; diterima; ERR-08 |
| TC-CS-HASH-06 | Berkas yang gagal dibaca | ERR-22 |

**Canonical payload (TC-CS-CAN)**

| ID | Masukan | Hasil |
|---|---|---|
| TC-CS-CAN-01 | Delapan field VEC-04 | Teks sama persis dengan Bagian 8.5; 333 byte |
| TC-CS-CAN-02 | Nama `Alice "A" \ Ünï` | Teks sama persis dengan 8.6; 348 byte; SHA-256 sama |
| TC-CS-CAN-03 | Urutan properti objek masukan diacak | Payload identik |
| TC-CS-CAN-04 | Tidak ada spasi/tab/newline di luar string nilai | Terpenuhi |
| TC-CS-CAN-05 | `documentHash` bertipe string, bukan objek | Terpenuhi |
| TC-CS-CAN-06 | Nilai tak sah (hex uppercase, versi ≠ "1.0", algoritma lain, timestamp tanpa ms) | Ditolak, payload tidak dibangun |
| TC-CS-CAN-07 | Nama NFD (`e` + U+0301) pada signing | Dinormalkan NFC sebelum payload |
| TC-CS-CAN-08 | Nama NFD pada verifikasi | Tidak dinormalkan; byte payload memuat NFD apa adanya |
| TC-CS-CAN-09 | Nama dengan U+007F, U+0085, U+2028, U+2029, `\n`, surrogate tunggal, kosong, 65 code point | ERR-23 |
| TC-CS-CAN-10 | Nama 64 code point (mis. emoji tunggal diulang) | Diterima |

**Signing dan verifikasi (TC-CS-VER)**

| ID | Masukan | Hasil |
|---|---|---|
| TC-CS-VER-01 | Signing `original.txt` kunci Alice → verifikasi (kunci lokal, direktori, tertanam) | VALID di ketiganya; label sumber benar; peringatan hanya untuk tertanam |
| TC-CS-VER-02 | `sign()` dipanggil dengan `{ECDSA,SHA-256}`; spy argumen data | Data = byte payload (bukan digest); hasil 64 byte |
| TC-CS-VER-03 | Private key Alice + public key Charlie | ERR-03; tanpa unduhan |
| TC-CS-VER-04 | Signature 63/65 byte, `=`, karakter `+` `/`, huruf akhir bukan `A Q g w`, 85/87 karakter | ERR-05 TIDAK VALID; `subtle.verify` **tidak** dipanggil |
| TC-CS-VER-05 | S2 dengan Opsi A dan Opsi B (flag uji) | HASH gagal; ECDSA false (A) / true (B); status TIDAK VALID; implementasi aktif harus Opsi A |
| TC-CS-VER-06 | VEC-07 (modifikasi `timestamp`, `displayName`, `documentHash`, `publicKeyFingerprint` pada JSON) | ECDSA false; status TIDAK VALID; `timestamp` dan `displayName` diubah → METADATA lulus, ECDSA gagal |
| TC-CS-VER-07 | JSON: hash dokumen asli, signature acak 64 byte | TIDAK VALID (ECDSA false); tidak VALID walau HASH lulus |
| TC-CS-VER-08 | S3a dan S3b | Sesuai VEC-08 |
| TC-CS-VER-09 | JSON dipadatkan, di-indent, key diacak urutannya | VALID |
| TC-CS-VER-10 | Field tak dikenal; field hilang; versi `2.0`; `curve:"P-384"`; `signatureAlgorithm:"RSA"`; `encoding` salah; akar array; bukan JSON | FORMAT TIDAK DIDUKUNG (ERR-04) |
| TC-CS-VER-11 | Hex hash uppercase; timestamp tanpa ms; `2026-02-30T…`; fingerprint 63 hex; nama 65 code point | TIDAK VALID (ERR-11) |
| TC-CS-VER-12 | `publicKeyPem` tertanam diganti kunci Charlie, tanpa kunci pilihan | FINGERPRINT gagal, ECDSA false → TIDAK VALID |
| TC-CS-VER-13 | Kunci pilihan rusak | ERR-02, tanpa status |
| TC-CS-VER-14 | Tanpa dokumen / tanpa signature / tanpa kunci | ERR-10, tanpa status |
| TC-CS-VER-15 | Verifikasi mandiri dengan kunci Alice dan sign ulang 100 kali | Semua `true`, byte signature berbeda-beda |
| TC-CS-VER-16 | 100 verifikasi input identik | Hasil identik |
| TC-CS-VER-17 | Jam browser dimock tahun 2000 / 5 menit ke depan | Status tidak berubah (BR-19) |
| TC-CS-VER-18 | Property test `deriveStatus` | VALID ⇔ empat pemeriksaan lulus |
| TC-CS-VER-19 | Signature dibuat di browser A diverifikasi di browser B (3×3 Chrome/Edge/Firefox) (manual/E2E) | VALID untuk dokumen asli |
| TC-CS-VER-20 | Verifikasi independen: `node:crypto` `verify("sha256", payload, {key, dsaEncoding:"ieee-p1363"}, sig)` | `true` untuk VEC-02 dan signature buatan aplikasi |

**Keamanan transmisi**

| ID | Masukan | Hasil |
|---|---|---|
| TC-CS-NET-01 | Network capture seluruh skenario | Tidak ada `PRIVATE KEY`, base64 private key, byte dokumen, signature JSON |
| TC-CS-NET-02 | POST berisi `PRIVATE KEY` ke backend | 400 `REQUEST_INVALID` |
| TC-CS-NET-03 | Enumerasi Web Storage/IndexedDB/cookie/Cache | Tanpa material kunci |
| TC-CS-NET-04 | `console` spy pada alur normal dan error paksa | Tanpa PEM/kunci |

### 14.11 Contoh skenario otomatis end-to-end (pseudocode uji)

```
test "S1 valid":
    A := loadFixtureKeys("Alice"); doc := bytes("original.txt")
    out := signDocument(doc, importSigningKey(A.privPem), A.pubPem, "Alice")
    assert out.sigFile.signature.value matches ^[A-Za-z0-9_-]{86}$
    assert verifyDocument(doc, stringify(out.sigFile), keySource=local(A.pubPem)).status == "VALID"

test "S2 tampered (Opsi A)":
    r := verifyDocument(bytes("tampered.txt"), fixture("VEC-05"), local(A.pubPem))
    assert r.checks.hash == "gagal" and r.checks.ecdsa == "gagal" and r.status == "TIDAK VALID"

test "no double hash":
    spy subtle.sign; signDocument(...)
    assert spy.args.data == utf8(canonicalPayloadText) and length(spy.args.data) != 32
```

---

## 15. Implementation Guidelines

### 15.1 Penggunaan Web Crypto API

| ID | Ketentuan | Jenis |
|---|---|---|
| IG-WC-01 | Semua hash dan ECDSA melalui `crypto.subtle`; tanpa pustaka kripto pihak ketiga | [PRJ] CR-22 |
| IG-WC-02 | `generateKey`: `{name:"ECDSA",namedCurve:"P-256"}`, `extractable=true`, `["sign","verify"]` | [PRJ] CR-05 |
| IG-WC-03 | `importKey("pkcs8")` untuk signing: `extractable=false`, `["sign"]`. `importKey("spki")`: `extractable=true`, `["verify"]` | [PRJ] |
| IG-WC-04 | `sign`/`verify` selalu `{name:"ECDSA",hash:"SHA-256"}`; data = byte payload kanonis | [PRJ] CR-10 |
| IG-WC-05 | Semua panggilan `await`; kegagalan dipetakan oleh `mapDomException` | [PRJ] FR-08.06 |
| IG-WC-06 | Validasi (panjang signature, regex, skema) **sebelum** `verify()` | [REK] |
| IG-WC-07 | Probe dukungan saat startup (`assertCryptoSupported`) | [PRJ] NFR-SEC-02 |
| IG-WC-08 | `crypto/` bebas React/DOM/`fetch`/Web Storage/`console` dengan data kunci | [PRJ] Arch §5.1 |
| IG-WC-09 | Hasil `digest`/`sign`/`exportKey` adalah `ArrayBuffer`; bungkus `Uint8Array` untuk manipulasi | [STD] |

### 15.2 Aturan konversi format

| Konversi | Aturan |
|---|---|
| bytes → hex | Per byte dua digit lowercase; panjang = 2×byte |
| hex → bytes | Hanya `[0-9a-f]` dan panjang genap; huruf besar ditolak |
| bytes → Base64url | Alfabet RFC 4648 §5 (`-` `_`), tanpa `=` |
| Base64url → bytes (ketat) | Hanya `[A-Za-z0-9_-]`; tanpa `=`; panjang ≡ 0, 2, atau 3 (mod 4) yang sah; **bit sisa nol** (untuk 86 karakter: karakter akhir ∈ `A Q g w`); keluaran tepat 64 byte untuk signature |
| DER → PEM | Base64 standar (`+` `/`, berpadding) atas DER; pecah 64 karakter/baris; header/footer `-----BEGIN/END <LABEL>-----`; LF; newline akhir |
| PEM → DER | Tepat satu blok; label sama dengan yang diharapkan; toleran CRLF/spasi tepi; buang whitespace di body; Base64 standar ketat; ≤ 4.096 byte |
| string → byte | `TextEncoder` UTF-8 tanpa BOM |
| byte → string (signature JSON) | `TextDecoder("utf-8", {fatal:true})` |
| Sorotan hash berbeda | Bandingkan karakter per posisi, tanpa mengubah nilai |

### 15.3 Konsistensi browser dan backend

| Aspek | Ketentuan |
|---|---|
| Keberadaan kripto | Hanya klien menjalankan hash/sign/verify; backend tidak punya jalur tersebut (CS-05) |
| Fingerprint | Klien: re-ekspor `exportKey("spki")`; server: SPKI P-256 yang di-parse `node:crypto` dan **re-ekspor identik 91 byte**; keduanya menolak non-kanonis (CS-03) sehingga hasil identik |
| Validasi | Aturan nama, panjang, regex sama di klien dan server (`lib/displayName`, `validation/publishBody`) |
| Lintas browser | Chrome, Edge, Firefox stabil terbaru; matriks sign A / verify B; kunci OpenSSL P-256; Safari/mobile di luar cakupan |
| Waktu | Hanya `Date#toISOString()` di klien; server memakai jamnya hanya untuk `created_at` direktori |

### 15.4 Larangan penyimpanan di backend

Backend **DILARANG** menerima, menyimpan, atau mencatat: private key, dokumen/byte dokumen, nama berkas dokumen, detached signature, `documentHash`, hasil verifikasi, atau body request pada log. Tidak ada endpoint multipart atau endpoint signing/verifikasi. Kolom DB hanya DR-02.

### 15.5 Wajib dan dihindari

| Wajib | Dihindari |
|---|---|
| Satu pembangun payload dipakai signing dan verifikasi | Menyusun payload dengan `JSON.stringify(obj)` bergantung urutan properti |
| Perakitan field eksplisit sesuai Bagian 8 | Menandatangani file `.sig.json`, hash dokumen, atau file dokumen langsung |
| Verifikasi mandiri setelah sign | Menyerahkan signature tanpa `verify` |
| Validasi ketat, tolak daripada koreksi | Menormalkan hex uppercase / memperbaiki padding secara diam-diam |
| Hitung fingerprint dari kunci aktual | Memercayai `fingerprint` dari JSON atau direktori |
| `deriveStatus` murni | Menetapkan VALID di UI secara manual |
| Pesan error generik dan terkode | Menampilkan `error.message` mentah |
| Test vector otomatis (Bagian 14) | Membandingkan byte signature antar-eksekusi |
| Gunakan `ArrayBuffer`/`Uint8Array` untuk byte | Mengubah byte ke string untuk hashing dokumen |
| Dokumentasikan keterbatasan (Bagian 16) | Mengklaim identitas hukum, trusted timestamp, secure erasure, "terverifikasi", "terpercaya", "resmi" |
| `Math.random` tidak dipakai di jalur kripto | `Math.random()` untuk nonce/ID kriptografis |
| Algoritma/kurva konstanta | Memilih algoritma dari field JSON |
| Hashing di Web Worker bila ambang long task terlampaui | Membekukan UI pada berkas 10 MB |

---

## 16. Limitations and Security Considerations

| Area | Keterbatasan | Dasar |
|---|---|---|
| **Timestamp** | Berasal dari jam browser penandatangan; dapat diatur apa saja; bukan *trusted timestamp*; TSA di luar lingkup. Ikut ditandatangani sehingga **tidak dapat diubah tanpa mematahkan signature**, tetapi nilai awalnya adalah **klaim penandatangan**. Tidak dipakai untuk kedaluwarsa atau penolakan. Timestamp masa depan tidak ditolak (pemberitahuan non-blokir opsional) | CR-17, BR-19 |
| **Direktori tanpa CA/PKI** | Nama pemilik self-asserted; siapa pun dapat memublikasikan kunci dengan nama orang lain; direktori hanya sarana penemuan kunci. Peniruan nama mungkin dan tak dapat dihapus/ditarik pada baseline. Mitigasi: fingerprint, peringatan, saran pencocokan lewat kanal lain | Ov §7, A-12, OA-10 |
| **Identitas** | VALID tidak membuktikan identitas hukum penandatangan; hanya menunjukkan penguasaan private key berfingerprint F atas byte dokumen | Ov §1, BR-16 |
| **Non-repudiation** | Dibahas hanya sebagai sifat yang *didukung* tanda tangan dan tata kelola kunci. Tanpa pengikatan identitas, tanpa kontrol atas kompromi kunci, tanpa trusted time, **tidak ada jaminan hukum absolut** | Ov §13 |
| **Kunci tertanam** | Memperoleh VALID bagi kunci *penyerang* bila penyerang mengganti kunci, fingerprint, dan menandatangani ulang; hanya kanal independen menutup celah | CT-04 |
| **Replay** | Signature + dokumen yang sama tetap sah selamanya; tidak ada pelacakan/penarikan/revokasi/kedaluwarsa kunci | CT-05 |
| **Revokasi** | Tidak ada revokasi kunci; kunci yang bocor tetap memverifikasi tanda tangan baru | Lingkup |
| **Private key** | Kehilangan kunci tidak dapat dipulihkan; perangkat terinfeksi atau XSS dapat menyalahgunakan `sign()` selama sesi; non-extractable ≠ aman dari penyalahgunaan; tidak ada secure memory erasure | Ov §5.2, §13 |
| **Dokumen** | Yang ditandatangani adalah byte; perubahan metadata/ulang-simpan mengubah hash; tidak ada PAdES; kerahasiaan tidak disediakan (tidak ada enkripsi) | Ov §13 |
| **Signature malleability** | `(r, n−s)` valid; signature bukan pengenal unik | CS-09 |
| **Field di luar payload** | `publicKeyPem`, label encoding/format tidak dilindungi signature | 7.6 |
| **Nama tampilan** | Tidak dibatasi karakter bidi non-kontrol; dapat menyesatkan tampilan | CT-13 |
| **Bukan antivirus** | Aplikasi tidak memeriksa konten berbahaya | Ov §10 |
| **Browser/rantai pasok** | Keamanan bergantung pada integritas kode yang disajikan (XSS/supply chain) dan perangkat pengguna | ADR-01 |
| **Interpretasi Ov** | CS-01 (Opsi A vs B) dan CS-02 (serialisasi) belum disetujui pengampu | 1.5 |
| **Edukatif** | Prototipe edukatif, bukan layanan tanda tangan elektronik tersertifikasi | Ov §1 |

Hal-hal yang **tidak dijamin oleh sistem:** identitas hukum; kebenaran nama; waktu objektif; kerahasiaan dokumen; tidak adanya pencurian kunci; revokasi; kedaluwarsa; pencegahan replay; legalitas tanda tangan; kepatuhan terhadap penyelenggara sertifikasi elektronik.

### 16.1 Open issues untuk keputusan pengampu

| ID | Isu | Rekomendasi | Dampak |
|---|---|---|---|
| OA-01 | Opsi A vs B (CS-01) | Opsi A (selaras Ov §11) | Must; `verify`, TC-CS-VER-05 |
| OA-02 | Sintaks serialisasi (CS-02) | Bagian 8 apa adanya | Must; seluruh signature |
| OA-12 | Kanonikalitas SPKI di klien (CS-03) | Tolak DER ≠ 91 byte atau re-ekspor beda | Should; konsistensi fingerprint klien/server |
| OA-13 | Penolakan key JSON duplikat (7.2) | Disarankan; dokumentasikan bila tak dilakukan | Could |
| OA-14 | Karakter bidi pada nama (CT-13) | Tampilkan terisolasi | Could |

---

## 17. References

Daftar berikut memuat sumber primer yang mendukung ketentuan bertanda [STD]. Versi dan URL adalah yang dikenal pada saat penulisan; periksa status terbaru sebelum dikutip pada laporan.

| Kode | Standar / dokumen | Mendukung |
|---|---|---|
| [FIPS 180-4] | NIST FIPS 180-4, *Secure Hash Standard (SHS)*, Agustus 2015. https://csrc.nist.gov/pubs/fips/180-4/upd1/final | Definisi SHA-256, digest 256 bit |
| [FIPS 186-5] | NIST FIPS 186-5, *Digital Signature Standard (DSS)*, Februari 2023. https://csrc.nist.gov/pubs/fips/186-5/final | ECDSA, pembangkitan dan verifikasi signature, kurva P-256 |
| [SP 800-186] | NIST SP 800-186, *Recommendations for Discrete Logarithm-based Cryptography: Elliptic Curve Domain Parameters*, Februari 2023. https://csrc.nist.gov/pubs/sp/800/186/final | Parameter kurva P-256 (orde `n`, nama `secp256r1`) |
| [WebCrypto] | W3C, *Web Cryptography API* (Recommendation, 2017; revisi *Level 2* sebagai draf kerja berjalan). https://www.w3.org/TR/WebCryptoAPI/ | `SubtleCrypto`, ECDSA, format signature `r‖s`, `importKey`/`exportKey`, `extractable`, secure context |
| [MDN-sign] | MDN, `SubtleCrypto.sign()`. https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/sign | Penggunaan `sign` ECDSA |
| [MDN-verify] | MDN, `SubtleCrypto.verify()`. https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/verify | Penggunaan `verify` |
| [MDN-digest] | MDN, `SubtleCrypto.digest()`. https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/digest | SHA-256 |
| [MDN-import] | MDN, `SubtleCrypto.importKey()`. https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/importKey | Impor format `pkcs8`, `spki` |
| [MDN-export] | MDN, `SubtleCrypto.exportKey()`. https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/exportKey | Ekspor `pkcs8`, `spki`; syarat `extractable` |
| [RFC 4648] | IETF RFC 4648, *The Base16, Base32, and Base64 Data Encodings*, 2006, §5. https://www.rfc-editor.org/rfc/rfc4648 | Base64url, padding |
| [RFC 7468] | IETF RFC 7468, *Textual Encodings of PKIX, PKCS, and CMS Structures*, 2015. https://www.rfc-editor.org/rfc/rfc7468 | Format PEM |
| [RFC 5958] | IETF RFC 5958, *Asymmetric Key Packages*, 2010 (menggantikan RFC 5208 PKCS#8). https://www.rfc-editor.org/rfc/rfc5958 | PKCS#8 `PrivateKeyInfo` |
| [RFC 5480] | IETF RFC 5480, *Elliptic Curve Cryptography Subject Public Key Information*, 2009. https://www.rfc-editor.org/rfc/rfc5480 | SPKI EC, OID kurva |
| [RFC 5280] | IETF RFC 5280, SubjectPublicKeyInfo (struktur dasar) *(hanya untuk definisi `SubjectPublicKeyInfo`; X.509 sendiri di luar lingkup)*. https://www.rfc-editor.org/rfc/rfc5280 | Struktur SPKI |
| [RFC 8259] | IETF RFC 8259, *The JavaScript Object Notation (JSON) Data Interchange Format*, 2017. https://www.rfc-editor.org/rfc/rfc8259 | Sintaks dan escape string JSON, UTF-8 |
| [RFC 8785] | IETF RFC 8785, *JSON Canonicalization Scheme (JCS)*, 2020. https://www.rfc-editor.org/rfc/rfc8785 | **Hanya pembanding:** proyek **tidak** memakai JCS (urutan key tetap) — lihat CS-02 |
| [IEEE 1363] | IEEE Std 1363-2000, *Standard Specifications for Public-Key Cryptography* | Konvensi `r‖s` fixed-width untuk signature ECDSA (dirujuk oleh W3C Web Crypto) |
| [SEC 1] | SECG, *SEC 1: Elliptic Curve Cryptography*, v2.0. https://www.secg.org/sec1-v2.pdf | Titik tak terkompresi (`04‖X‖Y`) pada SPKI |
| [WHATWG-Enc] | WHATWG, *Encoding Standard* (`TextEncoder`/`TextDecoder`). https://encoding.spec.whatwg.org/ | UTF-8 tanpa BOM; penggantian surrogate tunggal dengan U+FFFD |
| [ECMA-262] | Ecma International, ECMAScript® Language Specification (ES2019 *Well-formed JSON.stringify*; ES2024 `String.prototype.isWellFormed`). https://tc39.es/ecma262/ | Perilaku `JSON.stringify`, `normalize`, `toISOString` |
| [OWASP-File] | OWASP, *File Upload Cheat Sheet*. https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html | Validasi berkas |
| [Ov] [Req] [Arch] | `project-overview.md`, `requirements.md`, `architecture.md` (v1.0) | Keputusan proyek |

Catatan penggunaan referensi: ketentuan yang diberi label **[STD]** didukung oleh daftar di atas; ketentuan **[PRJ]** adalah keputusan proyek dan **tidak** diklaim berasal dari standar; **[REK]** adalah rekomendasi dokumen ini; **[UJI]** adalah perilaku yang diamati pada Node.js v22 / OpenSSL dan perlu diulang pada browser target (Bagian 14.10, TC-CS-VER-19). Ketentuan khusus API yang dapat bervariasi antar-implementasi (nama `DOMException` tertentu pada kasus ekspor kunci non-extractable; perilaku `verify()` terhadap signature berpanjang salah) diuji lintas browser pada tahap implementasi, tidak diasumsikan.

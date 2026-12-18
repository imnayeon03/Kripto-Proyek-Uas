# UI/UX Specification — Aplikasi Web Tanda Tangan Digital Dokumen (SHA-256 + ECDSA P-256)

## 1. Informasi Dokumen

| Atribut | Nilai |
|---|---|
| Nama dokumen | UI/UX Specification (`ui-ux-specification.md`), kode rujukan **UX** |
| Versi | 1.0 (Draft untuk review) |
| Tanggal | 18 Desember 2026 |
| Pembaca sasaran | AI coding agent, developer frontend, penguji, pengampu tugas |
| Bahasa | Indonesia formal; istilah teknis baku dipertahankan |

### 1.1 Tujuan

Menjadi acuan tunggal untuk **tampilan, teks antarmuka, dan perilaku interaksi**. Dokumen ini hanya merinci Req (FR-xx, NFR-USA/SEC, ERR-xx, BR-xx) dan Arch §6 serta §8; **tidak mengubah** keputusan kripto, keamanan, atau teknologi.

### 1.2 Hierarki

Bila bertentangan: Ov > Req > Arch > CS > **UX**. Untuk perilaku kripto/keamanan, CS/Req menang. Untuk tata letak, redaksi teks, dan pola interaksi, UX menang. Konflik dicatat di §16, jangan diputuskan diam-diam.

### 1.3 Konvensi

| Konvensi | Arti |
|---|---|
| **HARUS / DILARANG** | Mengikat (Must) |
| **SEBAIKNYA / DAPAT** | Should / Could |
| `UX-nn` | Aturan UI yang dirujuk di traceability (§15) |
| `{nilai}` pada teks | Placeholder yang diisi nilai aktual |
| Teks dalam tanda kutip pada §9 | **Normatif**: disalin persis, tidak diparafrase |

---

## 2. Prinsip Desain

| # | Prinsip | Konsekuensi |
|---|---|---|
| UX-01 | **Jujur tentang makna hasil.** VALID selalu disertai pernyataan makna; tidak ada klaim identitas, waktu tepercaya, atau hukum | §9, FR-06.15, BR-16 |
| UX-02 | **Edukatif: nilai asli, bukan simulasi.** Inspeksi menampilkan nilai yang benar-benar dihitung | FR-07.10 |
| UX-03 | **Tegas pada risiko.** Peringatan private key, kunci tertanam, dan nama self-asserted selalu terlihat, tidak tersembunyi di balik interaksi | FR-01.07, 06.16, 03.12 |
| UX-04 | **Status bukan hanya warna.** Selalu teks + ikon | NFR-USA-02 |
| UX-05 | **Privasi terlihat.** Setiap halaman yang memproses berkas menyatakan bahwa berkas tidak diunggah | NFR-PRV-01 |
| UX-06 | **Sederhana dan proporsional.** Tanpa wizard generik, animasi dekoratif, atau pustaka UI | Arch §6.2, ADR-09 |
| UX-07 | **Hasil tidak pernah usang.** Input berubah → hasil dihapus | FR-08.08 |
| UX-08 | **Gagal dengan jelas.** Kode, penyebab, dan langkah perbaikan; tanpa data sensitif | FR-08.02/03 |

---

## 3. Pengguna dan Tugas Utama

| Peran | Tugas utama | Halaman |
|---|---|---|
| Alice (penandatangan) | Buat/impor kunci → unduh → (opsional) publikasi → tanda tangani dokumen → unduh `.sig.json` | `/kunci`, `/tanda-tangan` |
| Bob (verifikator) | Pilih dokumen + signature + sumber kunci → baca status dan alasan → baca inspeksi | `/verifikasi`, `/direktori` |
| Pelajar/penguji | Memahami nilai kripto (hash, fingerprint, r, s, payload), menjalankan 3 skenario | Panel inspeksi |

Alice dan Bob adalah peran, bukan akun. Tidak ada login.

---

## 4. Arsitektur Informasi dan Navigasi

### 4.1 Rute

| Path | Halaman | Judul `<h1>` | Navigasi |
|---|---|---|---|
| `/` | HomePage | "Tanda Tangan Digital Dokumen" | Beranda |
| `/kunci` | KeysPage | "Kunci" | Kunci |
| `/tanda-tangan` | SignPage | "Tanda Tangani Dokumen" | Tanda Tangan |
| `/verifikasi` | VerifyPage | "Verifikasi Dokumen" | Verifikasi |
| `/direktori` | DirectoryPage | "Direktori Public Key" | Direktori |
| `*` | NotFoundPage | "Halaman tidak ditemukan" | — |

Urutan menu mengikuti alur kerja: Beranda · Kunci · Tanda Tangan · Verifikasi · Direktori. `<title>` per halaman: `{h1} — Tanda Tangan Digital`.

### 4.2 Alur lintas halaman

```
Kunci ──(kunci sesi)──▶ Tanda Tangan ──(.sig.json diunduh)──▶ Verifikasi
  │                                                              ▲
  └──(Publikasikan)──▶ Direktori ──("Gunakan untuk verifikasi")──┘
```

- Kunci sesi (React Context) bertahan antarhalaman selama tidak reload. Header menampilkan **indikator sesi kunci** (lihat §7.12).
- "Gunakan untuk verifikasi" dari Direktori membawa record lewat **router state di memori**, bukan query string atau penyimpanan.
- Reload menghapus kunci sesi; ini dinyatakan di indikator dan halaman Kunci.

---

## 5. Layout Global dan Responsivitas

### 5.1 Kerangka halaman

```
┌──────────────────────────────────────────────────────────────┐
│ [Logo/nama]  Beranda Kunci TandaTangan Verifikasi Direktori  │ ← header (nav), indikator sesi kunci
├──────────────────────────────────────────────────────────────┤
│ <CryptoGate>: bila ERR-18, banner merah di atas konten       │
│ <h1>                                                         │
│ konten (max-w-3xl formulir; max-w-5xl hasil/inspeksi)        │
├──────────────────────────────────────────────────────────────┤
│ footer: "Prototipe edukatif. Bukan tanda tangan elektronik   │
│ tersertifikasi." + tautan ke Beranda#batasan                 │
└──────────────────────────────────────────────────────────────┘
```

- Link "Lewati ke konten" di awal DOM (terlihat saat fokus).
- Footer disclaimer **HARUS** ada di semua halaman.

### 5.2 Breakpoint (Tailwind default)

| Lebar | Perilaku |
|---|---|
| 360–639 px | Satu kolom; menu menjadi tombol "Menu" (disclosure, keyboard-accessible); tombol aksi lebar penuh; tabel inspeksi menjadi daftar label-nilai bertumpuk |
| 640–1023 px | Satu kolom lebar nyaman; menu horizontal |
| ≥ 1024 px | Hasil verifikasi: ringkasan status di kiri/atas, inspeksi di bawah; tetap satu kolom konten utama (tidak ada layout multi-kolom kompleks) |

Tidak ada scroll horizontal pada konten utama dari 360 sampai 1920 px. Nilai panjang (hex 64, Base64url 86, payload ~333 byte, PEM) **HARUS** wrap dengan `break-all` dan `font-mono`; PEM dan payload di dalam kontainer `overflow-x-auto` bila perlu. Hash 64 hex terbaca penuh pada 360 px.

---

## 6. Design Tokens

Hanya kelas utilitas Tailwind; **tanpa atribut `style` inline** dan tanpa CSS-in-JS (kompatibel CSP, OA-11). Mode gelap di luar cakupan.

### 6.1 Warna semantik

| Peran | Latar | Teks | Border | Ikon |
|---|---|---|---|---|
| Netral/halaman | `bg-white` / `bg-slate-50` | `text-slate-900` | `border-slate-300` | — |
| Aksi utama | `bg-blue-700` hover `bg-blue-800` | `text-white` | — | — |
| Sukses / VALID / lulus | `bg-green-50` | `text-green-900` | `border-green-700` | centang (✓) |
| Gagal / TIDAK VALID / gagal | `bg-red-50` | `text-red-900` | `border-red-700` | silang (✗) |
| Peringatan / FORMAT TIDAK DIDUKUNG | `bg-amber-50` | `text-amber-950` | `border-amber-700` | segitiga (!) |
| Info / tidak dijalankan | `bg-slate-100` | `text-slate-800` | `border-slate-400` | info (i) / strip (–) |
| Fokus | — | — | `outline outline-2 outline-offset-2 outline-blue-700` | — |

Semua pasangan teks/latar **HARUS** ≥ 4,5:1 (WCAG 2.1 AA). Verifikasi dengan pemindai, bukan perkiraan.

### 6.2 Tipografi

| Elemen | Kelas |
|---|---|
| Body | `text-base` (16 px), `leading-relaxed`, font sans sistem |
| `h1` / `h2` / `h3` | `text-2xl font-bold` / `text-xl font-semibold` / `text-lg font-semibold` |
| Nilai kripto (hash, fingerprint, signature, r, s, payload, PEM) | `font-mono text-sm break-all` |
| Label field | `text-sm font-medium` |
| Teks bantu | `text-sm text-slate-700` (bukan abu terang; jaga kontras) |

### 6.3 Spasi dan bentuk

Jarak antarbagian `space-y-6`; dalam kartu `p-4` (mobile) / `p-6`. Sudut `rounded-lg`. Target sentuh/klik minimum 44×44 px (`min-h-11`). Tidak ada animasi selain spinner status sibuk; hormati `motion-reduce`.

### 6.4 Ikon

SVG inline di `components/icons.tsx` (centang, silang, peringatan, info, strip, salin, unduh, kunci, dokumen). Ikon dekoratif `aria-hidden="true"`; makna selalu ada di teks. **Tanpa pustaka ikon.**

---

## 7. Katalog Komponen

Semua komponen presentasional; tidak mengandung logika kripto. Data tak tepercaya **HARUS** dirender sebagai teks (React child), bukan HTML.

### 7.1 `Button`

Varian: `primary`, `secondary`, `danger`, `link`. Status: default, hover, `focus-visible` (outline §6.1), `disabled` (`aria-disabled` + gaya redup, tetap terbaca), `busy` (spinner + teks berubah, `aria-busy="true"`, klik diabaikan). Tombol `type="button"` kecuali submit.

### 7.2 `Field`

Label terlihat di atas input (bukan placeholder-only), teks bantu opsional, pesan error di bawah dengan `id` dirujuk `aria-describedby`, `aria-invalid="true"` saat error. Penanda wajib: kata "(wajib)" di label, bukan hanya tanda bintang.

### 7.3 `FilePicker`

| Aspek | Spesifikasi |
|---|---|
| Kontrol | `<input type="file">` yang dapat difokus + area drop (drop **tidak** satu-satunya cara) |
| Props pembatas | `kind`: `document` (ekstensi `.pdf .docx .png .jpg .jpeg .txt`, maks. 10 MB), `signature` (`.json`, maks. 64 KB), `pem` (`.pem`, maks. 4 KB) |
| Teks bantu | Menyebut ekstensi yang diterima dan batas ukuran |
| Setelah dipilih | Menampilkan nama (teks), ukuran (byte + ringkas, mis. `52 B`), tombol "Hapus pilihan". **Tanpa pratinjau isi** (NFR-SEC-14) |
| Validasi | Segera setelah pilih (ERR-07/08/09). Berkas tidak sah **tidak** disimpan di state; pesan error tampil di bawah field. MIME tak sesuai → peringatan amber non-blokir |
| Tunggal | Satu berkas; memilih ulang menggantikan dan memicu `INPUT_CHANGED` |

### 7.4 `Alert`

`role="alert"` untuk error (diumumkan segera), `role="status"` untuk info/sukses. Struktur: ikon + judul singkat + **kode** (mis. `ERR-03 · KEY_PAIR_MISMATCH`) + pesan + petunjuk. Varian: `error`, `warning`, `info`, `success`. Dapat memuat tombol aksi (mis. "Pilih berkas lain").

### 7.5 `StatusBadge`

Besar, di puncak hasil. Teks persis sesuai tabel:

| Status | Teks | Ikon | Warna |
|---|---|---|---|
| VALID | `VALID` | centang | hijau |
| TIDAK VALID | `TIDAK VALID` | silang | merah |
| FORMAT TIDAK DIDUKUNG | `FORMAT TIDAK DIDUKUNG` | segitiga | amber |

Badge **tidak** dipakai untuk error input (BR-13); itu memakai `Alert` tanpa status (UX-04, TC-VER-18).

### 7.6 `CheckList`

Empat baris tetap, urutan: METADATA, HASH, FINGERPRINT, ECDSA. Setiap baris: ikon status + label + status teks (`Lulus` / `Gagal` / `Tidak dijalankan`) + kode ERR dan alasan singkat bila gagal.

| Kode | Label tampilan |
|---|---|
| METADATA | "Metadata signature sah" |
| HASH | "Hash dokumen cocok dengan signature" |
| FINGERPRINT | "Fingerprint kunci cocok dengan signature" |
| ECDSA | "Tanda tangan ECDSA sah untuk payload dan kunci" |

Semantik: daftar (`<ul>`), bukan tabel; status juga ada sebagai teks tersembunyi-visual untuk pembaca layar bila ikon dipakai.

### 7.7 `HexValue`

Menampilkan nilai kripto: label, nilai `font-mono break-all`, opsional tombol "Salin" (Could, FR-07.14; teks tombol berubah menjadi "Tersalin" dengan `aria-live="polite"`). Mode `grouped` (fingerprint): spasi **visual** tiap 8 hex memakai pemisah CSS/elemen `<span>` terpisah, **bukan** karakter spasi di data; salin dan perbandingan selalu memakai nilai tanpa pemisah (A-03).

### 7.8 `HashDiff`

Dua baris hex bersebelahan/bertumpuk: "Diharapkan (dari signature)" dan "Hasil hitung (dokumen yang diterima)". Karakter beda per posisi ditandai dengan **`bg-red-100 font-bold underline`** (bukan warna saja), ditambah ringkasan teks "{n} dari 64 karakter berbeda". Bila sama: "Identik (64 dari 64 karakter sama)". Nilai tidak diubah. Untuk pembaca layar, ringkasan teks sudah cukup; karakter sorot `aria-hidden` tidak diperlukan, tetapi baris diberi `aria-label` yang memuat ringkasan.

### 7.9 `InspectionPanel`

Menerima `InspectionData` read-only. Urutan bagian (satu `<section>` per grup dengan `h3`):

1. **Dokumen:** nama (teks), ukuran.
2. **Hash SHA-256:** satu nilai (signing) atau `HashDiff` (verifikasi) + indikator cocok/tidak (teks + ikon).
3. **Public key:** fingerprint (hitung vs diharapkan pada verifikasi), sumber kunci; PEM publik dapat dibuka (`<details>`).
4. **Algoritma:** tiga baris tetap: Tanda tangan `ECDSA`, Hash `SHA-256`, Kurva `P-256`.
5. **Waktu:** `{timestamp}` berlabel "Waktu (klaim penandatangan, dari jam browser)".
6. **Signature:** Base64url (86 karakter); `r` dan `s` masing-masing hex 64 karakter dengan label "r (32 byte pertama)" dan "s (32 byte berikutnya)".
7. **Payload kanonis:** teks persis yang ditandatangani/diverifikasi, di kontainer `font-mono break-all`.
8. **Status dan alasan:** dari report; kode ERR.
9. (Could) **Digest payload** dengan catatan FR-07.15.

Di bagian atas panel selalu ada kotak "Cara membaca panel" (teks §9.7) yang menjelaskan model konseptual benar. Panel **tidak** menampilkan material private key (FR-07.12). Pada signing, bagian status diganti "Verifikasi mandiri: lulus".

### 7.10 `PublicKeySourcePicker`

Radio group (satu pilihan, keyboard arrow):

| Opsi | Kontrol tambahan | Label sumber pada hasil |
|---|---|---|
| "Berkas lokal (PEM)" | `FilePicker kind=pem` | "Berkas lokal" |
| "Direktori" | Tombol "Cari di direktori…" membuka pencarian inline/dialog; hasil dipilih lewat `KeyRecordCard` | "Direktori" |
| "Kunci yang tertanam dalam signature" (**default** bila tak ada pilihan lain) | Tidak ada; peringatan §9.4 tampil permanen di bawah opsi ini | "Tertanam dalam signature" |

Setelah memilih, ringkasan kunci terpilih: sumber, fingerprint (`HexValue grouped`). Perubahan pilihan memicu `INPUT_CHANGED`.

### 7.11 `KeyRecordCard`

Nama (teks, dalam elemen terisolasi `dir="auto"` + `<bdi>` agar karakter bidi tidak membalik tampilan sekitar, CT-13), fingerprint, waktu publikasi ("Dipublikasikan {createdAt}"), tombol "Lihat public key" (`<details>`) dan "Gunakan untuk verifikasi". **Banner self-asserted (§9.5) tampil di atas daftar hasil dan di setiap kartu yang dipilih.** Tidak memakai kata terlarang (§9.9).

### 7.12 `KeySessionIndicator` (header)

| Keadaan | Teks |
|---|---|
| Ada kunci sesi | "Kunci sesi aktif · {8 hex pertama fingerprint}…" + tautan "Kelola" ke `/kunci` |
| Tidak ada | "Belum ada kunci sesi" |

### 7.13 `PublishDialog`

Modal (`role="dialog"`, `aria-modal`, fokus terkunci di dalam, `Esc` menutup = batal, fokus kembali ke pemicu). Isi: judul "Publikasikan public key?", tabel lima item yang akan dikirim (nama, public key PEM dapat dibuka, fingerprint, algoritma `ECDSA`, kurva `P-256`), pernyataan §9.6, tombol "Batal" (fokus awal) dan "Ya, publikasikan". Tidak ada request sebelum konfirmasi. Hasil: 201 → tampil record + pengingat self-asserted; 409 → "Fingerprint ini sudah dipublikasikan" + record yang ada (ERR-15).

### 7.14 `ErrorBoundary`, `CryptoGate`

- `CryptoGate`: bila ERR-18, banner `error` di atas semua halaman dan **semua tombol kripto `disabled`** dengan penjelasan "Fitur kriptografi dinonaktifkan".
- `ErrorBoundary`: kartu error generik "Terjadi kesalahan tak terduga." + tombol "Muat ulang tampilan" (reset state boundary). Tanpa stack trace/`error.message`.

### 7.15 `Stepper` ringan (opsional, murni visual)

Daftar bernomor `<ol>` di halaman Sign/Verify ("1. Dokumen, 2. …"). Hanya penomoran bagian formulir, bukan wizard bertahap; semua bagian terlihat sekaligus.

---

## 8. Spesifikasi Halaman

Keadaan standar tiap halaman kerja: **kosong → terisi → sibuk → hasil | error → (input berubah) kosong-hasil**.

### 8.1 HomePage `/`

Tujuan: orientasi dan batasan (Arch §6.3).

Bagian:
1. Pengantar 2–3 kalimat (§9.1).
2. Tiga kartu tindakan: "1. Buat kunci" → `/kunci`; "2. Tanda tangani dokumen" → `/tanda-tangan`; "3. Verifikasi dokumen" → `/verifikasi`.
3. "Cara kerjanya" (empat langkah, bahasa benar, §9.7): hash dokumen → susun payload → tanda tangan ECDSA dengan private key → verifikasi dengan public key. Tanpa istilah "mengenkripsi hash".
4. `<section id="batasan">` "Batasan" (§9.1): bukan tanda tangan tersertifikasi; nama direktori tidak diperiksa; timestamp klaim; tanpa revokasi/pencegahan replay; kunci hilang tak dapat dipulihkan.
5. "Privasi": apa yang tidak pernah dikirim (private key, dokumen, signature) dan apa yang dikirim hanya saat publikasi.

### 8.2 KeysPage `/kunci`

```
h1 Kunci
┌ Status sesi: "Kunci sesi aktif" / "Belum ada kunci sesi" ───────────┐
├ [Buat pasangan kunci baru]   atau   Impor kunci yang sudah ada ─────┤
│   Generate key pair (button)                                        │
│   Impor private key (FilePicker pem) + Impor public key (pem)       │
├ Setelah ada kunci ──────────────────────────────────────────────────┤
│  Public key (PEM, dapat dibuka)    Fingerprint (grouped)            │
│  [!] W1  [!] W2 (dua peringatan, terlihat)                          │
│  [Unduh private key]  [Unduh public key]                            │
│  Status unduhan private key: "Belum diunduh" / "Sudah diunduh"      │
├ Publikasi (opsional) ───────────────────────────────────────────────┤
│  Nama tampilan (Field)  [Publikasikan public key…]                  │
└ [Hapus kunci dari sesi] ────────────────────────────────────────────┘
```

Aturan:
- **Generate** tombol `busy` selama proses; hasil menggantikan kunci sesi lama dengan konfirmasi inline bila sudah ada kunci yang belum diunduh ("Kunci sesi saat ini belum diunduh dan akan hilang. Lanjutkan?").
- **PEM private key tidak dirender** di DOM; hanya tombol unduh (FR-02.06).
- Dua peringatan (§9.2) **di blok yang sama dan di atas** tombol unduh private key; tidak boleh di balik tooltip/accordion.
- Setelah unduhan pertama: status "Sudah diunduh" (teks + ikon); referensi Blob dilepas; tombol "Unduh private key" tetap tampil tetapi dinonaktifkan dengan teks bantu "Berkas sudah diunduh. Untuk mengunduh lagi, buat atau impor kunci kembali." (OA-03).
- **Impor:** dua FilePicker (private key PKCS#8 dan public key SPKI); label menyebut format. Pasangan salah baru terdeteksi saat signing (ERR-03); beri catatan bantu ini.
- `beforeunload` aktif bila Blob ada dan belum diunduh (FR-01.08).
- "Hapus kunci dari sesi": tombol `danger`, konfirmasi inline sekali klik lagi ("Yakin? Kunci harus diimpor ulang."), lalu state kosong.
- Publikasi dinonaktifkan bila nama belum sah atau belum ada public key; validasi nama inline (ERR-23).

### 8.3 SignPage `/tanda-tangan`

```
h1 Tanda Tangani Dokumen
catatan privasi: "Dokumen diproses di browser Anda dan tidak diunggah."
1. Dokumen            [FilePicker document]
2. Nama tampilan      [Field text]  bantu: "1–64 karakter, tanpa karakter kontrol"
3. Private key        ( ) Kunci sesi {fp8}…   ( ) Impor berkas PEM → [FilePicker pem]
4. Public key pasangan  (otomatis dari sesi)  atau  [FilePicker pem]
[Tanda tangani]   ← disabled bila input belum lengkap/sah atau sedang sibuk
── hasil ──
SignResult: Alert sukses "Dokumen berhasil ditandatangani. Verifikasi mandiri: lulus."
            [Unduh signature (.sig.json)]   InspectionPanel (mode signing)
```

Aturan:
- Bila ada kunci sesi, opsi 3 dan 4 default ke sesi (FR-04.12); bila tidak, default impor.
- Validasi tampil per field setelah blur atau saat submit; tombol tidak menyembunyikan penyebab: bila disabled, teks bantu "Lengkapi: {daftar field kurang}" (ERR-10).
- Selama `working`: tombol `busy` "Menandatangani…", semua input `disabled`, spinner dengan `aria-live`. Klik ganda = satu signature.
- Sukses memindahkan fokus ke judul hasil (`tabindex=-1`).
- ERR-03: `Alert error` dengan petunjuk "Periksa berkas kunci yang dipilih"; **tidak ada** tombol unduh.
- Perubahan input apa pun setelah hasil → hasil dan tombol unduh hilang (FR-08.08).

### 8.4 VerifyPage `/verifikasi`

```
h1 Verifikasi Dokumen
catatan privasi
1. Dokumen yang diterima   [FilePicker document]
2. Berkas signature (.sig.json) [FilePicker signature]
3. Public key              [PublicKeySourcePicker]
[Verifikasi]
── hasil (VerifyOutcome.kind = "report") ──
StatusBadge  +  ringkasan satu kalimat (§9.3)
[VALID] Pernyataan makna (§9.3)   [Tertanam] Peringatan §9.4
CheckList (4 baris)
InspectionPanel (mode verifikasi, HashDiff)
── atau (kind = "input-error") ──
Alert error tanpa StatusBadge
```

Aturan:
- Opsi kunci default: "tertanam"; berubah ke pilihan pengguna bila ia memilih lain (A-14). Peringatan §9.4 tampil **setiap kali** sumber efektif = tertanam, termasuk pada hasil.
- Direktori tidak tersedia (ERR-16): `Alert warning` di dalam picker + saran "Gunakan berkas lokal"; sisa halaman tetap berfungsi (FR-03.13).
- ERR-24 (record tidak konsisten): kunci tidak dapat dipilih; `Alert error`.
- Pemeriksaan independen tetap ditampilkan walau satu gagal (FR-06.14); pemeriksaan yang tak bisa jalan = "Tidak dijalankan".
- Untuk Skenario 2, `HashDiff` **harus** terlihat tanpa interaksi tambahan (CR-03).
- Verifikasi tidak melakukan request jaringan kecuali pengambilan kunci direktori (FR-06.17).
- Pemberitahuan timestamp masa depan (Could): `Alert info` non-blokir di bawah status, tanpa memengaruhi status.

### 8.5 DirectoryPage `/direktori`

```
h1 Direktori Public Key
Banner self-asserted (§9.5) — selalu terlihat
[Cari nama… ____________] [Cari]
Hasil: daftar KeyRecordCard (terbaru dulu) · paginasi "Sebelumnya / Berikutnya", "Halaman {p} dari {n}, {total} hasil"
(Could) pembanding fingerprint: [tempel fingerprint yang diharapkan] → "Cocok" / "Tidak cocok"
```

Keadaan: awal (tanpa pencarian = daftar terbaru 20), memuat (skeleton teks "Memuat…"), kosong ("Tidak ada kunci yang cocok dengan '{q}'." — `q` sebagai teks), error ERR-16/17 (dengan `Retry-After` bila 429: "Terlalu banyak permintaan. Coba lagi dalam {n} detik."), ERR-24 per kartu.

Klien menghitung ulang fingerprint tiap record sebelum tombol "Gunakan untuk verifikasi" aktif (FR-03.11).

### 8.6 NotFoundPage `*`

"Halaman tidak ditemukan." + tautan ke Beranda dan menu.

---

## 9. Teks Wajib (Microcopy Normatif)

Teks di tabel ini **disalin persis**. `{x}` = placeholder.

### 9.1 Beranda

- Pengantar: "Aplikasi edukatif untuk membuat dan memeriksa tanda tangan digital dokumen dengan SHA-256 dan ECDSA P-256. Seluruh proses hash, penandatanganan, dan pemeriksaan berjalan di browser Anda."
- Batasan (daftar): "Ini prototipe edukatif, bukan layanan tanda tangan elektronik tersertifikasi." · "Aplikasi tidak membuktikan identitas hukum penandatangan." · "Nama pemilik di direktori adalah klaim sendiri dan tidak diperiksa." · "Waktu pada signature berasal dari jam browser penandatangan, bukan bukti waktu tepercaya." · "Tidak ada pencabutan kunci dan tidak ada pencegahan penggunaan ulang signature." · "Kehilangan private key tidak dapat dipulihkan."
- Privasi: "Private key, dokumen, dan signature tidak pernah dikirim ke server. Hanya saat Anda memilih mempublikasikan, nama tampilan dan public key dikirim ke direktori."

### 9.2 Peringatan kunci (halaman Kunci; dua teks wajib)

- W1: "Jika private key hilang, Anda tidak dapat membuat tanda tangan baru dengan kunci ini. Aplikasi tidak dapat memulihkannya."
- W2: "Jangan bagikan private key kepada siapa pun. Siapa pun yang memilikinya dapat menandatangani atas nama kunci ini."
- Catatan memori: "Aplikasi meminimalkan masa hidup kunci di memori browser, tetapi tidak menjamin penghapusan memori secara aman."
- Sesi: "Kunci sesi hilang saat halaman dimuat ulang. Simpan berkas kunci Anda."

### 9.3 Hasil verifikasi

| Status | Ringkasan | Pernyataan makna |
|---|---|---|
| VALID | "Semua pemeriksaan lulus." | "Byte dokumen ini sama dengan yang ditandatangani oleh pemegang private key berfingerprint {fingerprint}. Ini bukan verifikasi identitas hukum penandatangan, dan waktu penandatanganan hanyalah klaim penandatangan." |
| TIDAK VALID | "Setidaknya satu pemeriksaan gagal. Dokumen, signature, atau kunci mungkin tidak sesuai." | — (tampilkan alasan lewat CheckList) |
| FORMAT TIDAK DIDUKUNG | "Berkas signature tidak sesuai skema versi 1.0 atau memakai algoritma yang tidak didukung." | — |

Pernyataan makna **HARUS** tampil bersama `VALID` tanpa interaksi tambahan (FR-06.15).

### 9.4 Kunci tertanam

"Public key ini diambil dari berkas signature itu sendiri dan belum dikonfirmasi lewat kanal independen. Cocokkan fingerprint dengan pemilik kunci melalui kanal lain yang Anda percaya." (FR-06.16; hanya untuk sumber tertanam.)

### 9.5 Direktori

"Nama pemilik adalah klaim sendiri dan tidak diperiksa oleh aplikasi. Cocokkan fingerprint melalui kanal lain sebelum mengandalkan kunci ini."

### 9.6 Dialog publikasi

"Data berikut akan dikirim ke direktori dan bersifat publik. Pada versi ini data tidak dapat ditarik kembali. Private key, dokumen, dan signature tidak dikirim."

### 9.7 Cara membaca panel inspeksi

"Signature adalah pasangan bilangan (r, s) yang dibuat dengan private key dan diperiksa dengan public key. Signature bukan hasil enkripsi hash, dan hash tidak dapat dipulihkan dari signature. Yang ditandatangani adalah payload di bawah ini, yang memuat hash dokumen; ECDSA menghitung SHA-256 atas payload itu secara internal."

### 9.8 Catatan privasi halaman Sign/Verify

"Dokumen diproses di browser Anda dan tidak diunggah."

### 9.9 Kata terlarang di UI

DILARANG untuk record direktori atau kunci: "terverifikasi", "terpercaya", "resmi", "tersertifikasi" (kecuali dalam kalimat negasi di batasan), "aman" sebagai klaim jaminan. DILARANG di seluruh UI: "mengenkripsi hash", "mendekripsi signature", "penghapusan memori aman", "sah secara hukum", "bukti waktu". Pemindaian teks UI atas daftar ini adalah bagian TC-DIR-08 dan TC-NFR-11.

### 9.10 Label tombol dan aksi (baku)

"Generate key pair" · "Unduh private key" · "Unduh public key" · "Hapus kunci dari sesi" · "Publikasikan public key…" · "Tanda tangani" · "Unduh signature (.sig.json)" · "Verifikasi" · "Cari" · "Gunakan untuk verifikasi" · "Hapus pilihan" · "Batal" · "Ya, publikasikan".

### 9.11 ERR-18

"Fungsi kriptografi tidak tersedia. Gunakan HTTPS (atau http://localhost) dan Chrome, Edge, atau Firefox versi terbaru." Teks pesan ERR lain mengikuti Req §9 dan CS §13.4.

---

## 10. Penyajian Error dan Status

| Jenis | Penyajian | Contoh ERR |
|---|---|---|
| Validasi field | Pesan di bawah field (`Field`), `aria-invalid`; tombol aksi tetap menjelaskan penyebab | ERR-07/08/09 (berkas), ERR-23 (nama), ERR-10 (kurang) |
| Kegagalan operasi form | `Alert error` di atas hasil/form: kode, pesan, petunjuk | ERR-01, 02, 03, 19, 22 |
| Error input verifikasi | `Alert error`, **tanpa** `StatusBadge` | ERR-02, 10, 12, 16, 18, 22 |
| Hasil verifikasi | `StatusBadge` + `CheckList` + alasan | ERR-04/05/06/11/13/14/19 |
| Layanan | `Alert warning` bersama saran alternatif lokal | ERR-16, 17 |
| Tak terduga | `ErrorBoundary` | — |

Aturan: pesan Indonesia; memuat kode; **tidak** menggema isi PEM, isi dokumen, atau `error.message` mentah. Nilai field bermasalah hanya disebut **nama field dan aturannya** (CS §13.4). Setelah error, formulir tetap dapat dipakai (FR-08.05).

---

## 11. Pola Interaksi dan State

| Pola | Aturan |
|---|---|
| Hasil kedaluwarsa | Setiap perubahan dokumen/signature/kunci/nama/sumber kunci mengosongkan hasil, inspeksi, dan tombol unduh seketika (aksi `INPUT_CHANGED`) |
| Sibuk | Tombol aksi `busy` + `aria-busy`, input `disabled`, status `aria-live="polite"`. Teks: "Menghitung hash…", "Menandatangani…", "Memeriksa…". Hashing 10 MB tidak boleh membekukan UI (OA-08) |
| Konfirmasi destruktif | "Hapus kunci", ganti kunci belum diunduh: konfirmasi inline dua langkah; bukan `window.confirm` |
| `beforeunload` | Hanya bila Blob private key belum diunduh |
| Unduhan | Via `lib/download` (Blob + revoke); nama file disanitasi; tidak ada request jaringan; setelah unduh, umpan balik teks "Berkas diunduh." (`role="status"`) |
| Salin | Umpan balik "Tersalin" 2 detik, `aria-live` |
| Fokus | Setelah hasil/error muncul, fokus ke judul hasil atau `Alert` (`tabindex=-1`); setelah dialog ditutup, kembali ke pemicu |
| Navigasi antarhalaman | State kunci sesi dipertahankan; state form per halaman tidak dipertahankan |
| Direktori → Verifikasi | Record lewat router state; bila halaman dimuat ulang, pilihan hilang |
| Pencarian | Kirim pada Enter atau tombol "Cari"; tidak ada pencarian per ketikan (hemat rate limit) |
| Timeout API | 10 detik → ERR-16 |

---

## 12. Aksesibilitas (WCAG 2.1 AA)

| ID | Persyaratan |
|---|---|
| A11Y-01 | Semua alur utama (generate, sign, verify) dapat dioperasikan hanya dengan keyboard; urutan tab mengikuti urutan visual |
| A11Y-02 | Fokus selalu terlihat (§6.1); tidak ada `outline-none` tanpa pengganti |
| A11Y-03 | Landmark: `header` (nav `aria-label="Utama"`), `main`, `footer`; satu `h1` per halaman, hierarki heading tidak melompat |
| A11Y-04 | Status dan hasil check disampaikan sebagai teks; ikon `aria-hidden`; kontras ≥ 4,5:1 (teks), ≥ 3:1 (komponen UI/ikon bermakna) |
| A11Y-05 | Pesan error diumumkan (`role="alert"`); hasil verifikasi diumumkan sekali (`aria-live="polite"` pada wadah status) |
| A11Y-06 | Setiap input punya label terlihat; error dihubungkan `aria-describedby` |
| A11Y-07 | Dialog: fokus terkunci, `Esc` menutup, label dan deskripsi (`aria-labelledby`, `aria-describedby`) |
| A11Y-08 | Nilai hex panjang tidak dipecah dengan spasi sungguhan; pengelompokan visual tidak mengganggu pembaca layar (satu nilai utuh melalui `aria-label` pada wadah bila perlu) |
| A11Y-09 | Zoom 200% dan teks 400% tidak memotong atau menutupi konten |
| A11Y-10 | `prefers-reduced-motion` dihormati |
| A11Y-11 | `lang="id"` pada `<html>` |

---

## 13. Aturan UI Terkait Keamanan

| ID | Aturan | Sumber |
|---|---|---|
| UX-SEC-01 | Tidak ada tempat di UI yang merender PEM private key, DER, atau turunannya; tidak di `value`, atribut, tooltip, atau `title` | FR-02.06, FR-07.12 |
| UX-SEC-02 | Seluruh data dari JSON signature, direktori, dan nama berkas dirender sebagai teks React; lint melarang `dangerouslySetInnerHTML` | NFR-SEC-11 |
| UX-SEC-03 | Nama tampilan dibungkus elemen terisolasi (`<bdi dir="auto">`) agar karakter bidi tidak memanipulasi tampilan sekitarnya | CT-13 |
| UX-SEC-04 | Dokumen tidak dipratinjau; tidak ada `<img>`, `<iframe>`, `<embed>`, atau object URL untuk dokumen pengguna | NFR-SEC-14 |
| UX-SEC-05 | Tidak ada skrip, font, atau gambar pihak ketiga; aset berasal dari origin aplikasi | NFR-SEC-13 |
| UX-SEC-06 | Tidak ada gaya inline dan tidak ada `eval`/`new Function` dari UI | OA-11 |
| UX-SEC-07 | Tidak ada analitik, cookie, atau penyimpanan klien | NFR-PRV-04 |
| UX-SEC-08 | Teks UI tidak berisi klaim di §9.9 | BR-16, FR-02.09 |
| UX-SEC-09 | Request jaringan UI hanya melalui `lib/apiClient` dengan body publikasi lima field | Arch §6.5 |

---

## 14. Kriteria Penerimaan UI

Dijalankan manual di Chrome, Edge, Firefox (Fase 7), dengan bantuan pemindai aksesibilitas (axe/Lighthouse) bila tersedia.

| ID | Pemeriksaan | Lulus bila |
|---|---|---|
| UX-AC-01 | Tiga skenario wajib via UI dengan `fixtures/` | S1 → badge `VALID` + pernyataan makna; S2 → `TIDAK VALID`, HASH & ECDSA "Gagal", `HashDiff` terlihat; S3a/S3b → `TIDAK VALID` dengan alasan benar |
| UX-AC-02 | Status tanpa warna | Tangkapan layar skala abu-abu masih dapat dibedakan lewat teks + ikon |
| UX-AC-03 | Viewport 360, 768, 1280, 1920 px | Tanpa scroll horizontal konten utama; hash 64 hex terbaca penuh pada 360 px |
| UX-AC-04 | Keyboard-only | Generate → unduh → sign → unduh signature → verify dapat diselesaikan tanpa mouse |
| UX-AC-05 | Peringatan wajib | W1+W2 terlihat sebelum unduh; peringatan tertanam hanya muncul pada sumber tertanam; banner self-asserted ada di Direktori dan kunci terpilih |
| UX-AC-06 | Hasil kedaluwarsa | Ganti dokumen setelah VALID → status hilang |
| UX-AC-07 | Error input | Tanpa dokumen/signature/kunci → `Alert` ERR-10 tanpa `StatusBadge` |
| UX-AC-08 | Kata terlarang | Pemindaian teks UI atas §9.9 nol temuan |
| UX-AC-09 | Dialog publikasi | Tidak ada request `POST` sebelum "Ya, publikasikan"; lima item tampil |
| UX-AC-10 | ERR-18 | Pada konteks non-aman, semua tombol kripto nonaktif dan banner tampil |
| UX-AC-11 | Pemindai aksesibilitas | Nol pelanggaran serius/kritis pada halaman utama |
| UX-AC-12 | Teks normatif | Teks §9 pada UI identik dengan dokumen ini (uji snapshot/grep) |
| UX-AC-13 | DOM | Tidak ditemukan `BEGIN PRIVATE KEY`, `<iframe>`, atau atribut `style` inline |
| UX-AC-14 | Sibuk | Klik ganda "Tanda tangani" menghasilkan satu signature; UI tetap responsif pada dokumen 10 MB |

---

## 15. Traceability

| Aturan UX | Requirement |
|---|---|
| §7.3 FilePicker | FR-04.01, FR-06.01, NFR-SEC-14, ERR-07/08/09/22 |
| §7.5–7.6 Status/CheckList | FR-06.11–06.14, BR-10–BR-13, NFR-USA-01/02, NFR-INT-06 |
| §7.8 HashDiff | FR-07.13, CR-03 |
| §7.9 InspectionPanel | FR-07.01–07.12, Arch §8.D |
| §7.10 Picker sumber kunci | FR-06.04/06.05/06.16, BR-18, A-14 |
| §7.11 KeyRecordCard, §9.5 | FR-03.11–03.12, BR-05, CT-13 |
| §7.13 PublishDialog, §9.6 | FR-03.01, FR-03.02, NFR-PRV-03 |
| §8.2 Kunci, §9.2 | FR-01.05–01.08, FR-02.06–02.09, BR-02 |
| §8.3 Sign | FR-04.01–04.12, FR-05.05, FR-08.08 |
| §8.4 Verify | FR-06.01–06.19, FR-03.13 |
| §9.3 pernyataan makna | FR-06.15, BR-16 |
| §10 Error | FR-08.02–08.05, Req §9 |
| §5.2, §12 | NFR-USA-01–05 |
| §13 | NFR-SEC-11/13/14, FR-02.06, CT-13 |

---

## 16. Asumsi dan Open Issues UX

| ID | Isu | Perlakuan |
|---|---|---|
| UX-OI-01 | Req tidak menetapkan layout rinci, ikon, atau palet; ditetapkan di dokumen ini | Diadopsi; dapat disesuaikan asalkan §6.1 (kontras), UX-04 (bukan warna saja), dan teks §9 tetap |
| UX-OI-02 | Mode gelap, i18n selain Indonesia | Di luar cakupan baseline |
| UX-OI-03 | Tombol "Unduh private key" dinonaktifkan setelah unduhan pertama (Blob dilepas, OA-03) | Mengikuti Arch §8.A; bila pengampu menghendaki unduh ulang, ubah OA-03 lebih dulu |
| UX-OI-04 | Router state untuk Direktori → Verifikasi hilang saat reload | Diterima; konsisten dengan larangan penyimpanan |
| UX-OI-05 | Pembanding fingerprint manual dan tombol salin (Could) | Dikerjakan bila waktu ada; tata letaknya sudah disiapkan (§7.7, §8.5) |
| UX-OI-06 | Ambang pelaporan axe/Lighthouse bergantung ketersediaan alat | Bila tidak tersedia, pakai checklist manual §12 |

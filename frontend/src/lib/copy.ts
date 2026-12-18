// Teks UI normatif dan label tombol baku disalin persis dari UX §9 (UX-AC-12).

export const COPY = {
  appName: "Tanda Tangan Digital",
  footer: {
    disclaimer:
      "Prototipe edukatif. Bukan tanda tangan elektronik tersertifikasi.",
    limitationsLink: "Lihat batasan aplikasi",
  },
  privacyNote: "Dokumen diproses di browser Anda dan tidak diunggah.",
  cryptoUnsupported:
    "Fungsi kriptografi tidak tersedia. Gunakan HTTPS (atau http://localhost) dan Chrome, Edge, atau Firefox versi terbaru.",
  cryptoDisabledNotice: "Fitur kriptografi dinonaktifkan.",
  home: {
    title: "Tanda Tangan Digital Dokumen",
    intro:
      "Aplikasi edukatif untuk membuat dan memeriksa tanda tangan digital dokumen dengan SHA-256 dan ECDSA P-256. Seluruh proses hash, penandatanganan, dan pemeriksaan berjalan di browser Anda.",
    howItWorks: [
      {
        title: "1. Hash dokumen dengan SHA-256",
        description:
          "Browser membaca byte asli dokumen dan menghitung ringkasan SHA-256 (32 byte) sebagai sidik dokumen.",
      },
      {
        title: "2. Susun payload kanonis",
        description:
          "Hash dokumen, identitas teknis kunci publik (fingerprint), nama tampilan, waktu klaim browser, serta konstanta algoritma dirangkai menjadi satu payload UTF-8 berurutan tetap.",
      },
      {
        title: "3. Tanda tangani payload dengan private key ECDSA P-256",
        description:
          "Private key menghasilkan pasangan bilangan (r, s) atas payload kanonis menggunakan kurva P-256 dan hash SHA-256 internal. Signature bukan hasil enkripsi hash.",
      },
      {
        title: "4. Verifikasi dengan public key",
        description:
          "Verifikator menghitung ulang hash dokumen dan fingerprint kunci, menyusun ulang payload, lalu memeriksa kecocokan signature ECDSA terhadap payload dan public key.",
      },
    ],
    limitations: [
      "Ini prototipe edukatif, bukan layanan tanda tangan elektronik tersertifikasi.",
      "Aplikasi tidak membuktikan identitas hukum penandatangan.",
      "Nama pemilik di direktori adalah klaim sendiri dan tidak diperiksa.",
      "Waktu pada signature berasal dari jam browser penandatangan, bukan bukti waktu tepercaya.",
      "Tidak ada pencabutan kunci dan tidak ada pencegahan penggunaan ulang signature.",
      "Kehilangan private key tidak dapat dipulihkan.",
    ],
    privacy:
      "Private key, dokumen, dan signature tidak pernah dikirim ke server. Hanya saat Anda memilih mempublikasikan, nama tampilan dan public key dikirim ke direktori.",
  },
  keys: {
    title: "Kunci",
    w1: "Jika private key hilang, Anda tidak dapat membuat tanda tangan baru dengan kunci ini. Aplikasi tidak dapat memulihkannya.",
    w2: "Jangan bagikan private key kepada siapa pun. Siapa pun yang memilikinya dapat menandatangani atas nama kunci ini.",
    memoryNote:
      "Aplikasi meminimalkan masa hidup kunci di memori browser, tetapi tidak menjamin penghapusan memori secara aman.",
    sessionNote:
      "Kunci sesi hilang saat halaman dimuat ulang. Simpan berkas kunci Anda.",
    notDownloadedStatus: "Belum diunduh",
    downloadedStatus: "Sudah diunduh",
    downloadedHelper:
      "Berkas sudah diunduh. Untuk mengunduh lagi, buat atau impor kunci kembali.",
    replaceUnexportedConfirm:
      "Kunci sesi saat ini belum diunduh dan akan hilang. Lanjutkan?",
    deleteConfirm: "Yakin? Kunci harus diimpor ulang.",
    importPairNote:
      "Public key pasangan diperlukan karena private key non-extractable tidak dapat menurunkan public key; kecocokan pasangan diperiksa saat penandatanganan.",
  },
  verify: {
    title: "Verifikasi Dokumen",
    validSummary: "Semua pemeriksaan lulus.",
    validMeaningTemplate:
      "Byte dokumen ini sama dengan yang ditandatangani oleh pemegang private key berfingerprint {fingerprint}. Ini bukan verifikasi identitas hukum penandatangan, dan waktu penandatanganan hanyalah klaim penandatangan.",
    invalidSummary:
      "Setidaknya satu pemeriksaan gagal. Dokumen, signature, atau kunci mungkin tidak sesuai.",
    unsupportedSummary:
      "Berkas signature tidak sesuai skema versi 1.0 atau memakai algoritma yang tidak didukung.",
    embeddedKeyWarning:
      "Public key ini diambil dari berkas signature itu sendiri dan belum dikonfirmasi lewat kanal independen. Cocokkan fingerprint dengan pemilik kunci melalui kanal lain yang Anda percaya.",
  },
  directory: {
    title: "Direktori Public Key",
    selfAssertedBanner:
      "Nama pemilik adalah klaim sendiri dan tidak diperiksa oleh aplikasi. Cocokkan fingerprint melalui kanal lain sebelum mengandalkan kunci ini.",
  },
  publishDialog: {
    title: "Publikasikan public key?",
    disclosure:
      "Data berikut akan dikirim ke direktori dan bersifat publik. Pada versi ini data tidak dapat ditarik kembali. Private key, dokumen, dan signature tidak dikirim.",
  },
  inspection: {
    howToRead:
      "Signature adalah pasangan bilangan (r, s) yang dibuat dengan private key dan diperiksa dengan public key. Signature bukan hasil enkripsi hash, dan hash tidak dapat dipulihkan dari signature. Yang ditandatangani adalah payload di bawah ini, yang memuat hash dokumen; ECDSA menghitung SHA-256 atas payload itu secara internal.",
  },
  buttons: {
    generateKeyPair: "Generate key pair",
    downloadPrivateKey: "Unduh private key",
    downloadPublicKey: "Unduh public key",
    clearSessionKey: "Hapus kunci dari sesi",
    publishPublicKey: "Publikasikan public key…",
    sign: "Tanda tangani",
    downloadSignature: "Unduh signature (.sig.json)",
    verify: "Verifikasi",
    search: "Cari",
    useForVerification: "Gunakan untuk verifikasi",
    clearSelection: "Hapus pilihan",
    cancel: "Batal",
    confirmPublish: "Ya, publikasikan",
  },
} as const;

// Katalog kode kesalahan ERR-01..ERR-25 (Req §9) dan pemetaan DOMException (CS §13).
// Pesan tidak boleh memuat private key, isi PEM, isi dokumen, stack trace, atau error.message mentah.

export type ErrorId =
  | "ERR-01"
  | "ERR-02"
  | "ERR-03"
  | "ERR-04"
  | "ERR-05"
  | "ERR-06"
  | "ERR-07"
  | "ERR-08"
  | "ERR-09"
  | "ERR-10"
  | "ERR-11"
  | "ERR-12"
  | "ERR-13"
  | "ERR-14"
  | "ERR-15"
  | "ERR-16"
  | "ERR-17"
  | "ERR-18"
  | "ERR-19"
  | "ERR-20"
  | "ERR-21"
  | "ERR-22"
  | "ERR-23"
  | "ERR-24"
  | "ERR-25";

export type SymbolicErrorCode =
  | "PRIVATE_KEY_INVALID"
  | "PUBLIC_KEY_INVALID"
  | "KEY_PAIR_MISMATCH"
  | "SIGNATURE_FORMAT_UNSUPPORTED"
  | "SIGNATURE_MALFORMED"
  | "DOCUMENT_HASH_MISMATCH"
  | "FILE_TYPE_UNSUPPORTED"
  | "FILE_TOO_LARGE"
  | "FILE_EMPTY"
  | "INPUT_MISSING"
  | "METADATA_INVALID"
  | "PUBLIC_KEY_NOT_FOUND"
  | "FINGERPRINT_MISMATCH"
  | "SIGNATURE_INVALID"
  | "DUPLICATE_FINGERPRINT"
  | "DIRECTORY_UNAVAILABLE"
  | "RATE_LIMITED"
  | "CRYPTO_UNSUPPORTED"
  | "CRYPTO_OPERATION_FAILED"
  | "REQUEST_INVALID"
  | "PAYLOAD_TOO_LARGE"
  | "FILE_READ_FAILED"
  | "DISPLAY_NAME_INVALID"
  | "DIRECTORY_RECORD_INCONSISTENT"
  | "INTERNAL_ERROR";

export interface ErrorCatalogEntry {
  readonly id: ErrorId;
  readonly code: SymbolicErrorCode;
  readonly message: string;
  readonly hint: string;
}

export const ERROR_CATALOG: Record<ErrorId, ErrorCatalogEntry> = {
  "ERR-01": {
    id: "ERR-01",
    code: "PRIVATE_KEY_INVALID",
    message: "Private key tidak valid atau formatnya tidak didukung.",
    hint: "Gunakan PEM berlabel PRIVATE KEY (PKCS#8) untuk kurva P-256, tidak terenkripsi.",
  },
  "ERR-02": {
    id: "ERR-02",
    code: "PUBLIC_KEY_INVALID",
    message: "Public key tidak valid atau bukan ECDSA P-256.",
    hint: "Gunakan PEM berlabel PUBLIC KEY (SPKI) P-256.",
  },
  "ERR-03": {
    id: "ERR-03",
    code: "KEY_PAIR_MISMATCH",
    message: "Private key dan public key bukan pasangan.",
    hint: "Periksa berkas kunci yang dipilih.",
  },
  "ERR-04": {
    id: "ERR-04",
    code: "SIGNATURE_FORMAT_UNSUPPORTED",
    message: "Format berkas signature tidak didukung.",
    hint: "Gunakan signature versi 1.0 buatan aplikasi ini.",
  },
  "ERR-05": {
    id: "ERR-05",
    code: "SIGNATURE_MALFORMED",
    message: "Nilai signature rusak atau panjangnya tidak sesuai.",
    hint: "Gunakan berkas signature asli.",
  },
  "ERR-06": {
    id: "ERR-06",
    code: "DOCUMENT_HASH_MISMATCH",
    message: "Hash dokumen tidak cocok dengan hash pada signature.",
    hint: "Dokumen berubah atau bukan dokumen yang ditandatangani.",
  },
  "ERR-07": {
    id: "ERR-07",
    code: "FILE_TYPE_UNSUPPORTED",
    message: "Jenis berkas tidak didukung.",
    hint: "Gunakan berkas dengan ekstensi .pdf, .docx, .png, .jpg, .jpeg, atau .txt.",
  },
  "ERR-08": {
    id: "ERR-08",
    code: "FILE_TOO_LARGE",
    message: "Ukuran berkas melebihi batas maksimum.",
    hint: "Pilih berkas berukuran maksimal 10 MB (10.485.760 byte).",
  },
  "ERR-09": {
    id: "ERR-09",
    code: "FILE_EMPTY",
    message: "Berkas kosong (0 byte) tidak dapat diproses.",
    hint: "Pilih berkas yang memiliki isi minimal 1 byte.",
  },
  "ERR-10": {
    id: "ERR-10",
    code: "INPUT_MISSING",
    message: "Masukan yang diperlukan belum lengkap.",
    hint: "Lengkapi seluruh bidang wajib sebelum melanjutkan.",
  },
  "ERR-11": {
    id: "ERR-11",
    code: "METADATA_INVALID",
    message: "Metadata signature berisi nilai yang tidak sah.",
    hint: "Gunakan berkas signature asli.",
  },
  "ERR-12": {
    id: "ERR-12",
    code: "PUBLIC_KEY_NOT_FOUND",
    message: "Public key tidak ditemukan di direktori.",
    hint: "Periksa pencarian atau pilih berkas public key lokal.",
  },
  "ERR-13": {
    id: "ERR-13",
    code: "FINGERPRINT_MISMATCH",
    message: "Fingerprint public key tidak cocok dengan signature.",
    hint: "Gunakan public key milik penandatangan.",
  },
  "ERR-14": {
    id: "ERR-14",
    code: "SIGNATURE_INVALID",
    message: "Signature tidak cocok dengan payload dan public key.",
    hint: "Periksa kesesuaian dokumen, signature, dan public key.",
  },
  "ERR-15": {
    id: "ERR-15",
    code: "DUPLICATE_FINGERPRINT",
    message: "Public key dengan fingerprint ini sudah dipublikasikan.",
    hint: "Gunakan kunci lain atau lihat entri yang sudah ada di direktori.",
  },
  "ERR-16": {
    id: "ERR-16",
    code: "DIRECTORY_UNAVAILABLE",
    message: "Layanan direktori tidak tersedia saat ini.",
    hint: "Coba lagi nanti atau gunakan berkas public key lokal.",
  },
  "ERR-17": {
    id: "ERR-17",
    code: "RATE_LIMITED",
    message: "Terlalu banyak permintaan ke direktori.",
    hint: "Tunggu beberapa saat sesuai waktu tunggu sebelum mencoba lagi.",
  },
  "ERR-18": {
    id: "ERR-18",
    code: "CRYPTO_UNSUPPORTED",
    message: "Fungsi kriptografi tidak tersedia.",
    hint: "Gunakan HTTPS dan Chrome/Edge/Firefox terbaru.",
  },
  "ERR-19": {
    id: "ERR-19",
    code: "CRYPTO_OPERATION_FAILED",
    message: "Operasi kriptografi gagal.",
    hint: "Coba lagi; jika berulang, muat ulang halaman.",
  },
  "ERR-20": {
    id: "ERR-20",
    code: "REQUEST_INVALID",
    message: "Permintaan publikasi ditolak karena data tidak sah.",
    hint: "Periksa nama tampilan dan berkas public key Anda.",
  },
  "ERR-21": {
    id: "ERR-21",
    code: "PAYLOAD_TOO_LARGE",
    message: "Ukuran permintaan melebihi batas maksimum server.",
    hint: "Pastikan public key PEM tidak melebihi batas ukuran.",
  },
  "ERR-22": {
    id: "ERR-22",
    code: "FILE_READ_FAILED",
    message: "Berkas gagal dibaca oleh browser.",
    hint: "Pilih ulang berkas dan pastikan berkas masih dapat diakses.",
  },
  "ERR-23": {
    id: "ERR-23",
    code: "DISPLAY_NAME_INVALID",
    message: "Nama tampilan tidak sah.",
    hint: "Gunakan 1–64 karakter tanpa karakter kontrol.",
  },
  "ERR-24": {
    id: "ERR-24",
    code: "DIRECTORY_RECORD_INCONSISTENT",
    message: "Data kunci dari direktori tidak konsisten dengan fingerprint-nya.",
    hint: "Jangan gunakan kunci ini; pilih berkas public key lokal yang terpercaya.",
  },
  "ERR-25": {
    id: "ERR-25",
    code: "INTERNAL_ERROR",
    message: "Terjadi kesalahan internal pada server direktori.",
    hint: "Coba lagi nanti atau gunakan berkas public key lokal.",
  },
};

export interface ErrorInfo {
  readonly id: ErrorId;
  readonly code: SymbolicErrorCode;
  readonly message: string;
  readonly hint: string;
}

export class CryptoError extends Error {
  readonly id: ErrorId;
  readonly code: SymbolicErrorCode;
  readonly hint: string;

  constructor(id: ErrorId, detailMessage?: string) {
    const entry = ERROR_CATALOG[id];
    const finalMessage = detailMessage
      ? `${entry.message} (${detailMessage})`
      : entry.message;
    super(finalMessage);
    this.name = "CryptoError";
    this.id = entry.id;
    this.code = entry.code;
    this.hint = entry.hint;
  }

  toErrorInfo(): ErrorInfo {
    return {
      id: this.id,
      code: this.code,
      message: this.message,
      hint: this.hint,
    };
  }
}

export function createCryptoError(
  id: ErrorId,
  detailMessage?: string,
): CryptoError {
  return new CryptoError(id, detailMessage);
}

export type DomErrorContext =
  | "import-pkcs8"
  | "import-spki-choice"
  | "import-spki-embedded"
  | "probe"
  | "general";

function getErrorName(err: unknown): string | undefined {
  if (typeof err === "object" && err !== null && "name" in err) {
    const name = (err as { name: unknown }).name;
    if (typeof name === "string") {
      return name;
    }
  }
  return undefined;
}

// Memetakan DOMException Web Crypto tanpa mengekspos error.message mentah (CS §13.3).
export function mapDomException(
  err: unknown,
  context: DomErrorContext,
): CryptoError {
  if (err instanceof CryptoError) {
    return err;
  }

  const name = getErrorName(err);

  if (name === "DataError") {
    switch (context) {
      case "import-pkcs8":
        return createCryptoError("ERR-01");
      case "import-spki-choice":
        return createCryptoError("ERR-02");
      case "import-spki-embedded":
        return createCryptoError("ERR-11", "kunci publik tertanam tidak valid");
      default:
        return createCryptoError("ERR-19");
    }
  }

  if (name === "NotSupportedError") {
    if (context === "probe") {
      return createCryptoError("ERR-18");
    }
    return createCryptoError("ERR-19");
  }

  if (
    name === "InvalidAccessError" ||
    name === "OperationError" ||
    name === "SyntaxError" ||
    name === "TypeError"
  ) {
    if (context === "probe") {
      return createCryptoError("ERR-18");
    }
    return createCryptoError("ERR-19");
  }

  if (context === "probe") {
    return createCryptoError("ERR-18");
  }

  return createCryptoError("ERR-19");
}

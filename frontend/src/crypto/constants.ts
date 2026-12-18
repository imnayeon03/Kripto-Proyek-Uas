// Konstanta normatif kriptografi dan format (CS §3, §7, §8, §15).
// Algoritma/kurva hanya boleh berasal dari konstanta ini, bukan input (CR-21).

export const ALGORITHM = "ECDSA" as const;
export const CURVE = "P-256" as const;
export const HASH_ALGORITHM = "SHA-256" as const;
export const FORMAT_VERSION = "1.0" as const;

export const DOCUMENT_HASH_ENCODING = "hex" as const;
export const SIGNATURE_ENCODING = "IEEE-P1363" as const;
export const SIGNATURE_FORMAT = "base64url" as const;

export const SPKI_DER_BYTE_LENGTH = 91;
export const SHA256_BYTE_LENGTH = 32;
export const SIGNATURE_BYTE_LENGTH = 64;
export const SIGNATURE_BASE64URL_LENGTH = 86;

export const MAX_DOCUMENT_BYTES = 10_485_760; // 10 MiB (FR-04.01)
export const MAX_SIGNATURE_FILE_BYTES = 65_536; // 64 KiB (CS §7.1)
export const MAX_PEM_FILE_BYTES = 4_096; // 4 KiB (CS §4.3)

export const DISPLAY_NAME_MIN_CODE_POINTS = 1;
export const DISPLAY_NAME_MAX_CODE_POINTS = 64;

export const PEM_PRIVATE_LABEL = "PRIVATE KEY" as const;
export const PEM_PUBLIC_LABEL = "PUBLIC KEY" as const;

export const HEX_64_LOWER_REGEX = /^[0-9a-f]{64}$/;
export const TIMESTAMP_ISO_UTC_MS_REGEX =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
export const BASE64URL_CHARS_REGEX = /^[A-Za-z0-9_-]+$/;
export const SIGNATURE_CANONICAL_FINAL_CHARS = new Set(["A", "Q", "g", "w"]);

export const ALLOWED_DOCUMENT_EXTENSIONS = [
  ".pdf",
  ".docx",
  ".png",
  ".jpg",
  ".jpeg",
  ".txt",
] as const;

export const ECDSA_KEY_GEN_PARAMS = {
  name: ALGORITHM,
  namedCurve: CURVE,
} as const;

export const ECDSA_SIGN_PARAMS = {
  name: ALGORITHM,
  hash: HASH_ALGORITHM,
} as const;

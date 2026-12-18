// Tipe, pembangun, dan validator ketat berkas detached signature JSON v1.0 (CS §7, DR-04, DR-05).

import {
  ALGORITHM,
  BASE64URL_CHARS_REGEX,
  CURVE,
  DOCUMENT_HASH_ENCODING,
  FORMAT_VERSION,
  HASH_ALGORITHM,
  HEX_64_LOWER_REGEX,
  PEM_PUBLIC_LABEL,
  SIGNATURE_BASE64URL_LENGTH,
  SIGNATURE_BYTE_LENGTH,
  SIGNATURE_CANONICAL_FINAL_CHARS,
  SIGNATURE_ENCODING,
  SIGNATURE_FORMAT,
  SPKI_DER_BYTE_LENGTH,
} from "./constants.ts";
import { base64urlDecodeStrict } from "./encoding.ts";
import { CryptoError, createCryptoError } from "./errors.ts";
import { isValidDisplayName, isValidTimestamp } from "./payload.ts";
import { pemToDer } from "./pem.ts";

export interface DetachedSignatureFile {
  readonly formatVersion: typeof FORMAT_VERSION;
  readonly documentHash: {
    readonly algorithm: typeof HASH_ALGORITHM;
    readonly encoding: typeof DOCUMENT_HASH_ENCODING;
    readonly value: string;
  };
  readonly signatureAlgorithm: typeof ALGORITHM;
  readonly hashAlgorithm: typeof HASH_ALGORITHM;
  readonly curve: typeof CURVE;
  readonly timestamp: string;
  readonly signer: {
    readonly displayName: string;
    readonly publicKeyFingerprint: string;
    readonly publicKeyPem: string;
  };
  readonly signature: {
    readonly encoding: typeof SIGNATURE_ENCODING;
    readonly format: typeof SIGNATURE_FORMAT;
    readonly value: string;
  };
}

export type ParseSignatureResult =
  | { readonly kind: "ok"; readonly meta: DetachedSignatureFile }
  | { readonly kind: "format-unsupported"; readonly error: CryptoError };

export interface MetadataValidationResult {
  readonly passed: boolean;
  readonly documentHashFormatValid: boolean;
  readonly fingerprintFormatValid: boolean;
  readonly timestampValid: boolean;
  readonly displayNameValid: boolean;
  readonly embeddedPemFormatValid: boolean;
  readonly signatureBytes: Uint8Array | null;
  readonly errors: readonly CryptoError[];
}

const ROOT_KEYS = [
  "formatVersion",
  "documentHash",
  "signatureAlgorithm",
  "hashAlgorithm",
  "curve",
  "timestamp",
  "signer",
  "signature",
] as const;

const DOCUMENT_HASH_KEYS = ["algorithm", "encoding", "value"] as const;
const SIGNER_KEYS = [
  "displayName",
  "publicKeyFingerprint",
  "publicKeyPem",
] as const;
const SIGNATURE_KEYS = ["encoding", "format", "value"] as const;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasExactKeys(
  obj: Record<string, unknown>,
  expected: readonly string[],
): boolean {
  const keys = Object.keys(obj);
  if (keys.length !== expected.length) {
    return false;
  }
  const allowed = new Set(expected);
  for (const key of keys) {
    if (!allowed.has(key)) {
      return false;
    }
  }
  return true;
}

export function buildSignatureFile(params: {
  readonly documentHash: string;
  readonly timestamp: string;
  readonly displayName: string;
  readonly publicKeyFingerprint: string;
  readonly publicKeyPem: string;
  readonly signatureBase64url: string;
}): DetachedSignatureFile {
  return {
    formatVersion: FORMAT_VERSION,
    documentHash: {
      algorithm: HASH_ALGORITHM,
      encoding: DOCUMENT_HASH_ENCODING,
      value: params.documentHash,
    },
    signatureAlgorithm: ALGORITHM,
    hashAlgorithm: HASH_ALGORITHM,
    curve: CURVE,
    timestamp: params.timestamp,
    signer: {
      displayName: params.displayName,
      publicKeyFingerprint: params.publicKeyFingerprint,
      publicKeyPem: params.publicKeyPem,
    },
    signature: {
      encoding: SIGNATURE_ENCODING,
      format: SIGNATURE_FORMAT,
      value: params.signatureBase64url,
    },
  };
}

export function stringifySignatureFile(file: DetachedSignatureFile): string {
  return JSON.stringify(file, null, 2) + "\n";
}

export function parseSignatureJson(text: string): ParseSignatureResult {
  if (text.startsWith("\uFEFF")) {
    return {
      kind: "format-unsupported",
      error: createCryptoError("ERR-04", "BOM UTF-8 tidak didukung"),
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return {
      kind: "format-unsupported",
      error: createCryptoError("ERR-04", "berkas bukan JSON yang valid"),
    };
  }

  if (!isPlainObject(parsed) || !hasExactKeys(parsed, ROOT_KEYS)) {
    return {
      kind: "format-unsupported",
      error: createCryptoError(
        "ERR-04",
        "struktur objek akar tidak sesuai skema v1.0",
      ),
    };
  }

  if (parsed.formatVersion !== FORMAT_VERSION) {
    return {
      kind: "format-unsupported",
      error: createCryptoError("ERR-04", "formatVersion harus 1.0"),
    };
  }

  if (
    parsed.signatureAlgorithm !== ALGORITHM ||
    parsed.hashAlgorithm !== HASH_ALGORITHM ||
    parsed.curve !== CURVE
  ) {
    return {
      kind: "format-unsupported",
      error: createCryptoError(
        "ERR-04",
        "algoritma atau kurva di luar allowlist",
      ),
    };
  }

  if (typeof parsed.timestamp !== "string") {
    return {
      kind: "format-unsupported",
      error: createCryptoError("ERR-04", "tipe field timestamp tidak valid"),
    };
  }

  const docHash = parsed.documentHash;
  if (
    !isPlainObject(docHash) ||
    !hasExactKeys(docHash, DOCUMENT_HASH_KEYS) ||
    docHash.algorithm !== HASH_ALGORITHM ||
    docHash.encoding !== DOCUMENT_HASH_ENCODING ||
    typeof docHash.value !== "string"
  ) {
    return {
      kind: "format-unsupported",
      error: createCryptoError(
        "ERR-04",
        "struktur documentHash tidak sesuai skema v1.0",
      ),
    };
  }

  const signer = parsed.signer;
  if (
    !isPlainObject(signer) ||
    !hasExactKeys(signer, SIGNER_KEYS) ||
    typeof signer.displayName !== "string" ||
    typeof signer.publicKeyFingerprint !== "string" ||
    typeof signer.publicKeyPem !== "string"
  ) {
    return {
      kind: "format-unsupported",
      error: createCryptoError(
        "ERR-04",
        "struktur signer tidak sesuai skema v1.0",
      ),
    };
  }

  const sig = parsed.signature;
  if (
    !isPlainObject(sig) ||
    !hasExactKeys(sig, SIGNATURE_KEYS) ||
    sig.encoding !== SIGNATURE_ENCODING ||
    sig.format !== SIGNATURE_FORMAT ||
    typeof sig.value !== "string"
  ) {
    return {
      kind: "format-unsupported",
      error: createCryptoError(
        "ERR-04",
        "struktur signature tidak sesuai skema v1.0",
      ),
    };
  }

  return {
    kind: "ok",
    meta: {
      formatVersion: FORMAT_VERSION,
      documentHash: {
        algorithm: HASH_ALGORITHM,
        encoding: DOCUMENT_HASH_ENCODING,
        value: docHash.value,
      },
      signatureAlgorithm: ALGORITHM,
      hashAlgorithm: HASH_ALGORITHM,
      curve: CURVE,
      timestamp: parsed.timestamp,
      signer: {
        displayName: signer.displayName,
        publicKeyFingerprint: signer.publicKeyFingerprint,
        publicKeyPem: signer.publicKeyPem,
      },
      signature: {
        encoding: SIGNATURE_ENCODING,
        format: SIGNATURE_FORMAT,
        value: sig.value,
      },
    },
  };
}

export function decodeCanonicalSignatureValue(value: string): Uint8Array | null {
  if (
    value.length !== SIGNATURE_BASE64URL_LENGTH ||
    !BASE64URL_CHARS_REGEX.test(value)
  ) {
    return null;
  }
  const lastChar = value.charAt(value.length - 1);
  if (!SIGNATURE_CANONICAL_FINAL_CHARS.has(lastChar)) {
    return null;
  }
  try {
    const bytes = base64urlDecodeStrict(value);
    if (bytes.byteLength !== SIGNATURE_BYTE_LENGTH) {
      return null;
    }
    return bytes;
  } catch {
    return null;
  }
}

export function validateMetadataValues(
  meta: DetachedSignatureFile,
): MetadataValidationResult {
  const errors: CryptoError[] = [];

  const documentHashFormatValid = HEX_64_LOWER_REGEX.test(
    meta.documentHash.value,
  );
  if (!documentHashFormatValid) {
    errors.push(
      createCryptoError(
        "ERR-11",
        "documentHash.value harus 64 karakter hex lowercase",
      ),
    );
  }

  const timestampValid = isValidTimestamp(meta.timestamp);
  if (!timestampValid) {
    errors.push(
      createCryptoError(
        "ERR-11",
        "timestamp harus ISO 8601 UTC valid dengan milidetik",
      ),
    );
  }

  // Verifikator tidak menormalkan NFC pada displayName (A-06).
  const displayNameValid = isValidDisplayName(meta.signer.displayName);
  if (!displayNameValid) {
    errors.push(
      createCryptoError(
        "ERR-11",
        "signer.displayName harus 1–64 karakter tanpa karakter kontrol",
      ),
    );
  }

  const fingerprintFormatValid = HEX_64_LOWER_REGEX.test(
    meta.signer.publicKeyFingerprint,
  );
  if (!fingerprintFormatValid) {
    errors.push(
      createCryptoError(
        "ERR-11",
        "signer.publicKeyFingerprint harus 64 karakter hex lowercase",
      ),
    );
  }

  let embeddedPemFormatValid = false;
  try {
    const der = pemToDer(PEM_PUBLIC_LABEL, meta.signer.publicKeyPem, "ERR-11");
    if (der.byteLength === SPKI_DER_BYTE_LENGTH) {
      embeddedPemFormatValid = true;
    } else {
      errors.push(
        createCryptoError(
          "ERR-11",
          "signer.publicKeyPem harus SPKI P-256 91 byte",
        ),
      );
    }
  } catch (err) {
    errors.push(
      err instanceof CryptoError
        ? err
        : createCryptoError("ERR-11", "signer.publicKeyPem tidak valid"),
    );
  }

  const signatureBytes = decodeCanonicalSignatureValue(meta.signature.value);
  if (!signatureBytes) {
    errors.push(createCryptoError("ERR-05"));
  }

  return {
    passed: errors.length === 0,
    documentHashFormatValid,
    fingerprintFormatValid,
    timestampValid,
    displayNameValid,
    embeddedPemFormatValid,
    signatureBytes,
    errors,
  };
}

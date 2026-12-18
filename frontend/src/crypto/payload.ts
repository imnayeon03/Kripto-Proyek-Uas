// Pembangun payload kanonis tunggal untuk signing dan verifikasi (CS §8, CR-11..13, SP-CAN).

import {
  ALGORITHM,
  CURVE,
  DISPLAY_NAME_MAX_CODE_POINTS,
  DISPLAY_NAME_MIN_CODE_POINTS,
  FORMAT_VERSION,
  HASH_ALGORITHM,
  HEX_64_LOWER_REGEX,
  TIMESTAMP_ISO_UTC_MS_REGEX,
} from "./constants.ts";
import { utf8Encode } from "./encoding.ts";
import { createCryptoError } from "./errors.ts";

// Unicode Cc (U+0000..001F, U+007F..009F), Zl (U+2028), Zp (U+2029) dilarang (CS §7.4).
const FORBIDDEN_DISPLAY_NAME_CHARS_REGEX = /[\p{Cc}\p{Zl}\p{Zp}]/u;

export interface CanonicalPayloadFields {
  readonly formatVersion: typeof FORMAT_VERSION;
  readonly documentHash: string;
  readonly hashAlgorithm: typeof HASH_ALGORITHM;
  readonly signatureAlgorithm: typeof ALGORITHM;
  readonly curve: typeof CURVE;
  readonly timestamp: string;
  readonly signerDisplayName: string;
  readonly publicKeyFingerprint: string;
}

export interface CanonicalPayload {
  readonly text: string;
  readonly bytes: Uint8Array;
}

export function isValidTimestamp(ts: string): boolean {
  if (!TIMESTAMP_ISO_UTC_MS_REGEX.test(ts)) {
    return false;
  }
  const date = new Date(ts);
  if (Number.isNaN(date.getTime())) {
    return false;
  }
  return date.toISOString() === ts;
}

export function isValidDisplayName(name: string): boolean {
  if (!name.isWellFormed()) {
    return false;
  }
  if (name.trim().length === 0) {
    return false;
  }
  if (FORBIDDEN_DISPLAY_NAME_CHARS_REGEX.test(name)) {
    return false;
  }
  const codePointCount = [...name].length;
  return (
    codePointCount >= DISPLAY_NAME_MIN_CODE_POINTS &&
    codePointCount <= DISPLAY_NAME_MAX_CODE_POINTS
  );
}

// Normalisasi trim + NFC hanya diterapkan saat input signing/publikasi, bukan saat verifikasi (A-06).
export function normalizeDisplayName(rawName: string): string {
  if (!rawName.isWellFormed()) {
    throw createCryptoError(
      "ERR-23",
      "memuat karakter Unicode surrogate tidak valid",
    );
  }
  const normalized = rawName.trim().normalize("NFC");
  if (!isValidDisplayName(normalized)) {
    throw createCryptoError(
      "ERR-23",
      "panjang harus 1–64 karakter dan tanpa karakter kontrol",
    );
  }
  return normalized;
}

export function buildCanonicalPayload(
  fields: CanonicalPayloadFields,
): CanonicalPayload {
  if (
    fields.formatVersion !== FORMAT_VERSION ||
    fields.hashAlgorithm !== HASH_ALGORITHM ||
    fields.signatureAlgorithm !== ALGORITHM ||
    fields.curve !== CURVE
  ) {
    throw createCryptoError("ERR-04");
  }

  if (!HEX_64_LOWER_REGEX.test(fields.documentHash)) {
    throw createCryptoError("ERR-11", "documentHash harus 64 hex lowercase");
  }

  if (!HEX_64_LOWER_REGEX.test(fields.publicKeyFingerprint)) {
    throw createCryptoError(
      "ERR-11",
      "publicKeyFingerprint harus 64 hex lowercase",
    );
  }

  if (!isValidTimestamp(fields.timestamp)) {
    throw createCryptoError(
      "ERR-11",
      "timestamp harus ISO 8601 UTC dengan milidetik",
    );
  }

  if (!isValidDisplayName(fields.signerDisplayName)) {
    throw createCryptoError(
      "ERR-11",
      "signerDisplayName harus 1–64 karakter tanpa karakter kontrol",
    );
  }

  // Perakitan eksplisit urutan 8 field; DILARANG JSON.stringify(objek) (SP-CAN-04).
  const text =
    '{"formatVersion":' +
    JSON.stringify(fields.formatVersion) +
    ',"documentHash":' +
    JSON.stringify(fields.documentHash) +
    ',"hashAlgorithm":' +
    JSON.stringify(fields.hashAlgorithm) +
    ',"signatureAlgorithm":' +
    JSON.stringify(fields.signatureAlgorithm) +
    ',"curve":' +
    JSON.stringify(fields.curve) +
    ',"timestamp":' +
    JSON.stringify(fields.timestamp) +
    ',"signerDisplayName":' +
    JSON.stringify(fields.signerDisplayName) +
    ',"publicKeyFingerprint":' +
    JSON.stringify(fields.publicKeyFingerprint) +
    "}";

  const bytes = utf8Encode(text);
  return { text, bytes };
}

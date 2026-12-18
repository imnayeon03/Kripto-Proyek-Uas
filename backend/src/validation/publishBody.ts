// Validasi body POST /api/v1/public-keys (tepat 5 field, DR-05, Arch §7.3, §10.2).

import { AppError } from "../errors/AppError.ts";
import type { PublishRequest } from "../types/publicKey.ts";
import { validateAndParsePublicKeyPem } from "./publicKeyPem.ts";

const EXPECTED_KEYS = [
  "displayName",
  "publicKeyPem",
  "fingerprint",
  "algorithm",
  "curve",
] as const;

const FINGERPRINT_REGEX = /^[0-9a-f]{64}$/;
const FORBIDDEN_NAME_CHARS_REGEX = /[\p{Cc}\p{Zl}\p{Zp}]/u;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalizeAndValidateDisplayName(raw: string): string {
  if (!raw.isWellFormed()) {
    throw new AppError(
      "REQUEST_INVALID",
      400,
      "displayName memuat karakter Unicode tidak valid.",
    );
  }
  const normalized = raw.trim().normalize("NFC");
  if (
    normalized.length === 0 ||
    FORBIDDEN_NAME_CHARS_REGEX.test(normalized)
  ) {
    throw new AppError(
      "REQUEST_INVALID",
      400,
      "displayName harus 1–64 karakter tanpa karakter kontrol.",
    );
  }
  const codePoints = [...normalized].length;
  if (codePoints < 1 || codePoints > 64) {
    throw new AppError(
      "REQUEST_INVALID",
      400,
      "displayName harus 1–64 code point.",
    );
  }
  return normalized;
}

export function validatePublishBody(body: unknown): PublishRequest {
  if (!isPlainObject(body)) {
    throw new AppError(
      "REQUEST_INVALID",
      400,
      "Body permintaan harus berupa objek JSON.",
    );
  }

  const keys = Object.keys(body);
  const allowedSet = new Set<string>(EXPECTED_KEYS);
  if (
    keys.length !== EXPECTED_KEYS.length ||
    keys.some((k) => !allowedSet.has(k))
  ) {
    throw new AppError(
      "REQUEST_INVALID",
      400,
      "Body publikasi harus memuat tepat lima field yang diizinkan.",
    );
  }

  for (const key of EXPECTED_KEYS) {
    if (typeof body[key] !== "string") {
      throw new AppError(
        "REQUEST_INVALID",
        400,
        `Field ${key} harus bertipe string.`,
      );
    }
    if (/PRIVATE\s+KEY/i.test(body[key] as string)) {
      throw new AppError(
        "REQUEST_INVALID",
        400,
        "Permintaan ditolak: penanda PRIVATE KEY dilarang dikirim ke server.",
      );
    }
  }

  const rawDisplayName = body.displayName as string;
  const rawPublicKeyPem = body.publicKeyPem as string;
  const rawFingerprint = body.fingerprint as string;
  const rawAlgorithm = body.algorithm as string;
  const rawCurve = body.curve as string;

  if (rawAlgorithm !== "ECDSA" || rawCurve !== "P-256") {
    throw new AppError(
      "REQUEST_INVALID",
      400,
      "Algoritma harus ECDSA dan kurva harus P-256.",
    );
  }

  if (!FINGERPRINT_REGEX.test(rawFingerprint)) {
    throw new AppError(
      "REQUEST_INVALID",
      400,
      "Format fingerprint harus 64 karakter hex lowercase.",
    );
  }

  const displayName = normalizeAndValidateDisplayName(rawDisplayName);
  const parsedKey = validateAndParsePublicKeyPem(rawPublicKeyPem);

  if (parsedKey.computedFingerprint !== rawFingerprint) {
    throw new AppError(
      "REQUEST_INVALID",
      400,
      "Fingerprint tidak cocok dengan SHA-256 DER SPKI public key.",
    );
  }

  return {
    displayName,
    publicKeyPem: parsedKey.canonicalPem,
    fingerprint: parsedKey.computedFingerprint,
    algorithm: "ECDSA",
    curve: "P-256",
  };
}

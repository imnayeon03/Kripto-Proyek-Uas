// Pembungkus dan pembuka PEM RFC 7468 (CR-08, CS §3.5, §4.3, §15.2).

import { MAX_PEM_FILE_BYTES } from "./constants.ts";
import { base64DecodeStrict, base64Encode, utf8Encode } from "./encoding.ts";
import { type ErrorId, createCryptoError } from "./errors.ts";

export function derToPem(label: string, der: Uint8Array): string {
  const b64 = base64Encode(der);
  const lines: string[] = [];
  for (let i = 0; i < b64.length; i += 64) {
    lines.push(b64.slice(i, i + 64));
  }
  return `-----BEGIN ${label}-----\n${lines.join("\n")}\n-----END ${label}-----\n`;
}

export function pemToDer(
  expectedLabel: "PRIVATE KEY" | "PUBLIC KEY",
  pemText: string,
  errorId?: ErrorId,
): Uint8Array {
  const targetErrorId: ErrorId =
    errorId ?? (expectedLabel === "PRIVATE KEY" ? "ERR-01" : "ERR-02");

  if (!pemText.isWellFormed()) {
    throw createCryptoError(targetErrorId);
  }

  if (utf8Encode(pemText).byteLength > MAX_PEM_FILE_BYTES) {
    throw createCryptoError(targetErrorId);
  }

  const normalized = pemText.replace(/\r\n/g, "\n").trim();
  if (normalized.length === 0 || normalized.includes("\r")) {
    throw createCryptoError(targetErrorId);
  }

  const lines = normalized.split("\n");
  if (lines.length < 3) {
    throw createCryptoError(targetErrorId);
  }

  const expectedHeader = `-----BEGIN ${expectedLabel}-----`;
  const expectedFooter = `-----END ${expectedLabel}-----`;

  if (lines[0]!.trim() !== expectedHeader) {
    throw createCryptoError(targetErrorId);
  }
  if (lines[lines.length - 1]!.trim() !== expectedFooter) {
    throw createCryptoError(targetErrorId);
  }

  const bodyChunks: string[] = [];
  for (let i = 1; i < lines.length - 1; i++) {
    const line = lines[i]!;
    if (line.includes("-----BEGIN") || line.includes("-----END")) {
      throw createCryptoError(targetErrorId);
    }
    const stripped = line.replace(/\s+/g, "");
    if (stripped.length > 0) {
      bodyChunks.push(stripped);
    }
  }

  const body = bodyChunks.join("");
  if (body.length === 0) {
    throw createCryptoError(targetErrorId);
  }

  try {
    return base64DecodeStrict(body);
  } catch {
    throw createCryptoError(targetErrorId);
  }
}

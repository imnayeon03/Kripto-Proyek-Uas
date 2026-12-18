// Validasi dan kanonikalisasi SPKI ECDSA P-256 dengan node:crypto (Arch §7.3, CS §15.3).

import crypto from "node:crypto";
import { AppError } from "../errors/AppError.ts";

const MAX_PEM_BYTES = 4096;
const SPKI_DER_LENGTH = 91;
const STRICT_BASE64_REGEX =
  /^([A-Za-z0-9+/]{4})*([A-Za-z0-9+/]{4}|[A-Za-z0-9+/]{3}=|[A-Za-z0-9+/]{2}==)$/;

export interface ParsedPublicKey {
  readonly canonicalPem: string;
  readonly computedFingerprint: string;
}

function derToCanonicalPem(der: Buffer): string {
  const b64 = der.toString("base64");
  const lines: string[] = [];
  for (let i = 0; i < b64.length; i += 64) {
    lines.push(b64.slice(i, i + 64));
  }
  return `-----BEGIN PUBLIC KEY-----\n${lines.join("\n")}\n-----END PUBLIC KEY-----\n`;
}

export function validateAndParsePublicKeyPem(rawPem: string): ParsedPublicKey {
  if (!rawPem.isWellFormed()) {
    throw new AppError(
      "REQUEST_INVALID",
      400,
      "Public key PEM memuat karakter Unicode tidak valid.",
    );
  }

  if (Buffer.byteLength(rawPem, "utf8") > MAX_PEM_BYTES) {
    throw new AppError(
      "REQUEST_INVALID",
      400,
      "Ukuran public key PEM melebihi batas 4.096 byte.",
    );
  }

  if (/PRIVATE\s+KEY/i.test(rawPem)) {
    throw new AppError(
      "REQUEST_INVALID",
      400,
      "Permintaan ditolak: private key tidak boleh dikirim ke server.",
    );
  }

  const normalized = rawPem.replace(/\r\n/g, "\n").trim();
  if (normalized.length === 0 || normalized.includes("\r")) {
    throw new AppError(
      "REQUEST_INVALID",
      400,
      "Format public key PEM tidak valid.",
    );
  }

  const lines = normalized.split("\n");
  if (
    lines.length < 3 ||
    lines[0]?.trim() !== "-----BEGIN PUBLIC KEY-----" ||
    lines[lines.length - 1]?.trim() !== "-----END PUBLIC KEY-----"
  ) {
    throw new AppError(
      "REQUEST_INVALID",
      400,
      "Public key harus berbentuk tepat satu blok PEM berlabel PUBLIC KEY.",
    );
  }

  const bodyChunks: string[] = [];
  for (let i = 1; i < lines.length - 1; i++) {
    const line = lines[i]!;
    if (line.includes("-----BEGIN") || line.includes("-----END")) {
      throw new AppError(
        "REQUEST_INVALID",
        400,
        "Public key harus berbentuk tepat satu blok PEM.",
      );
    }
    const stripped = line.replace(/\s+/g, "");
    if (stripped.length > 0) {
      bodyChunks.push(stripped);
    }
  }

  const body = bodyChunks.join("");
  if (body.length === 0 || !STRICT_BASE64_REGEX.test(body)) {
    throw new AppError(
      "REQUEST_INVALID",
      400,
      "Isi Base64 pada public key PEM tidak valid.",
    );
  }

  const der = Buffer.from(body, "base64");
  if (der.toString("base64") !== body || der.length !== SPKI_DER_LENGTH) {
    throw new AppError(
      "REQUEST_INVALID",
      400,
      "Public key SPKI harus berstruktur P-256 kanonis (91 byte DER).",
    );
  }

  let keyObj: crypto.KeyObject;
  try {
    keyObj = crypto.createPublicKey({
      key: der,
      format: "der",
      type: "spki",
    });
  } catch {
    throw new AppError(
      "REQUEST_INVALID",
      400,
      "Public key SPKI tidak dapat di-parse.",
    );
  }

  if (
    keyObj.asymmetricKeyType !== "ec" ||
    keyObj.asymmetricKeyDetails?.namedCurve !== "prime256v1"
  ) {
    throw new AppError(
      "REQUEST_INVALID",
      400,
      "Public key harus menggunakan algoritma ECDSA kurva P-256 (prime256v1).",
    );
  }

  const reExported = keyObj.export({ type: "spki", format: "der" });
  if (
    !Buffer.isBuffer(reExported) ||
    reExported.length !== SPKI_DER_LENGTH ||
    !reExported.equals(der)
  ) {
    throw new AppError(
      "REQUEST_INVALID",
      400,
      "Public key SPKI bukan representasi kanonis 91 byte.",
    );
  }

  const computedFingerprint = crypto
    .createHash("sha256")
    .update(reExported)
    .digest("hex");

  return {
    canonicalPem: derToCanonicalPem(reExported),
    computedFingerprint,
  };
}

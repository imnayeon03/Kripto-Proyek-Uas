// Hashing SHA-256 hanya melalui Web Crypto API (CS §5, CR-01, CR-22).

import { SHA256_BYTE_LENGTH } from "./constants.ts";
import { bytesToHex, toArrayBuffer } from "./encoding.ts";
import { createCryptoError, mapDomException } from "./errors.ts";

export async function sha256Bytes(bytes: Uint8Array): Promise<Uint8Array> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw createCryptoError("ERR-18");
  }
  try {
    const digest = await subtle.digest("SHA-256", toArrayBuffer(bytes));
    const out = new Uint8Array(digest);
    if (out.byteLength !== SHA256_BYTE_LENGTH) {
      throw createCryptoError("ERR-19");
    }
    return out;
  } catch (err) {
    throw mapDomException(err, "general");
  }
}

export async function sha256Hex(bytes: Uint8Array): Promise<string> {
  return bytesToHex(await sha256Bytes(bytes));
}

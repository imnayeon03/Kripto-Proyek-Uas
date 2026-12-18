// Pemeriksaan secure context dan dukungan Web Crypto ECDSA P-256 (NFR-SEC-02, ERR-18).

import { ECDSA_KEY_GEN_PARAMS } from "./constants.ts";
import { createCryptoError, mapDomException } from "./errors.ts";

export async function assertCryptoSupported(): Promise<void> {
  // Di browser isSecureContext bertipe boolean; di Node.js test bernilai undefined.
  if (
    typeof globalThis.isSecureContext === "boolean" &&
    !globalThis.isSecureContext
  ) {
    throw createCryptoError("ERR-18");
  }

  const subtle = globalThis.crypto?.subtle;
  if (
    !subtle ||
    typeof subtle.generateKey !== "function" ||
    typeof subtle.digest !== "function" ||
    typeof subtle.sign !== "function" ||
    typeof subtle.verify !== "function" ||
    typeof subtle.importKey !== "function" ||
    typeof subtle.exportKey !== "function"
  ) {
    throw createCryptoError("ERR-18");
  }

  try {
    await subtle.generateKey(ECDSA_KEY_GEN_PARAMS, false, ["sign", "verify"]);
  } catch (err) {
    throw mapDomException(err, "probe");
  }
}

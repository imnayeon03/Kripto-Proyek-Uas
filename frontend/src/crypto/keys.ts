// Pembangkitan, impor, ekspor PEM, dan fingerprint kunci ECDSA P-256 (CS §4, §9, CR-05..09, CS-03).

import {
  ECDSA_KEY_GEN_PARAMS,
  PEM_PRIVATE_LABEL,
  PEM_PUBLIC_LABEL,
  SPKI_DER_BYTE_LENGTH,
} from "./constants.ts";
import { bytesEqual, toArrayBuffer } from "./encoding.ts";
import { createCryptoError, mapDomException } from "./errors.ts";
import { sha256Hex } from "./hash.ts";
import { derToPem, pemToDer } from "./pem.ts";
import { assertCryptoSupported } from "./support.ts";

export interface GeneratedKeyMaterial {
  readonly signingKey: CryptoKey;
  readonly publicKeyPem: string;
  readonly publicKeyFingerprint: string;
  readonly privateKeyBlob: Blob;
}

export interface ImportedPublicKey {
  readonly publicKey: CryptoKey;
  readonly spkiDer: Uint8Array;
  readonly fingerprint: string;
  readonly canonicalPem: string;
}

export type PublicKeyImportContext = "choice" | "embedded";

export async function generateKeyMaterial(): Promise<GeneratedKeyMaterial> {
  await assertCryptoSupported();
  const subtle = globalThis.crypto.subtle;

  try {
    // extractable=true hanya untuk mengekspor PKCS#8 dan SPKI; referensi pasangan tidak disimpan (SP-KEY-07).
    const pair = await subtle.generateKey(ECDSA_KEY_GEN_PARAMS, true, [
      "sign",
      "verify",
    ]);

    const pkcs8Buffer = await subtle.exportKey("pkcs8", pair.privateKey);
    const spkiBuffer = await subtle.exportKey("spki", pair.publicKey);

    const pkcs8Der = new Uint8Array(pkcs8Buffer);
    const spkiDer = new Uint8Array(spkiBuffer);

    if (spkiDer.byteLength !== SPKI_DER_BYTE_LENGTH) {
      throw createCryptoError("ERR-19");
    }

    const privateKeyBlob = new Blob(
      [derToPem(PEM_PRIVATE_LABEL, pkcs8Der)],
      { type: "application/x-pem-file" },
    );
    const publicKeyPem = derToPem(PEM_PUBLIC_LABEL, spkiDer);
    const publicKeyFingerprint = await sha256Hex(spkiDer);

    // Re-import PKCS#8 sebagai kunci non-extractable (CR-20, SP-KEY-06).
    const signingKey = await subtle.importKey(
      "pkcs8",
      toArrayBuffer(pkcs8Der),
      ECDSA_KEY_GEN_PARAMS,
      false,
      ["sign"],
    );

    if (signingKey.extractable !== false) {
      throw createCryptoError("ERR-19");
    }

    return {
      signingKey,
      publicKeyPem,
      publicKeyFingerprint,
      privateKeyBlob,
    };
  } catch (err) {
    throw mapDomException(err, "general");
  }
}

export async function importSigningKey(
  privateKeyPem: string,
): Promise<CryptoKey> {
  await assertCryptoSupported();
  const der = pemToDer(PEM_PRIVATE_LABEL, privateKeyPem, "ERR-01");
  const subtle = globalThis.crypto.subtle;

  try {
    const key = await subtle.importKey(
      "pkcs8",
      toArrayBuffer(der),
      ECDSA_KEY_GEN_PARAMS,
      false,
      ["sign"],
    );
    if (key.extractable !== false || !key.usages.includes("sign")) {
      throw createCryptoError("ERR-01");
    }
    return key;
  } catch (err) {
    throw mapDomException(err, "import-pkcs8");
  }
}

export async function importPublicKey(
  publicKeyPem: string,
  context: PublicKeyImportContext = "choice",
): Promise<ImportedPublicKey> {
  await assertCryptoSupported();
  const errorId = context === "choice" ? "ERR-02" : "ERR-11";
  const domContext =
    context === "choice" ? "import-spki-choice" : "import-spki-embedded";

  const der = pemToDer(PEM_PUBLIC_LABEL, publicKeyPem, errorId);
  if (der.byteLength !== SPKI_DER_BYTE_LENGTH) {
    throw createCryptoError(
      errorId,
      context === "embedded" ? "panjang SPKI bukan 91 byte" : undefined,
    );
  }

  const subtle = globalThis.crypto.subtle;
  try {
    const publicKey = await subtle.importKey(
      "spki",
      toArrayBuffer(der),
      ECDSA_KEY_GEN_PARAMS,
      true,
      ["verify"],
    );

    const reExported = new Uint8Array(await subtle.exportKey("spki", publicKey));
    // CS-03: pastikan DER input dan hasil ekspor ulang identik 91 byte.
    if (
      reExported.byteLength !== SPKI_DER_BYTE_LENGTH ||
      !bytesEqual(der, reExported)
    ) {
      throw createCryptoError(
        errorId,
        context === "embedded" ? "SPKI non-kanonis" : undefined,
      );
    }

    const fingerprint = await sha256Hex(reExported);
    const canonicalPem = derToPem(PEM_PUBLIC_LABEL, reExported);

    return {
      publicKey,
      spkiDer: reExported,
      fingerprint,
      canonicalPem,
    };
  } catch (err) {
    throw mapDomException(err, domContext);
  }
}

export async function fingerprintFromSpkiDer(der: Uint8Array): Promise<string> {
  if (der.byteLength !== SPKI_DER_BYTE_LENGTH) {
    throw createCryptoError("ERR-02");
  }
  return sha256Hex(der);
}

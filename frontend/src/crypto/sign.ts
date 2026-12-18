// Penandatanganan dokumen ECDSA P-256 atas payload kanonis + verifikasi mandiri (CS §6, FR-04, CR-10..19).

import {
  ALGORITHM,
  CURVE,
  ECDSA_SIGN_PARAMS,
  FORMAT_VERSION,
  HASH_ALGORITHM,
  MAX_DOCUMENT_BYTES,
  PEM_PUBLIC_LABEL,
  SIGNATURE_BYTE_LENGTH,
  SPKI_DER_BYTE_LENGTH,
} from "./constants.ts";
import { base64urlEncode, toArrayBuffer } from "./encoding.ts";
import { createCryptoError, mapDomException } from "./errors.ts";
import { sha256Hex } from "./hash.ts";
import { type InspectionData, toInspectionData } from "./inspect.ts";
import { importPublicKey } from "./keys.ts";
import {
  type CanonicalPayload,
  buildCanonicalPayload,
  normalizeDisplayName,
} from "./payload.ts";
import { pemToDer } from "./pem.ts";
import {
  type DetachedSignatureFile,
  buildSignatureFile,
  stringifySignatureFile,
} from "./signatureFile.ts";
import { assertCryptoSupported } from "./support.ts";

export interface SignDocumentInput {
  readonly documentBytes: Uint8Array | null | undefined;
  readonly documentName: string;
  readonly signingKey: CryptoKey | null | undefined;
  readonly publicKeyPem: string | null | undefined;
  readonly displayName: string;
}

export interface SignDocumentResult {
  readonly signatureFile: DetachedSignatureFile;
  readonly signatureJson: string;
  readonly signatureBytes: Uint8Array;
  readonly signatureBase64url: string;
  readonly payload: CanonicalPayload;
  readonly documentHash: string;
  readonly publicKeyFingerprint: string;
  readonly timestamp: string;
  readonly inspection: InspectionData;
}

function isValidSigningKey(key: CryptoKey): boolean {
  if (key.type !== "private" || key.extractable !== false) {
    return false;
  }
  if (!key.usages.includes("sign")) {
    return false;
  }
  const alg = key.algorithm as { name?: string; namedCurve?: string };
  if (alg.name !== ALGORITHM) {
    return false;
  }
  if (alg.namedCurve !== undefined && alg.namedCurve !== CURVE) {
    return false;
  }
  return true;
}

export async function signDocument(
  input: SignDocumentInput,
): Promise<SignDocumentResult> {
  // Validasi semua input sebelum memanggil subtle.* apa pun (FR-08.01, SP-SIGN-01).
  if (
    !input.documentBytes ||
    !input.signingKey ||
    !input.publicKeyPem ||
    input.publicKeyPem.trim().length === 0
  ) {
    throw createCryptoError("ERR-10");
  }

  if (input.documentBytes.byteLength === 0) {
    throw createCryptoError("ERR-09");
  }

  if (input.documentBytes.byteLength > MAX_DOCUMENT_BYTES) {
    throw createCryptoError("ERR-08");
  }

  if (!isValidSigningKey(input.signingKey)) {
    throw createCryptoError("ERR-01");
  }

  const normalizedName = normalizeDisplayName(input.displayName);

  const preValidatedDer = pemToDer(
    PEM_PUBLIC_LABEL,
    input.publicKeyPem,
    "ERR-02",
  );
  if (preValidatedDer.byteLength !== SPKI_DER_BYTE_LENGTH) {
    throw createCryptoError("ERR-02");
  }

  await assertCryptoSupported();

  const documentHash = await sha256Hex(input.documentBytes);
  const importedPub = await importPublicKey(input.publicKeyPem, "choice");
  const timestamp = new Date().toISOString();

  const payload = buildCanonicalPayload({
    formatVersion: FORMAT_VERSION,
    documentHash,
    hashAlgorithm: HASH_ALGORITHM,
    signatureAlgorithm: ALGORITHM,
    curve: CURVE,
    timestamp,
    signerDisplayName: normalizedName,
    publicKeyFingerprint: importedPub.fingerprint,
  });

  const subtle = globalThis.crypto.subtle;
  let signatureBytes: Uint8Array;
  try {
    // Data yang ditandatangani adalah byte payload kanonis, bukan digest dokumen (CR-10).
    const sigBuffer = await subtle.sign(
      ECDSA_SIGN_PARAMS,
      input.signingKey,
      toArrayBuffer(payload.bytes),
    );
    signatureBytes = new Uint8Array(sigBuffer);
  } catch (err) {
    throw mapDomException(err, "general");
  }

  if (signatureBytes.byteLength !== SIGNATURE_BYTE_LENGTH) {
    throw createCryptoError("ERR-19");
  }

  // Verifikasi mandiri pasca-signing wajib lulus sebelum hasil diserahkan (FR-04.09, CR-19).
  let selfVerified = false;
  try {
    selfVerified = await subtle.verify(
      ECDSA_SIGN_PARAMS,
      importedPub.publicKey,
      toArrayBuffer(signatureBytes),
      toArrayBuffer(payload.bytes),
    );
  } catch (err) {
    throw mapDomException(err, "general");
  }

  if (!selfVerified) {
    throw createCryptoError("ERR-03");
  }

  const signatureBase64url = base64urlEncode(signatureBytes);
  const signatureFile = buildSignatureFile({
    documentHash,
    timestamp,
    displayName: normalizedName,
    publicKeyFingerprint: importedPub.fingerprint,
    publicKeyPem: importedPub.canonicalPem,
    signatureBase64url,
  });
  const signatureJson = stringifySignatureFile(signatureFile);

  const inspection = await toInspectionData({
    mode: "signing",
    documentName: input.documentName,
    documentSizeBytes: input.documentBytes.byteLength,
    expectedHashHex: null,
    computedHashHex: documentHash,
    hashMatch: null,
    keySourceLabel: "Kunci penandatanganan lokal",
    expectedFingerprint: null,
    computedFingerprint: importedPub.fingerprint,
    fingerprintMatch: null,
    publicKeyPem: importedPub.canonicalPem,
    algorithmsUsed: true,
    timestamp,
    signerDisplayName: normalizedName,
    signatureBase64url,
    signatureBytes,
    canonicalPayload: payload,
  });

  return {
    signatureFile,
    signatureJson,
    signatureBytes,
    signatureBase64url,
    payload,
    documentHash,
    publicKeyFingerprint: importedPub.fingerprint,
    timestamp,
    inspection,
  };
}

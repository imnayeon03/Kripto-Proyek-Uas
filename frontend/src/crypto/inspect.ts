// Penyusun data inspeksi kriptografis dari komputasi aktual (Req FR-07, Arch §8.D, §8.6).

import {
  ALGORITHM,
  CURVE,
  HASH_ALGORITHM,
  SIGNATURE_BYTE_LENGTH,
} from "./constants.ts";
import { bytesToHex } from "./encoding.ts";
import { createCryptoError } from "./errors.ts";
import { sha256Hex } from "./hash.ts";
import type { CanonicalPayload } from "./payload.ts";

export interface SignatureRS {
  readonly rHex: string;
  readonly sHex: string;
}

export interface InspectionData {
  readonly mode: "signing" | "verification";
  readonly document: {
    readonly name: string;
    readonly sizeBytes: number;
  };
  readonly documentHash: {
    readonly expectedHex: string | null;
    readonly computedHex: string | null;
    readonly match: boolean | null;
  };
  readonly publicKey: {
    readonly sourceLabel: string;
    readonly expectedFingerprint: string | null;
    readonly computedFingerprint: string | null;
    readonly fingerprintMatch: boolean | null;
    readonly publicKeyPem: string | null;
  };
  readonly algorithms: {
    readonly signatureAlgorithm: string;
    readonly hashAlgorithm: string;
    readonly curve: string;
  } | null;
  readonly timestamp: string | null;
  readonly signerDisplayName: string | null;
  readonly signature: {
    readonly base64url: string | null;
    readonly rHex: string | null;
    readonly sHex: string | null;
  };
  readonly canonicalPayload: {
    readonly text: string | null;
    readonly sha256Hex: string | null;
  };
}

export function splitRS(sig64: Uint8Array): SignatureRS {
  if (sig64.byteLength !== SIGNATURE_BYTE_LENGTH) {
    throw createCryptoError("ERR-05");
  }
  // Pertahankan nol di depan: setiap bagian 32 byte = 64 hex lowercase (FR-07.07).
  return {
    rHex: bytesToHex(sig64.subarray(0, 32)),
    sHex: bytesToHex(sig64.subarray(32, 64)),
  };
}

export interface ToInspectionDataInput {
  readonly mode: "signing" | "verification";
  readonly documentName: string;
  readonly documentSizeBytes: number;
  readonly expectedHashHex: string | null;
  readonly computedHashHex: string | null;
  readonly hashMatch: boolean | null;
  readonly keySourceLabel: string;
  readonly expectedFingerprint: string | null;
  readonly computedFingerprint: string | null;
  readonly fingerprintMatch: boolean | null;
  readonly publicKeyPem: string | null;
  readonly algorithmsUsed: boolean;
  readonly timestamp: string | null;
  readonly signerDisplayName: string | null;
  readonly signatureBase64url: string | null;
  readonly signatureBytes: Uint8Array | null;
  readonly canonicalPayload: CanonicalPayload | null;
}

export async function toInspectionData(
  input: ToInspectionDataInput,
): Promise<InspectionData> {
  const rs =
    input.signatureBytes !== null &&
    input.signatureBytes.byteLength === SIGNATURE_BYTE_LENGTH
      ? splitRS(input.signatureBytes)
      : null;

  let payloadDigestHex: string | null = null;
  if (input.canonicalPayload !== null) {
    payloadDigestHex = await sha256Hex(input.canonicalPayload.bytes);
  }

  return {
    mode: input.mode,
    document: {
      name: input.documentName,
      sizeBytes: input.documentSizeBytes,
    },
    documentHash: {
      expectedHex: input.expectedHashHex,
      computedHex: input.computedHashHex,
      match: input.hashMatch,
    },
    publicKey: {
      sourceLabel: input.keySourceLabel,
      expectedFingerprint: input.expectedFingerprint,
      computedFingerprint: input.computedFingerprint,
      fingerprintMatch: input.fingerprintMatch,
      publicKeyPem: input.publicKeyPem,
    },
    algorithms: input.algorithmsUsed
      ? {
          signatureAlgorithm: ALGORITHM,
          hashAlgorithm: HASH_ALGORITHM,
          curve: CURVE,
        }
      : null,
    timestamp: input.timestamp,
    signerDisplayName: input.signerDisplayName,
    signature: {
      base64url: input.signatureBase64url,
      rHex: rs?.rHex ?? null,
      sHex: rs?.sHex ?? null,
    },
    canonicalPayload: {
      text: input.canonicalPayload?.text ?? null,
      sha256Hex: payloadDigestHex,
    },
  };
}

// Pipeline verifikasi independen dan fungsi murni deriveStatus() (CS §10, BR-10..14, NFR-INT-06).

import {
  ECDSA_SIGN_PARAMS,
  MAX_DOCUMENT_BYTES,
  MAX_SIGNATURE_FILE_BYTES,
} from "./constants.ts";
import { toArrayBuffer, utf8DecodeStrict, utf8Encode } from "./encoding.ts";
import {
  CryptoError,
  type ErrorInfo,
  createCryptoError,
  mapDomException,
} from "./errors.ts";
import { sha256Hex } from "./hash.ts";
import { type InspectionData, toInspectionData } from "./inspect.ts";
import { type ImportedPublicKey, importPublicKey } from "./keys.ts";
import { type CanonicalPayload, buildCanonicalPayload } from "./payload.ts";
import {
  parseSignatureJson,
  validateMetadataValues,
} from "./signatureFile.ts";
import { assertCryptoSupported } from "./support.ts";

export type CheckStatus = "lulus" | "gagal" | "tidak dijalankan";

export type VerificationStatus =
  | "VALID"
  | "TIDAK VALID"
  | "FORMAT TIDAK DIDUKUNG";

export interface VerificationChecks {
  readonly metadata: CheckStatus;
  readonly hash: CheckStatus;
  readonly fingerprint: CheckStatus;
  readonly ecdsa: CheckStatus;
}

export type PublicKeySourceInput =
  | { readonly kind: "local"; readonly publicKeyPem: string }
  | {
      readonly kind: "directory";
      readonly publicKeyPem: string;
      readonly expectedFingerprint?: string;
      readonly displayName?: string;
    }
  | { readonly kind: "embedded" };

export interface VerifyDocumentInput {
  readonly documentBytes: Uint8Array | null | undefined;
  readonly documentName: string;
  readonly signatureInput: Uint8Array | string | null | undefined;
  readonly keySource: PublicKeySourceInput | null | undefined;
  // Opsi A normatif secara default; "B" hanya untuk pengujian perbandingan TC-CS-VER-05.
  readonly payloadMode?: "A" | "B";
}

export interface VerificationReport {
  readonly kind: "report";
  readonly status: VerificationStatus;
  readonly checks: VerificationChecks;
  readonly reasons: readonly ErrorInfo[];
  readonly keySourceLabel: string;
  readonly embeddedKeyWarning: boolean;
  readonly timestamp: string | null;
  readonly signerDisplayName: string | null;
  readonly inspection: InspectionData;
}

export interface VerificationInputError {
  readonly kind: "input-error";
  readonly error: ErrorInfo;
}

export type VerifyOutcome = VerificationReport | VerificationInputError;

export function deriveStatus(input: {
  readonly schemaUnsupported: boolean;
  readonly checks: VerificationChecks;
}): VerificationStatus {
  if (input.schemaUnsupported) {
    return "FORMAT TIDAK DIDUKUNG";
  }
  if (
    input.checks.metadata === "lulus" &&
    input.checks.hash === "lulus" &&
    input.checks.fingerprint === "lulus" &&
    input.checks.ecdsa === "lulus"
  ) {
    return "VALID";
  }
  return "TIDAK VALID";
}

function getKeySourceLabel(source: PublicKeySourceInput): string {
  switch (source.kind) {
    case "local":
      return "Berkas lokal";
    case "directory":
      return "Direktori";
    case "embedded":
      return "Tertanam dalam signature";
  }
}

function pushUniqueReason(reasons: ErrorInfo[], info: ErrorInfo): void {
  if (!reasons.some((r) => r.id === info.id && r.message === info.message)) {
    reasons.push(info);
  }
}

function hasUtf8Bom(bytes: Uint8Array): boolean {
  return (
    bytes.byteLength >= 3 &&
    bytes[0] === 0xef &&
    bytes[1] === 0xbb &&
    bytes[2] === 0xbf
  );
}

export async function verifyDocument(
  input: VerifyDocumentInput,
): Promise<VerifyOutcome> {
  if (
    !input.documentBytes ||
    input.signatureInput === null ||
    input.signatureInput === undefined ||
    !input.keySource
  ) {
    return {
      kind: "input-error",
      error: createCryptoError("ERR-10").toErrorInfo(),
    };
  }

  if (input.documentBytes.byteLength === 0) {
    return {
      kind: "input-error",
      error: createCryptoError("ERR-09").toErrorInfo(),
    };
  }

  if (input.documentBytes.byteLength > MAX_DOCUMENT_BYTES) {
    return {
      kind: "input-error",
      error: createCryptoError("ERR-08").toErrorInfo(),
    };
  }

  if (
    (input.keySource.kind === "local" ||
      input.keySource.kind === "directory") &&
    input.keySource.publicKeyPem.trim().length === 0
  ) {
    return {
      kind: "input-error",
      error: createCryptoError("ERR-10").toErrorInfo(),
    };
  }

  let signatureText: string | null = null;
  let signatureFormatError: CryptoError | null = null;

  if (input.signatureInput instanceof Uint8Array) {
    if (input.signatureInput.byteLength === 0) {
      return {
        kind: "input-error",
        error: createCryptoError("ERR-09").toErrorInfo(),
      };
    }
    if (input.signatureInput.byteLength > MAX_SIGNATURE_FILE_BYTES) {
      return {
        kind: "input-error",
        error: createCryptoError("ERR-08").toErrorInfo(),
      };
    }
    if (hasUtf8Bom(input.signatureInput)) {
      signatureFormatError = createCryptoError(
        "ERR-04",
        "BOM UTF-8 tidak didukung",
      );
    } else {
      try {
        signatureText = utf8DecodeStrict(input.signatureInput);
      } catch {
        signatureFormatError = createCryptoError(
          "ERR-04",
          "berkas signature bukan UTF-8 yang valid",
        );
      }
    }
  } else {
    if (input.signatureInput.length === 0) {
      return {
        kind: "input-error",
        error: createCryptoError("ERR-09").toErrorInfo(),
      };
    }
    if (
      !input.signatureInput.isWellFormed() ||
      utf8Encode(input.signatureInput).byteLength > MAX_SIGNATURE_FILE_BYTES
    ) {
      return {
        kind: "input-error",
        error: createCryptoError("ERR-08").toErrorInfo(),
      };
    }
    signatureText = input.signatureInput;
  }

  try {
    await assertCryptoSupported();
  } catch (err) {
    return {
      kind: "input-error",
      error: mapDomException(err, "probe").toErrorInfo(),
    };
  }

  const keySourceLabel = getKeySourceLabel(input.keySource);
  const embeddedKeyWarning = input.keySource.kind === "embedded";

  const parsed =
    signatureFormatError !== null
      ? { kind: "format-unsupported" as const, error: signatureFormatError }
      : parseSignatureJson(signatureText!);

  if (parsed.kind === "format-unsupported") {
    const checks: VerificationChecks = {
      metadata: "tidak dijalankan",
      hash: "tidak dijalankan",
      fingerprint: "tidak dijalankan",
      ecdsa: "tidak dijalankan",
    };
    const inspection = await toInspectionData({
      mode: "verification",
      documentName: input.documentName,
      documentSizeBytes: input.documentBytes.byteLength,
      expectedHashHex: null,
      computedHashHex: null,
      hashMatch: null,
      keySourceLabel,
      expectedFingerprint: null,
      computedFingerprint: null,
      fingerprintMatch: null,
      publicKeyPem: null,
      algorithmsUsed: false,
      timestamp: null,
      signerDisplayName: null,
      signatureBase64url: null,
      signatureBytes: null,
      canonicalPayload: null,
    });

    return {
      kind: "report",
      status: deriveStatus({ schemaUnsupported: true, checks }),
      checks,
      reasons: [parsed.error.toErrorInfo()],
      keySourceLabel,
      embeddedKeyWarning,
      timestamp: null,
      signerDisplayName: null,
      inspection,
    };
  }

  const meta = parsed.meta;
  const metaVal = validateMetadataValues(meta);
  const reasons: ErrorInfo[] = metaVal.errors.map((e) => e.toErrorInfo());

  let metadataCheck: CheckStatus = metaVal.passed ? "lulus" : "gagal";

  // Langkah 4: tentukan dan impor public key (CS §10.2 & §10.3).
  let importedPub: ImportedPublicKey | null = null;
  if (
    input.keySource.kind === "local" ||
    input.keySource.kind === "directory"
  ) {
    try {
      importedPub = await importPublicKey(
        input.keySource.publicKeyPem,
        "choice",
      );
      if (
        input.keySource.kind === "directory" &&
        input.keySource.expectedFingerprint !== undefined &&
        importedPub.fingerprint !== input.keySource.expectedFingerprint
      ) {
        return {
          kind: "input-error",
          error: createCryptoError("ERR-24").toErrorInfo(),
        };
      }
    } catch (err) {
      const mapped = mapDomException(err, "import-spki-choice");
      return {
        kind: "input-error",
        error: mapped.toErrorInfo(),
      };
    }
  } else {
    try {
      importedPub = await importPublicKey(meta.signer.publicKeyPem, "embedded");
    } catch (err) {
      metadataCheck = "gagal";
      const mapped =
        err instanceof CryptoError
          ? err
          : mapDomException(err, "import-spki-embedded");
      pushUniqueReason(reasons, mapped.toErrorInfo());
      importedPub = null;
    }
  }

  // Langkah 5 & 6: hitung hash dokumen dan bandingkan secara independen.
  let computedDocHash: string | null = null;
  let hashCheck: CheckStatus = "tidak dijalankan";

  try {
    computedDocHash = await sha256Hex(input.documentBytes);
    if (metaVal.documentHashFormatValid) {
      if (computedDocHash === meta.documentHash.value) {
        hashCheck = "lulus";
      } else {
        hashCheck = "gagal";
        pushUniqueReason(reasons, createCryptoError("ERR-06").toErrorInfo());
      }
    }
  } catch (err) {
    hashCheck = "gagal";
    pushUniqueReason(reasons, mapDomException(err, "general").toErrorInfo());
  }

  // Langkah 7: pemeriksaan FINGERPRINT independen.
  let fingerprintCheck: CheckStatus = "tidak dijalankan";
  if (importedPub !== null && metaVal.fingerprintFormatValid) {
    if (importedPub.fingerprint === meta.signer.publicKeyFingerprint) {
      fingerprintCheck = "lulus";
    } else {
      fingerprintCheck = "gagal";
      pushUniqueReason(reasons, createCryptoError("ERR-13").toErrorInfo());
    }
  }

  // Langkah 8 & 9: rekonstruksi payload kanonis (Opsi A) dan verifikasi ECDSA.
  const mode = input.payloadMode ?? "A";
  let canonicalPayload: CanonicalPayload | null = null;
  let ecdsaCheck: CheckStatus = "tidak dijalankan";

  const canBuildPayload =
    importedPub !== null &&
    metaVal.timestampValid &&
    metaVal.displayNameValid &&
    (mode === "A"
      ? computedDocHash !== null
      : metaVal.documentHashFormatValid && metaVal.fingerprintFormatValid);

  if (canBuildPayload && importedPub !== null) {
    const payloadDocHash =
      mode === "B" ? meta.documentHash.value : computedDocHash!;
    const payloadFingerprint =
      mode === "B"
        ? meta.signer.publicKeyFingerprint
        : importedPub.fingerprint;

    canonicalPayload = buildCanonicalPayload({
      formatVersion: meta.formatVersion,
      documentHash: payloadDocHash,
      hashAlgorithm: meta.hashAlgorithm,
      signatureAlgorithm: meta.signatureAlgorithm,
      curve: meta.curve,
      timestamp: meta.timestamp,
      signerDisplayName: meta.signer.displayName,
      publicKeyFingerprint: payloadFingerprint,
    });

    if (metaVal.signatureBytes !== null) {
      try {
        const ok = await globalThis.crypto.subtle.verify(
          ECDSA_SIGN_PARAMS,
          importedPub.publicKey,
          toArrayBuffer(metaVal.signatureBytes),
          toArrayBuffer(canonicalPayload.bytes),
        );
        if (ok) {
          ecdsaCheck = "lulus";
        } else {
          ecdsaCheck = "gagal";
          pushUniqueReason(
            reasons,
            createCryptoError("ERR-14").toErrorInfo(),
          );
        }
      } catch (err) {
        ecdsaCheck = "gagal";
        pushUniqueReason(
          reasons,
          mapDomException(err, "general").toErrorInfo(),
        );
      }
    }
  }

  const checks: VerificationChecks = {
    metadata: metadataCheck,
    hash: hashCheck,
    fingerprint: fingerprintCheck,
    ecdsa: ecdsaCheck,
  };

  const status = deriveStatus({ schemaUnsupported: false, checks });

  const inspection = await toInspectionData({
    mode: "verification",
    documentName: input.documentName,
    documentSizeBytes: input.documentBytes.byteLength,
    expectedHashHex: meta.documentHash.value,
    computedHashHex: computedDocHash,
    hashMatch:
      hashCheck === "lulus" ? true : hashCheck === "gagal" ? false : null,
    keySourceLabel,
    expectedFingerprint: meta.signer.publicKeyFingerprint,
    computedFingerprint: importedPub?.fingerprint ?? null,
    fingerprintMatch:
      fingerprintCheck === "lulus"
        ? true
        : fingerprintCheck === "gagal"
          ? false
          : null,
    publicKeyPem: importedPub?.canonicalPem ?? null,
    algorithmsUsed: true,
    timestamp: meta.timestamp,
    signerDisplayName: meta.signer.displayName,
    signatureBase64url: meta.signature.value,
    signatureBytes: metaVal.signatureBytes,
    canonicalPayload,
  });

  return {
    kind: "report",
    status,
    checks,
    reasons,
    keySourceLabel,
    embeddedKeyWarning,
    timestamp: meta.timestamp,
    signerDisplayName: meta.signer.displayName,
    inspection,
  };
}

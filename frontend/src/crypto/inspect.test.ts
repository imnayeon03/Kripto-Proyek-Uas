import { describe, expect, it } from "vitest";
import { base64urlDecodeStrict } from "./encoding.ts";
import { splitRS, toInspectionData } from "./inspect.ts";
import { buildCanonicalPayload } from "./payload.ts";
import { vectors } from "./testFixtures.ts";

describe("crypto/inspect (VEC-02, FR-07)", () => {
  it("memisahkan signature 64 byte menjadi r dan s 64 hex dengan benar", () => {
    const sigBytes = base64urlDecodeStrict(vectors.vec02.signatureValue);
    const rs = splitRS(sigBytes);
    expect(rs.rHex).toBe(vectors.vec02.rHex);
    expect(rs.sHex).toBe(vectors.vec02.sHex);
    expect(rs.rHex).toHaveLength(64);
    expect(rs.sHex).toHaveLength(64);

    // Nol di depan harus dipertahankan
    const zeroPrefixed = new Uint8Array(64);
    zeroPrefixed[31] = 1;
    zeroPrefixed[63] = 2;
    const rsZero = splitRS(zeroPrefixed);
    expect(rsZero.rHex).toBe("0".repeat(62) + "01");
    expect(rsZero.sHex).toBe("0".repeat(62) + "02");

    expect(() => splitRS(new Uint8Array(63))).toThrow();
  });

  it("menyusun InspectionData termasuk digest payload opsional", async () => {
    const payload = buildCanonicalPayload({
      formatVersion: "1.0",
      documentHash: vectors.hashes["original.txt"],
      hashAlgorithm: "SHA-256",
      signatureAlgorithm: "ECDSA",
      curve: "P-256",
      timestamp: "2026-12-11T10:00:00.000Z",
      signerDisplayName: "Alice",
      publicKeyFingerprint: vectors.keys.aliceFingerprint,
    });
    const sigBytes = base64urlDecodeStrict(vectors.vec02.signatureValue);

    const data = await toInspectionData({
      mode: "signing",
      documentName: "original.txt",
      documentSizeBytes: 51,
      expectedHashHex: null,
      computedHashHex: vectors.hashes["original.txt"],
      hashMatch: null,
      keySourceLabel: "Sesi / berkas lokal",
      expectedFingerprint: null,
      computedFingerprint: vectors.keys.aliceFingerprint,
      fingerprintMatch: null,
      publicKeyPem: "PEM",
      algorithmsUsed: true,
      timestamp: "2026-12-11T10:00:00.000Z",
      signerDisplayName: "Alice",
      signatureBase64url: vectors.vec02.signatureValue,
      signatureBytes: sigBytes,
      canonicalPayload: payload,
    });

    expect(data.signature.rHex).toBe(vectors.vec02.rHex);
    expect(data.signature.sHex).toBe(vectors.vec02.sHex);
    expect(data.canonicalPayload.sha256Hex).toBe(vectors.vec04.sha256);
    expect(data.algorithms).toEqual({
      signatureAlgorithm: "ECDSA",
      hashAlgorithm: "SHA-256",
      curve: "P-256",
    });
  });
});

import { describe, expect, it } from "vitest";
import { sha256Hex } from "./hash.ts";
import {
  type CanonicalPayloadFields,
  buildCanonicalPayload,
  isValidDisplayName,
  isValidTimestamp,
  normalizeDisplayName,
} from "./payload.ts";
import { vectors } from "./testFixtures.ts";

describe("crypto/payload (VEC-04, VEC-04b, TC-CS-CAN)", () => {
  const baseFields: CanonicalPayloadFields = {
    formatVersion: "1.0",
    documentHash: vectors.hashes["original.txt"],
    hashAlgorithm: "SHA-256",
    signatureAlgorithm: "ECDSA",
    curve: "P-256",
    timestamp: "2026-12-11T10:00:00.000Z",
    signerDisplayName: "Alice",
    publicKeyFingerprint: vectors.keys.aliceFingerprint,
  };

  it("menghasilkan VEC-04 identik byte-per-byte (333 byte)", async () => {
    const payload = buildCanonicalPayload(baseFields);
    expect(payload.text).toBe(vectors.vec04.text);
    expect(payload.bytes).toHaveLength(vectors.vec04.byteLength);
    expect(await sha256Hex(payload.bytes)).toBe(vectors.vec04.sha256);
    expect(payload.text).not.toMatch(/\s(?=(?:[^"]*"[^"]*")*[^"]*$)/);
  });

  it("menghasilkan VEC-04b dengan karakter khusus identik byte-per-byte (348 byte)", async () => {
    const payload = buildCanonicalPayload({
      ...baseFields,
      signerDisplayName: vectors.vec04b.signerDisplayName,
    });
    expect(payload.text).toBe(vectors.vec04b.text);
    expect(payload.bytes).toHaveLength(vectors.vec04b.byteLength);
    expect(await sha256Hex(payload.bytes)).toBe(vectors.vec04b.sha256);
  });

  it("menghasilkan payload identik meski urutan properti objek masukan diacak (TC-CS-CAN-03)", () => {
    const shuffled = {
      publicKeyFingerprint: baseFields.publicKeyFingerprint,
      signerDisplayName: baseFields.signerDisplayName,
      timestamp: baseFields.timestamp,
      curve: baseFields.curve,
      signatureAlgorithm: baseFields.signatureAlgorithm,
      hashAlgorithm: baseFields.hashAlgorithm,
      documentHash: baseFields.documentHash,
      formatVersion: baseFields.formatVersion,
    } as CanonicalPayloadFields;

    expect(buildCanonicalPayload(shuffled).text).toBe(
      buildCanonicalPayload(baseFields).text,
    );
  });

  it("menolak nilai tak sah pada payload (TC-CS-CAN-06)", () => {
    expect(() =>
      buildCanonicalPayload({
        ...baseFields,
        documentHash: baseFields.documentHash.toUpperCase(),
      }),
    ).toThrow();
    expect(() =>
      buildCanonicalPayload({
        ...baseFields,
        timestamp: "2026-12-11T10:00:00Z",
      }),
    ).toThrow();
    expect(() =>
      buildCanonicalPayload({
        ...baseFields,
        timestamp: "2026-02-30T10:00:00.000Z",
      }),
    ).toThrow();
  });

  it("memvalidasi timestamp dan displayName sesuai DR-05 (TC-CS-CAN-07..10)", () => {
    expect(isValidTimestamp("2026-12-11T10:00:00.000Z")).toBe(true);
    expect(isValidTimestamp("2026-02-30T10:00:00.000Z")).toBe(false);
    expect(isValidTimestamp("2026-12-11T10:00:00Z")).toBe(false);

    expect(normalizeDisplayName("  e\u0301  ")).toBe("\u00e9"); // NFC
    expect(isValidDisplayName("e\u0301")).toBe(true); // verifikasi tidak menormalkan

    const emoji64 = "😀".repeat(64);
    expect(isValidDisplayName(emoji64)).toBe(true);
    expect(isValidDisplayName("😀".repeat(65))).toBe(false);

    for (const bad of [
      "",
      "   ",
      "a\nb",
      "a\u007fb",
      "a\u0085b",
      "a\u2028b",
      "a\u2029b",
      "bad\uD800",
      "a".repeat(65),
    ]) {
      expect(isValidDisplayName(bad)).toBe(false);
      expect(() => normalizeDisplayName(bad)).toThrow();
    }
  });
});

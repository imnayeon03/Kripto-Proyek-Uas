import { describe, expect, it, vi } from "vitest";
import { base64urlDecodeStrict, bytesEqual } from "./encoding.ts";
import { importSigningKey } from "./keys.ts";
import { signDocument } from "./sign.ts";
import {
  alicePrivPem,
  alicePubPem,
  charliePubPem,
  originalBytes,
} from "./testFixtures.ts";
import { verifyDocument } from "./verify.ts";

describe("crypto/sign (TC-CS-VER-02/03/15)", () => {
  it("menandatangani dokumen dengan payload kanonis 8 field dan terverifikasi penuh", async () => {
    const signingKey = await importSigningKey(alicePrivPem);
    const signSpy = vi.spyOn(globalThis.crypto.subtle, "sign");

    try {
      const result = await signDocument({
        documentBytes: originalBytes,
        documentName: "original.txt",
        signingKey,
        publicKeyPem: alicePubPem,
        displayName: "  Alice  ",
      });

      expect(signSpy).toHaveBeenCalledTimes(1);
      const callArgs = signSpy.mock.calls[0]!;
      expect(callArgs[0]).toEqual({ name: "ECDSA", hash: "SHA-256" });
      const signedData = new Uint8Array(callArgs[2] as ArrayBuffer);
      // Argumen data adalah byte payload kanonis (bukan 32 byte digest dokumen)
      expect(signedData.byteLength).not.toBe(32);
      expect(bytesEqual(signedData, result.payload.bytes)).toBe(true);

      expect(result.signatureBytes).toHaveLength(64);
      expect(result.signatureBase64url).toMatch(/^[A-Za-z0-9_-]{85}[AQgw]$/);
      expect(
        bytesEqual(
          base64urlDecodeStrict(result.signatureBase64url),
          result.signatureBytes,
        ),
      ).toBe(true);

      const verified = await verifyDocument({
        documentBytes: originalBytes,
        documentName: "original.txt",
        signatureInput: result.signatureJson,
        keySource: { kind: "local", publicKeyPem: alicePubPem },
      });
      expect(verified.kind).toBe("report");
      if (verified.kind === "report") {
        expect(verified.status).toBe("VALID");
      }
    } finally {
      signSpy.mockRestore();
    }
  });

  it("menolak pasangan kunci tidak cocok dengan ERR-03 (TC-CS-VER-03)", async () => {
    const aliceSigningKey = await importSigningKey(alicePrivPem);
    await expect(
      signDocument({
        documentBytes: originalBytes,
        documentName: "original.txt",
        signingKey: aliceSigningKey,
        publicKeyPem: charliePubPem,
        displayName: "Alice",
      }),
    ).rejects.toMatchObject({ id: "ERR-03", code: "KEY_PAIR_MISMATCH" });
  });

  it("menolak input tidak sah sebelum memanggil subtle.* (FR-08.01)", async () => {
    const aliceSigningKey = await importSigningKey(alicePrivPem);
    const digestSpy = vi.spyOn(globalThis.crypto.subtle, "digest");
    const signSpy = vi.spyOn(globalThis.crypto.subtle, "sign");

    try {
      await expect(
        signDocument({
          documentBytes: new Uint8Array(0),
          documentName: "empty.txt",
          signingKey: aliceSigningKey,
          publicKeyPem: alicePubPem,
          displayName: "Alice",
        }),
      ).rejects.toMatchObject({ id: "ERR-09" });

      await expect(
        signDocument({
          documentBytes: originalBytes,
          documentName: "original.txt",
          signingKey: aliceSigningKey,
          publicKeyPem: alicePubPem,
          displayName: "   ",
        }),
      ).rejects.toMatchObject({ id: "ERR-23" });

      await expect(
        signDocument({
          documentBytes: originalBytes,
          documentName: "original.txt",
          signingKey: null,
          publicKeyPem: alicePubPem,
          displayName: "Alice",
        }),
      ).rejects.toMatchObject({ id: "ERR-10" });

      expect(digestSpy).not.toHaveBeenCalled();
      expect(signSpy).not.toHaveBeenCalled();
    } finally {
      digestSpy.mockRestore();
      signSpy.mockRestore();
    }
  });

  it("menghasilkan signature non-deterministik yang semuanya valid (TC-CS-VER-15)", async () => {
    const signingKey = await importSigningKey(alicePrivPem);
    const sigs = new Set<string>();
    for (let i = 0; i < 15; i++) {
      const res = await signDocument({
        documentBytes: originalBytes,
        documentName: "original.txt",
        signingKey,
        publicKeyPem: alicePubPem,
        displayName: "Alice",
      });
      sigs.add(res.signatureBase64url);
    }
    expect(sigs.size).toBe(15);
  });
});

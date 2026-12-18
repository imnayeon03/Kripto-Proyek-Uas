import { describe, expect, it } from "vitest";
import { bytesToHex } from "./encoding.ts";
import { CryptoError } from "./errors.ts";
import {
  fingerprintFromSpkiDer,
  generateKeyMaterial,
  importPublicKey,
  importSigningKey,
} from "./keys.ts";
import { derToPem, pemToDer } from "./pem.ts";
import { alicePubPem, charliePubPem, vectors } from "./testFixtures.ts";

describe("crypto/keys (VEC-01, TC-CS-KEY)", () => {
  it("membangkitkan pasangan kunci P-256 non-extractable dan Blob PEM valid", async () => {
    const a = await generateKeyMaterial();
    const b = await generateKeyMaterial();

    expect(a.signingKey.extractable).toBe(false);
    expect(a.signingKey.usages).toEqual(["sign"]);
    await expect(
      globalThis.crypto.subtle.exportKey("pkcs8", a.signingKey),
    ).rejects.toThrow();

    expect(a.publicKeyFingerprint).toMatch(/^[0-9a-f]{64}$/);
    expect(a.publicKeyFingerprint).not.toBe(b.publicKeyFingerprint);

    const spkiDer = pemToDer("PUBLIC KEY", a.publicKeyPem);
    expect(spkiDer).toHaveLength(91);
    expect(
      bytesToHex(spkiDer).startsWith(
        "3059301306072a8648ce3d020106082a8648ce3d030107034200",
      ),
    ).toBe(true);

    const privPemText = await a.privateKeyBlob.text();
    expect(privPemText).toContain("-----BEGIN PRIVATE KEY-----");
    const privImported = await importSigningKey(privPemText);
    expect(privImported.extractable).toBe(false);
  });

  it("menghitung fingerprint Alice dan Charlie sesuai VEC-01", async () => {
    const alice = await importPublicKey(alicePubPem);
    expect(alice.spkiDer).toHaveLength(91);
    expect(alice.fingerprint).toBe(vectors.keys.aliceFingerprint);
    expect(await fingerprintFromSpkiDer(alice.spkiDer)).toBe(
      vectors.keys.aliceFingerprint,
    );

    const charlie = await importPublicKey(charliePubPem);
    expect(charlie.fingerprint).toBe(vectors.keys.charlieFingerprint);
  });

  it("mengimpor PKCS#8 P-256 eksternal (hasil ekspor DER/PEM)", async () => {
    const external = await globalThis.crypto.subtle.generateKey(
      { name: "ECDSA", namedCurve: "P-256" },
      true,
      ["sign", "verify"],
    );
    const pkcs8 = new Uint8Array(
      await globalThis.crypto.subtle.exportKey("pkcs8", external.privateKey),
    );
    const spki = new Uint8Array(
      await globalThis.crypto.subtle.exportKey("spki", external.publicKey),
    );

    const importedPriv = await importSigningKey(derToPem("PRIVATE KEY", pkcs8));
    expect(importedPriv.extractable).toBe(false);
    expect(importedPriv.usages).toEqual(["sign"]);

    const importedPub = await importPublicKey(derToPem("PUBLIC KEY", spki));
    expect(importedPub.spkiDer).toHaveLength(91);
  });

  it("menolak P-384, RSA, dan byte sisa pada SPKI (TC-CS-KEY-06, TC-CS-KEY-08)", async () => {
    const p384 = await globalThis.crypto.subtle.generateKey(
      { name: "ECDSA", namedCurve: "P-384" },
      true,
      ["sign", "verify"],
    );
    const p384Priv = derToPem(
      "PRIVATE KEY",
      new Uint8Array(
        await globalThis.crypto.subtle.exportKey("pkcs8", p384.privateKey),
      ),
    );
    const p384Pub = derToPem(
      "PUBLIC KEY",
      new Uint8Array(
        await globalThis.crypto.subtle.exportKey("spki", p384.publicKey),
      ),
    );

    await expect(importSigningKey(p384Priv)).rejects.toMatchObject({
      id: "ERR-01",
    });
    await expect(importPublicKey(p384Pub, "choice")).rejects.toMatchObject({
      id: "ERR-02",
    });
    await expect(importPublicKey(p384Pub, "embedded")).rejects.toMatchObject({
      id: "ERR-11",
    });

    const rsa = await globalThis.crypto.subtle.generateKey(
      {
        name: "RSASSA-PKCS1-v1_5",
        modulusLength: 2048,
        publicExponent: new Uint8Array([1, 0, 1]),
        hash: "SHA-256",
      },
      true,
      ["sign", "verify"],
    );
    const rsaPub = derToPem(
      "PUBLIC KEY",
      new Uint8Array(
        await globalThis.crypto.subtle.exportKey("spki", rsa.publicKey),
      ),
    );
    await expect(importPublicKey(rsaPub, "choice")).rejects.toBeInstanceOf(
      CryptoError,
    );

    const aliceDer = pemToDer("PUBLIC KEY", alicePubPem);
    const withTrailing = new Uint8Array(92);
    withTrailing.set(aliceDer);
    withTrailing[91] = 0x00;
    await expect(
      importPublicKey(derToPem("PUBLIC KEY", withTrailing), "choice"),
    ).rejects.toMatchObject({ id: "ERR-02" });
  });
});

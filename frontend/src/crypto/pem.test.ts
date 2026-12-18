import { describe, expect, it } from "vitest";
import { CryptoError } from "./errors.ts";
import { derToPem, pemToDer } from "./pem.ts";
import { alicePrivPem, alicePubPem } from "./testFixtures.ts";

describe("crypto/pem", () => {
  it("melakukan round-trip DER <-> PEM untuk Alice public/private key", () => {
    const pubDer = pemToDer("PUBLIC KEY", alicePubPem);
    expect(pubDer).toHaveLength(91);
    expect(derToPem("PUBLIC KEY", pubDer)).toBe(alicePubPem);

    const privDer = pemToDer("PRIVATE KEY", alicePrivPem);
    expect(privDer).toHaveLength(138);
    expect(derToPem("PRIVATE KEY", privDer)).toBe(alicePrivPem);
  });

  it("menerima CRLF dan spasi tepi (TC-CS-KEY-05)", () => {
    const crlfWithSpaces = `  \r\n${alicePubPem.replace(/\n/g, "\r\n")}   \r\n`;
    const der = pemToDer("PUBLIC KEY", crlfWithSpaces);
    expect(der).toHaveLength(91);
  });

  it("menolak dua blok, tanpa blok, label salah, Base64 rusak, dan melebihi 4096 byte (TC-CS-KEY-06)", () => {
    expect(() =>
      pemToDer("PRIVATE KEY", alicePrivPem + "\n" + alicePrivPem),
    ).toThrow(CryptoError);
    expect(() => pemToDer("PRIVATE KEY", "bukan pem")).toThrow(CryptoError);
    expect(() =>
      pemToDer(
        "PRIVATE KEY",
        alicePrivPem.replace(/PRIVATE KEY/g, "EC PRIVATE KEY"),
      ),
    ).toThrow(CryptoError);
    expect(() =>
      pemToDer(
        "PRIVATE KEY",
        alicePrivPem.replace(/PRIVATE KEY/g, "ENCRYPTED PRIVATE KEY"),
      ),
    ).toThrow(CryptoError);
    expect(() =>
      pemToDer(
        "PRIVATE KEY",
        alicePrivPem.replace(/PRIVATE KEY/g, "RSA PRIVATE KEY"),
      ),
    ).toThrow(CryptoError);

    try {
      pemToDer(
        "PRIVATE KEY",
        alicePrivPem.replace(/PRIVATE KEY/g, "EC PRIVATE KEY"),
      );
    } catch (e) {
      expect((e as CryptoError).id).toBe("ERR-01");
    }

    try {
      pemToDer(
        "PUBLIC KEY",
        alicePubPem.replace(/PUBLIC KEY/g, "EC PUBLIC KEY"),
      );
    } catch (e) {
      expect((e as CryptoError).id).toBe("ERR-02");
    }

    try {
      pemToDer(
        "PUBLIC KEY",
        alicePubPem.replace(/PUBLIC KEY/g, "CERTIFICATE"),
        "ERR-11",
      );
    } catch (e) {
      expect((e as CryptoError).id).toBe("ERR-11");
    }

    expect(() =>
      pemToDer(
        "PUBLIC KEY",
        "-----BEGIN PUBLIC KEY-----\n!!invalid!!\n-----END PUBLIC KEY-----\n",
      ),
    ).toThrow(CryptoError);

    const oversized = `-----BEGIN PUBLIC KEY-----\n${"A".repeat(4100)}\n-----END PUBLIC KEY-----\n`;
    expect(() => pemToDer("PUBLIC KEY", oversized)).toThrow(CryptoError);
  });
});

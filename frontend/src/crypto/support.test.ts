import { afterEach, describe, expect, it } from "vitest";
import { CryptoError } from "./errors.ts";
import { assertCryptoSupported } from "./support.ts";

describe("crypto/support", () => {
  const originalIsSecureContextDesc = Object.getOwnPropertyDescriptor(
    globalThis,
    "isSecureContext",
  );
  const originalCryptoDesc = Object.getOwnPropertyDescriptor(
    globalThis,
    "crypto",
  );

  afterEach(() => {
    if (originalIsSecureContextDesc) {
      Object.defineProperty(
        globalThis,
        "isSecureContext",
        originalIsSecureContextDesc,
      );
    } else {
      Reflect.deleteProperty(globalThis, "isSecureContext");
    }

    if (originalCryptoDesc) {
      Object.defineProperty(globalThis, "crypto", originalCryptoDesc);
    }
  });

  it("lulus pada runtime yang mendukung Web Crypto ECDSA P-256", async () => {
    Object.defineProperty(globalThis, "isSecureContext", {
      value: true,
      configurable: true,
    });
    await expect(assertCryptoSupported()).resolves.toBeUndefined();
  });

  it("melempar ERR-18 jika bukan secure context", async () => {
    Object.defineProperty(globalThis, "isSecureContext", {
      value: false,
      configurable: true,
    });
    await expect(assertCryptoSupported()).rejects.toMatchObject({
      id: "ERR-18",
      code: "CRYPTO_UNSUPPORTED",
    });
  });

  it("melempar ERR-18 jika subtle tidak tersedia atau probe gagal", async () => {
    Object.defineProperty(globalThis, "isSecureContext", {
      value: true,
      configurable: true,
    });
    Object.defineProperty(globalThis, "crypto", {
      value: {},
      configurable: true,
    });

    await expect(assertCryptoSupported()).rejects.toBeInstanceOf(CryptoError);
    await expect(assertCryptoSupported()).rejects.toMatchObject({
      id: "ERR-18",
    });
  });
});

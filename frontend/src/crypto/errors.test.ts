import { describe, expect, it } from "vitest";
import {
  CryptoError,
  ERROR_CATALOG,
  type ErrorId,
  createCryptoError,
  mapDomException,
} from "./errors.ts";

describe("crypto/errors", () => {
  it("memiliki entri lengkap ERR-01 sampai ERR-25 dengan pesan bahasa Indonesia", () => {
    for (let i = 1; i <= 25; i++) {
      const id = `ERR-${String(i).padStart(2, "0")}` as ErrorId;
      const entry = ERROR_CATALOG[id];
      expect(entry).toBeDefined();
      expect(entry.id).toBe(id);
      expect(entry.message.length).toBeGreaterThan(5);
      expect(entry.hint.length).toBeGreaterThan(5);
    }
  });

  it("memetakan DOMException sesuai CS §13.3 tanpa membocorkan pesan asli", () => {
    const secretDom = new DOMException(
      "BEGIN PRIVATE KEY secret leak",
      "DataError",
    );

    const errPkcs8 = mapDomException(secretDom, "import-pkcs8");
    expect(errPkcs8).toBeInstanceOf(CryptoError);
    expect(errPkcs8.id).toBe("ERR-01");
    expect(errPkcs8.message).not.toContain("secret leak");
    expect(errPkcs8.message).not.toContain("BEGIN PRIVATE KEY");

    expect(mapDomException(secretDom, "import-spki-choice").id).toBe("ERR-02");
    expect(mapDomException(secretDom, "import-spki-embedded").id).toBe(
      "ERR-11",
    );
    expect(mapDomException(secretDom, "general").id).toBe("ERR-19");

    const notSup = new DOMException("unsupported", "NotSupportedError");
    expect(mapDomException(notSup, "probe").id).toBe("ERR-18");
    expect(mapDomException(notSup, "general").id).toBe("ERR-19");

    const opErr = new DOMException("op failed", "OperationError");
    expect(mapDomException(opErr, "general").id).toBe("ERR-19");

    const invAccess = new DOMException("bad access", "InvalidAccessError");
    expect(mapDomException(invAccess, "general").id).toBe("ERR-19");

    const existing = createCryptoError("ERR-03");
    expect(mapDomException(existing, "general")).toBe(existing);
  });
});

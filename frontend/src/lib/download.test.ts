import { describe, expect, it } from "vitest";
import {
  buildPrivateKeyFilename,
  buildPublicKeyFilename,
  buildSignatureFilename,
  sanitizeFilenamePart,
  stripLastExtension,
} from "./download.ts";

describe("lib/download", () => {
  it("membentuk nama berkas kunci dan signature yang aman", () => {
    expect(buildPrivateKeyFilename("7e4ad5a8beb683ec")).toBe(
      "ecdsa-p256-private-7e4ad5a8.pem",
    );
    expect(buildPublicKeyFilename("7e4ad5a8beb683ec")).toBe(
      "ecdsa-p256-public-7e4ad5a8.pem",
    );
    expect(stripLastExtension("kontrak.final.pdf")).toBe("kontrak.final");
    expect(buildSignatureFilename("laporan (2026)!.pdf")).toBe(
      "laporan__2026__.sig.json",
    );
    expect(sanitizeFilenamePart("../../evil?name")).toBe("evil_name");
  });
});

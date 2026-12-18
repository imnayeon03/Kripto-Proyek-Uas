import { describe, expect, it } from "vitest";
import { MAX_DOCUMENT_BYTES } from "../crypto/constants.ts";
import {
  formatFileSize,
  getLastExtension,
  validateFileMeta,
} from "./fileGuard.ts";

describe("lib/fileGuard (TC-SIGN-01, FR-04.01)", () => {
  it("menilai ekstensi terakhir case-insensitive dan batas ukuran tepat 10 MB", () => {
    expect(getLastExtension("a.PDF")).toBe(".pdf");
    expect(getLastExtension("a.pdf.exe")).toBe(".exe");

    expect(
      validateFileMeta(
        { name: "a.PDF", size: 100, type: "application/pdf" },
        "document",
      ).ok,
    ).toBe(true);

    expect(
      validateFileMeta(
        { name: "exact.txt", size: MAX_DOCUMENT_BYTES, type: "text/plain" },
        "document",
      ).ok,
    ).toBe(true);

    expect(
      validateFileMeta(
        { name: "a.pdf.exe", size: 100, type: "application/pdf" },
        "document",
      ).error?.id,
    ).toBe("ERR-07");

    expect(
      validateFileMeta(
        { name: "over.txt", size: MAX_DOCUMENT_BYTES + 1, type: "text/plain" },
        "document",
      ).error?.id,
    ).toBe("ERR-08");

    expect(
      validateFileMeta(
        { name: "empty.txt", size: 0, type: "text/plain" },
        "document",
      ).error?.id,
    ).toBe("ERR-09");
  });

  it("memberi peringatan non-blokir bila MIME tidak sesuai ekstensi", () => {
    const res = validateFileMeta(
      { name: "doc.txt", size: 50, type: "application/pdf" },
      "document",
    );
    expect(res.ok).toBe(true);
    expect(res.mimeWarning).toContain("MIME");
  });

  it("memvalidasi berkas signature (.json, <= 64 KB) dan pem (.pem, <= 4 KB)", () => {
    expect(
      validateFileMeta({ name: "a.sig.json", size: 500, type: "" }, "signature")
        .ok,
    ).toBe(true);
    expect(
      validateFileMeta({ name: "a.txt", size: 500, type: "" }, "signature")
        .error?.id,
    ).toBe("ERR-07");
    expect(
      validateFileMeta({ name: "big.json", size: 65_537, type: "" }, "signature")
        .error?.id,
    ).toBe("ERR-08");

    expect(
      validateFileMeta({ name: "k.pem", size: 400, type: "" }, "pem").ok,
    ).toBe(true);
    expect(
      validateFileMeta({ name: "k.txt", size: 400, type: "" }, "pem").error?.id,
    ).toBe("ERR-07");
    expect(
      validateFileMeta({ name: "big.pem", size: 4_097, type: "" }, "pem").error
        ?.id,
    ).toBe("ERR-08");

    expect(formatFileSize(51)).toBe("51 B");
  });
});

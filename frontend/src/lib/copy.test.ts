import { describe, expect, it } from "vitest";
import { COPY } from "./copy.ts";

const uiSources = import.meta.glob("../**/*.tsx", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

describe("lib/copy & UI static scan (UX §9, UX-AC-08, UX-AC-12, UX-AC-13)", () => {
  it("tidak mengandung istilah terlarang pada COPY maupun berkas TSX UI (UX §9.9)", () => {
    const serialized = JSON.stringify(COPY).toLowerCase();
    const strictlyForbidden = [
      "terverifikasi",
      "terpercaya",
      "resmi",
      "mengenkripsi hash",
      "mendekripsi signature",
      "penghapusan memori aman",
      "sah secara hukum",
    ];

    for (const term of strictlyForbidden) {
      expect(serialized).not.toContain(term);
    }

    for (const [filePath, source] of Object.entries(uiSources)) {
      const lower = source.toLowerCase();
      for (const term of strictlyForbidden) {
        expect(lower, `${filePath} mengandung '${term}'`).not.toContain(term);
      }
      // UX-AC-13: tidak ada iframe, dangerouslySetInnerHTML, atau atribut style inline di UI.
      expect(lower, `${filePath} memuat <iframe`).not.toContain("<iframe");
      expect(source, `${filePath} memuat dangerouslySetInnerHTML`).not.toContain(
        "dangerouslySetInnerHTML",
      );
      expect(source, `${filePath} memuat atribut style=`).not.toMatch(
        /\sstyle=\{\{/,
      );
      expect(
        source,
        `${filePath} memuat BEGIN PRIVATE KEY`,
      ).not.toContain("BEGIN PRIVATE KEY");
    }
  });

  it("memuat teks wajib UX §9 secara utuh", () => {
    expect(COPY.keys.w1).toBe(
      "Jika private key hilang, Anda tidak dapat membuat tanda tangan baru dengan kunci ini. Aplikasi tidak dapat memulihkannya.",
    );
    expect(COPY.keys.w2).toBe(
      "Jangan bagikan private key kepada siapa pun. Siapa pun yang memilikinya dapat menandatangani atas nama kunci ini.",
    );
    expect(COPY.privacyNote).toBe(
      "Dokumen diproses di browser Anda dan tidak diunggah.",
    );
    expect(COPY.publishDialog.disclosure).toBe(
      "Data berikut akan dikirim ke direktori dan bersifat publik. Pada versi ini data tidak dapat ditarik kembali. Private key, dokumen, dan signature tidak dikirim.",
    );
  });
});

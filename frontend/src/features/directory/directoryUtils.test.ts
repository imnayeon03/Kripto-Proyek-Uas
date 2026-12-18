import { describe, expect, it } from "vitest";
import { vectors } from "../../crypto/testFixtures.ts";
import {
  buildPaginationSummary,
  compareFingerprintsStrict,
  validateDirectorySearchTerm,
} from "./directoryUtils.ts";

describe("features/directory/directoryUtils", () => {
  it("memvalidasi kata pencarian maksimal 64 karakter tanpa karakter kontrol", () => {
    expect(validateDirectorySearchTerm("  Alice  ")).toEqual({
      ok: true,
      value: "Alice",
    });
    expect(validateDirectorySearchTerm("a".repeat(65)).ok).toBe(false);
    expect(validateDirectorySearchTerm("Alice\n").ok).toBe(false);
  });

  it("membandingkan fingerprint secara ketat (FR-03.15)", () => {
    const aliceFp = vectors.keys.aliceFingerprint;
    expect(compareFingerprintsStrict(aliceFp, aliceFp)).toBe("match");
    expect(compareFingerprintsStrict(aliceFp.toUpperCase(), aliceFp)).toBe(
      "invalid-format",
    );
    expect(
      compareFingerprintsStrict(vectors.keys.charlieFingerprint, aliceFp),
    ).toBe("mismatch");
  });

  it("memformat ringkasan paginasi sesuai UX §8.5", () => {
    expect(buildPaginationSummary(1, 3, 45)).toBe("Halaman 1 dari 3, 45 hasil");
  });
});

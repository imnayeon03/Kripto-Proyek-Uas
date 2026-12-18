import { describe, expect, it } from "vitest";
import { utf8Encode } from "./encoding.ts";
import { sha256Hex } from "./hash.ts";
import {
  originalBytes,
  otherBytes,
  tamperedBytes,
  vectors,
} from "./testFixtures.ts";

describe("crypto/hash (VEC-03, TC-CS-HASH)", () => {
  it("cocok dengan KAT SHA-256 (kosong, abc, 1.000.000 x a)", async () => {
    expect(await sha256Hex(new Uint8Array(0))).toBe(vectors.hashes.empty);
    expect(await sha256Hex(utf8Encode("abc"))).toBe(vectors.hashes.abc);
    const millionA = new Uint8Array(1_000_000).fill(0x61);
    expect(await sha256Hex(millionA)).toBe(vectors.hashes.millionA);
  });

  it("cocok dengan fixture original.txt, tampered.txt, other.txt, LF vs CRLF", async () => {
    expect(await sha256Hex(originalBytes)).toBe(vectors.hashes["original.txt"]);
    expect(await sha256Hex(tamperedBytes)).toBe(vectors.hashes["tampered.txt"]);
    expect(await sha256Hex(otherBytes)).toBe(vectors.hashes["other.txt"]);

    expect(await sha256Hex(utf8Encode("a\nb\n"))).toBe(vectors.hashes.aLFbLF);
    expect(await sha256Hex(utf8Encode("a\r\nb\r\n"))).toBe(
      vectors.hashes.aCRLFbCRLF,
    );
  });
});

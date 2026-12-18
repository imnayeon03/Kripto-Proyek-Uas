import { describe, expect, it } from "vitest";
import {
  base64DecodeStrict,
  base64Encode,
  base64urlDecodeStrict,
  base64urlEncode,
  bytesEqual,
  bytesToHex,
  hexToBytes,
  utf8DecodeStrict,
  utf8Encode,
} from "./encoding.ts";

describe("crypto/encoding", () => {
  it("mengonversi bytes <-> hex lowercase dengan ketat", () => {
    const raw = new Uint8Array([0x00, 0x0f, 0xa5, 0xff]);
    expect(bytesToHex(raw)).toBe("000fa5ff");
    expect(bytesEqual(hexToBytes("000fa5ff"), raw)).toBe(true);
    expect(hexToBytes("")).toEqual(new Uint8Array(0));

    expect(() => hexToBytes("000FA5FF")).toThrow();
    expect(() => hexToBytes("0x00")).toThrow();
    expect(() => hexToBytes("abc")).toThrow();
    expect(() => hexToBytes("00 11")).toThrow();
  });

  it("melakukan round-trip Base64url tanpa padding dan menolak bit sisa non-nol", () => {
    const sample = new Uint8Array(64);
    for (let i = 0; i < 64; i++) sample[i] = (i * 7 + 3) & 0xff;
    const encoded = base64urlEncode(sample);
    expect(encoded).toHaveLength(86);
    expect(encoded).not.toContain("=");
    expect(["A", "Q", "g", "w"]).toContain(encoded.at(-1));
    expect(bytesEqual(base64urlDecodeStrict(encoded), sample)).toBe(true);

    // Mengganti karakter terakhir dari nilai VEC-02 ('A') menjadi 'B' -> bit sisa non-nol (CS §6.5)
    const vec02Sig =
      "o6CDcVlyoW6QYUmpXK0I3xNm_L-NOHqpM4YZ97AW0iyyno79REBFWTna8-EbxW1DyXhLZcQyDKTlBcpgOHQBiA";
    expect(base64urlDecodeStrict(vec02Sig)).toHaveLength(64);
    const nonZeroRemainder = vec02Sig.slice(0, 85) + "B";
    expect(() => base64urlDecodeStrict(nonZeroRemainder)).toThrow();

    // Kasus rem === 3 dengan bit sisa non-nol
    const twoBytes = new Uint8Array([0xff, 0xff]);
    const enc2 = base64urlEncode(twoBytes); // "__8" (8 & 3 === 0 -> ok), "__9" -> bit sisa non-nol
    expect(enc2).toHaveLength(3);
    expect(bytesEqual(base64urlDecodeStrict(enc2), twoBytes)).toBe(true);
    expect(() => base64urlDecodeStrict("__9")).toThrow();

    // Kasus terlarang lainnya
    expect(() => base64urlDecodeStrict(vec02Sig + "==")).toThrow();
    expect(() => base64urlDecodeStrict("abcde")).toThrow(); // len % 4 === 1
    expect(() => base64urlDecodeStrict("ab+d")).toThrow();
    expect(() => base64urlDecodeStrict("ab/d")).toThrow();
  });

  it("melakukan round-trip Base64 standar ketat", () => {
    for (const len of [1, 2, 3, 4, 64, 91]) {
      const data = new Uint8Array(len);
      for (let i = 0; i < len; i++) data[i] = (i * 13 + 1) & 0xff;
      const b64 = base64Encode(data);
      expect(bytesEqual(base64DecodeStrict(b64), data)).toBe(true);
    }

    expect(() => base64DecodeStrict("")).toThrow();
    expect(() => base64DecodeStrict("abc")).toThrow();
    expect(() => base64DecodeStrict("ab=d")).toThrow();
    expect(() => base64DecodeStrict("AB==")).toThrow(); // bit sisa non-nol
    expect(() => base64DecodeStrict("AA_A")).toThrow();
  });

  it("menangani UTF-8 ketat dan menolak surrogate tunggal", () => {
    const bytes = utf8Encode("Alice \"A\" \\ Ünï");
    expect(utf8DecodeStrict(bytes)).toBe("Alice \"A\" \\ Ünï");
    expect(() => utf8Encode("bad\uD800text")).toThrow();
    expect(() => utf8DecodeStrict(new Uint8Array([0xff, 0xfe]))).toThrow();
  });
});

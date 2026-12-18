// Konversi format biner ketat tanpa koreksi diam-diam (CS §15.2, CR-23, NFR-INT-05).

const BASE64_ALPHABET =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const BASE64URL_ALPHABET =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

function buildReverseTable(alphabet: string): Int16Array {
  const table = new Int16Array(128).fill(-1);
  for (let i = 0; i < alphabet.length; i++) {
    table[alphabet.charCodeAt(i)] = i;
  }
  return table;
}

const BASE64_REV = buildReverseTable(BASE64_ALPHABET);
const BASE64URL_REV = buildReverseTable(BASE64URL_ALPHABET);

const utf8Encoder = new TextEncoder();
const utf8DecoderFatal = new TextDecoder("utf-8", {
  fatal: true,
  ignoreBOM: true,
});

export function bytesToHex(bytes: Uint8Array): string {
  let out = "";
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i]!.toString(16).padStart(2, "0");
  }
  return out;
}

export function hexToBytes(hex: string): Uint8Array {
  if (hex.length % 2 !== 0) {
    throw new Error("Panjang string hex harus genap.");
  }
  if (!/^[0-9a-f]*$/.test(hex)) {
    throw new Error("String hex harus hanya memuat karakter lowercase 0-9a-f.");
  }
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function encodeWithAlphabet(bytes: Uint8Array, alphabet: string, pad: boolean): string {
  let out = "";
  const len = bytes.length;
  for (let i = 0; i < len; i += 3) {
    const b0 = bytes[i]!;
    const hasB1 = i + 1 < len;
    const hasB2 = i + 2 < len;
    const b1 = hasB1 ? bytes[i + 1]! : 0;
    const b2 = hasB2 ? bytes[i + 2]! : 0;

    const triplet = (b0 << 16) | (b1 << 8) | b2;
    out += alphabet[(triplet >> 18) & 0x3f]!;
    out += alphabet[(triplet >> 12) & 0x3f]!;
    if (hasB1) {
      out += alphabet[(triplet >> 6) & 0x3f]!;
    } else if (pad) {
      out += "=";
    }
    if (hasB2) {
      out += alphabet[triplet & 0x3f]!;
    } else if (pad) {
      out += "=";
    }
  }
  return out;
}

export function base64Encode(bytes: Uint8Array): string {
  return encodeWithAlphabet(bytes, BASE64_ALPHABET, true);
}

export function base64urlEncode(bytes: Uint8Array): string {
  return encodeWithAlphabet(bytes, BASE64URL_ALPHABET, false);
}

function lookupChar(input: string, index: number, table: Int16Array): number {
  const code = input.charCodeAt(index);
  if (code >= 128) {
    throw new Error("Karakter encoding di luar jangkauan ASCII.");
  }
  const val = table[code]!;
  if (val < 0) {
    throw new Error("Karakter encoding tidak sah.");
  }
  return val;
}

export function base64urlDecodeStrict(input: string): Uint8Array {
  const len = input.length;
  const rem = len % 4;
  if (rem === 1) {
    throw new Error("Panjang Base64url tidak sah.");
  }
  if (len === 0) {
    return new Uint8Array(0);
  }

  const fullQuads = Math.floor(len / 4);
  const outLen = fullQuads * 3 + (rem === 2 ? 1 : rem === 3 ? 2 : 0);
  const out = new Uint8Array(outLen);

  let inIdx = 0;
  let outIdx = 0;

  for (let q = 0; q < fullQuads; q++) {
    const v0 = lookupChar(input, inIdx++, BASE64URL_REV);
    const v1 = lookupChar(input, inIdx++, BASE64URL_REV);
    const v2 = lookupChar(input, inIdx++, BASE64URL_REV);
    const v3 = lookupChar(input, inIdx++, BASE64URL_REV);
    const triplet = (v0 << 18) | (v1 << 12) | (v2 << 6) | v3;
    out[outIdx++] = (triplet >> 16) & 0xff;
    out[outIdx++] = (triplet >> 8) & 0xff;
    out[outIdx++] = triplet & 0xff;
  }

  if (rem === 2) {
    const v0 = lookupChar(input, inIdx++, BASE64URL_REV);
    const v1 = lookupChar(input, inIdx++, BASE64URL_REV);
    // Bit pengisi (4 bit terbawah v1) wajib nol (CS §6.5, CR-23).
    if ((v1 & 0x0f) !== 0) {
      throw new Error("Bit pengisi Base64url tidak nol.");
    }
    out[outIdx++] = (v0 << 2) | (v1 >> 4);
  } else if (rem === 3) {
    const v0 = lookupChar(input, inIdx++, BASE64URL_REV);
    const v1 = lookupChar(input, inIdx++, BASE64URL_REV);
    const v2 = lookupChar(input, inIdx++, BASE64URL_REV);
    // Bit pengisi (2 bit terbawah v2) wajib nol (CS §15.2).
    if ((v2 & 0x03) !== 0) {
      throw new Error("Bit pengisi Base64url tidak nol.");
    }
    out[outIdx++] = (v0 << 2) | (v1 >> 4);
    out[outIdx++] = ((v1 & 0x0f) << 4) | (v2 >> 2);
  }

  return out;
}

export function base64DecodeStrict(input: string): Uint8Array {
  const len = input.length;
  if (len === 0 || len % 4 !== 0) {
    throw new Error("Panjang Base64 harus kelipatan 4 dan tidak kosong.");
  }

  let padding = 0;
  if (input.endsWith("==")) {
    padding = 2;
  } else if (input.endsWith("=")) {
    padding = 1;
  }

  const dataLen = len - padding;
  const fullQuads = padding === 0 ? len / 4 : len / 4 - 1;
  const outLen = (len / 4) * 3 - padding;
  const out = new Uint8Array(outLen);

  let inIdx = 0;
  let outIdx = 0;

  for (let q = 0; q < fullQuads; q++) {
    const v0 = lookupChar(input, inIdx++, BASE64_REV);
    const v1 = lookupChar(input, inIdx++, BASE64_REV);
    const v2 = lookupChar(input, inIdx++, BASE64_REV);
    const v3 = lookupChar(input, inIdx++, BASE64_REV);
    const triplet = (v0 << 18) | (v1 << 12) | (v2 << 6) | v3;
    out[outIdx++] = (triplet >> 16) & 0xff;
    out[outIdx++] = (triplet >> 8) & 0xff;
    out[outIdx++] = triplet & 0xff;
  }

  if (padding === 2) {
    const v0 = lookupChar(input, inIdx++, BASE64_REV);
    const v1 = lookupChar(input, inIdx++, BASE64_REV);
    if ((v1 & 0x0f) !== 0) {
      throw new Error("Bit pengisi Base64 tidak nol.");
    }
    out[outIdx++] = (v0 << 2) | (v1 >> 4);
  } else if (padding === 1) {
    const v0 = lookupChar(input, inIdx++, BASE64_REV);
    const v1 = lookupChar(input, inIdx++, BASE64_REV);
    const v2 = lookupChar(input, inIdx++, BASE64_REV);
    if ((v2 & 0x03) !== 0) {
      throw new Error("Bit pengisi Base64 tidak nol.");
    }
    out[outIdx++] = (v0 << 2) | (v1 >> 4);
    out[outIdx++] = ((v1 & 0x0f) << 4) | (v2 >> 2);
  }

  if (inIdx !== dataLen) {
    throw new Error("Struktur padding Base64 tidak sah.");
  }

  return out;
}

export function utf8Encode(text: string): Uint8Array {
  if (!text.isWellFormed()) {
    throw new Error("Teks memuat surrogate tunggal yang tidak valid.");
  }
  return utf8Encoder.encode(text);
}

export function utf8DecodeStrict(bytes: Uint8Array): string {
  return utf8DecoderFatal.decode(bytes);
}

export function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  if (
    bytes.buffer instanceof ArrayBuffer &&
    bytes.byteOffset === 0 &&
    bytes.byteLength === bytes.buffer.byteLength
  ) {
    return bytes.buffer;
  }
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

export function bytesEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.byteLength !== b.byteLength) {
    return false;
  }
  for (let i = 0; i < a.byteLength; i++) {
    if (a[i] !== b[i]) {
      return false;
    }
  }
  return true;
}

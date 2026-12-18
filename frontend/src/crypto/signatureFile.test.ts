import { describe, expect, it } from "vitest";
import {
  decodeCanonicalSignatureValue,
  parseSignatureJson,
  validateMetadataValues,
} from "./signatureFile.ts";
import { sampleSigText } from "./testFixtures.ts";

describe("crypto/signatureFile (DR-04, DR-05, TC-CS-VER-03/04/10/11)", () => {
  it("menerima sample.sig.json (VEC-05) dan tetap valid saat di-indent ulang / urutan key diacak", () => {
    const res = parseSignatureJson(sampleSigText);
    expect(res.kind).toBe("ok");
    if (res.kind !== "ok") return;

    const val = validateMetadataValues(res.meta);
    expect(val.passed).toBe(true);
    expect(val.signatureBytes).toHaveLength(64);

    // Acak urutan key dan padatkan JSON (TC-CS-VER-09)
    const obj = JSON.parse(sampleSigText) as Record<string, unknown>;
    const reordered = JSON.stringify({
      signature: obj.signature,
      signer: obj.signer,
      timestamp: obj.timestamp,
      curve: obj.curve,
      hashAlgorithm: obj.hashAlgorithm,
      signatureAlgorithm: obj.signatureAlgorithm,
      documentHash: obj.documentHash,
      formatVersion: obj.formatVersion,
    });
    const res2 = parseSignatureJson(reordered);
    expect(res2.kind).toBe("ok");
  });

  it("mengembalikan FORMAT TIDAK DIDUKUNG (ERR-04) untuk skema/versi/algoritma/field ekstra (TC-CS-VER-10)", () => {
    expect(parseSignatureJson("bukan json").kind).toBe("format-unsupported");
    expect(parseSignatureJson("[]").kind).toBe("format-unsupported");
    expect(parseSignatureJson("\uFEFF" + sampleSigText).kind).toBe(
      "format-unsupported",
    );

    const base = JSON.parse(sampleSigText) as Record<string, unknown>;

    const extraRoot = { ...base, extra: 1 };
    expect(parseSignatureJson(JSON.stringify(extraRoot))).toMatchObject({
      kind: "format-unsupported",
      error: { id: "ERR-04" },
    });

    const extraSigner = {
      ...base,
      signer: { ...(base.signer as object), extra: "x" },
    };
    expect(parseSignatureJson(JSON.stringify(extraSigner)).kind).toBe(
      "format-unsupported",
    );

    const missingField = { ...base };
    delete missingField.timestamp;
    expect(parseSignatureJson(JSON.stringify(missingField)).kind).toBe(
      "format-unsupported",
    );

    expect(
      parseSignatureJson(JSON.stringify({ ...base, formatVersion: "2.0" }))
        .kind,
    ).toBe("format-unsupported");
    expect(
      parseSignatureJson(JSON.stringify({ ...base, curve: "P-384" })).kind,
    ).toBe("format-unsupported");
    expect(
      parseSignatureJson(
        JSON.stringify({ ...base, signatureAlgorithm: "RSA" }),
      ).kind,
    ).toBe("format-unsupported");
    expect(
      parseSignatureJson(
        JSON.stringify({
          ...base,
          signature: { ...(base.signature as object), format: "hex" },
        }),
      ).kind,
    ).toBe("format-unsupported");
  });

  it("mengembalikan ERR-11 untuk nilai metadata tidak sah (TC-CS-VER-11)", () => {
    const base = JSON.parse(sampleSigText) as {
      documentHash: { value: string };
      timestamp: string;
      signer: {
        displayName: string;
        publicKeyFingerprint: string;
        publicKeyPem: string;
      };
      signature: { value: string };
    };

    const cases: Array<(clone: typeof base) => void> = [
      (c) => {
        c.documentHash.value = c.documentHash.value.toUpperCase();
      },
      (c) => {
        c.timestamp = "2026-12-11T10:00:00Z";
      },
      (c) => {
        c.timestamp = "2026-02-30T10:00:00.000Z";
      },
      (c) => {
        c.signer.publicKeyFingerprint = c.signer.publicKeyFingerprint.slice(
          0,
          63,
        );
      },
      (c) => {
        c.signer.displayName = "a".repeat(65);
      },
    ];

    for (const mutate of cases) {
      const clone = JSON.parse(sampleSigText) as typeof base;
      mutate(clone);
      const parsed = parseSignatureJson(JSON.stringify(clone));
      expect(parsed.kind).toBe("ok");
      if (parsed.kind === "ok") {
        const val = validateMetadataValues(parsed.meta);
        expect(val.passed).toBe(false);
        expect(val.errors[0]?.id).toBe("ERR-11");
      }
    }
  });

  it("menolak signature non-kanonis (63/65 byte, padding, huruf akhir bukan A/Q/g/w) -> ERR-05 (TC-CS-VER-04)", () => {
    const valid =
      "o6CDcVlyoW6QYUmpXK0I3xNm_L-NOHqpM4YZ97AW0iyyno79REBFWTna8-EbxW1DyXhLZcQyDKTlBcpgOHQBiA";
    expect(decodeCanonicalSignatureValue(valid)).toHaveLength(64);
    expect(decodeCanonicalSignatureValue(valid.slice(0, 85))).toBeNull();
    expect(decodeCanonicalSignatureValue(valid + "A")).toBeNull();
    expect(decodeCanonicalSignatureValue(valid + "==")).toBeNull();
    expect(decodeCanonicalSignatureValue(valid.slice(0, 85) + "B")).toBeNull();
    expect(decodeCanonicalSignatureValue(valid.replace("-", "+"))).toBeNull();

    const clone = JSON.parse(sampleSigText) as {
      signature: { value: string };
    };
    clone.signature.value = clone.signature.value.slice(0, 85) + "B";
    const parsed = parseSignatureJson(JSON.stringify(clone));
    expect(parsed.kind).toBe("ok");
    if (parsed.kind === "ok") {
      const val = validateMetadataValues(parsed.meta);
      expect(val.passed).toBe(false);
      expect(val.signatureBytes).toBeNull();
      expect(val.errors.some((e) => e.id === "ERR-05")).toBe(true);
    }
  });
});

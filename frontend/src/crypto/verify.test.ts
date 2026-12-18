import { describe, expect, it, vi } from "vitest";
import {
  base64urlDecodeStrict,
  base64urlEncode,
  hexToBytes,
  toArrayBuffer,
  utf8Encode,
} from "./encoding.ts";
import { importPublicKey, importSigningKey } from "./keys.ts";
import { buildCanonicalPayload } from "./payload.ts";
import { signDocument } from "./sign.ts";
import {
  alicePrivPem,
  alicePubPem,
  charliePubPem,
  originalBytes,
  otherBytes,
  sampleSigText,
  tamperedBytes,
  vectors,
} from "./testFixtures.ts";
import {
  type CheckStatus,
  type VerificationChecks,
  deriveStatus,
  verifyDocument,
} from "./verify.ts";

describe("crypto/verify (VEC-02, VEC-05, VEC-06, VEC-07, VEC-08, TC-CS-VER)", () => {
  it("menguji deriveStatus pada seluruh 3^4 = 81 kombinasi pemeriksaan (TC-CS-VER-18)", () => {
    const states: readonly CheckStatus[] = [
      "lulus",
      "gagal",
      "tidak dijalankan",
    ];
    let count = 0;

    for (const metadata of states) {
      for (const hash of states) {
        for (const fingerprint of states) {
          for (const ecdsa of states) {
            count++;
            const checks: VerificationChecks = {
              metadata,
              hash,
              fingerprint,
              ecdsa,
            };
            const expectedValid =
              metadata === "lulus" &&
              hash === "lulus" &&
              fingerprint === "lulus" &&
              ecdsa === "lulus";

            expect(
              deriveStatus({ schemaUnsupported: false, checks }),
            ).toBe(expectedValid ? "VALID" : "TIDAK VALID");

            expect(
              deriveStatus({ schemaUnsupported: true, checks }),
            ).toBe("FORMAT TIDAK DIDUKUNG");
          }
        }
      }
    }
    expect(count).toBe(81);
  });

  it("memverifikasi signature referensi VEC-02 / VEC-05 -> VALID untuk semua sumber kunci (S1, TC-CS-VER-01)", async () => {
    const rLocal = await verifyDocument({
      documentBytes: originalBytes,
      documentName: "original.txt",
      signatureInput: sampleSigText,
      keySource: { kind: "local", publicKeyPem: alicePubPem },
    });
    expect(rLocal.kind).toBe("report");
    if (rLocal.kind !== "report") return;
    expect(rLocal.status).toBe("VALID");
    expect(rLocal.checks).toEqual({
      metadata: "lulus",
      hash: "lulus",
      fingerprint: "lulus",
      ecdsa: "lulus",
    });
    expect(rLocal.keySourceLabel).toBe("Berkas lokal");
    expect(rLocal.embeddedKeyWarning).toBe(false);

    const rDir = await verifyDocument({
      documentBytes: originalBytes,
      documentName: "original.txt",
      signatureInput: sampleSigText,
      keySource: {
        kind: "directory",
        publicKeyPem: alicePubPem,
        expectedFingerprint: vectors.keys.aliceFingerprint,
      },
    });
    expect(rDir.kind).toBe("report");
    if (rDir.kind === "report") {
      expect(rDir.status).toBe("VALID");
      expect(rDir.keySourceLabel).toBe("Direktori");
      expect(rDir.embeddedKeyWarning).toBe(false);
    }

    const rEmbedded = await verifyDocument({
      documentBytes: originalBytes,
      documentName: "original.txt",
      signatureInput: sampleSigText,
      keySource: { kind: "embedded" },
    });
    expect(rEmbedded.kind).toBe("report");
    if (rEmbedded.kind === "report") {
      expect(rEmbedded.status).toBe("VALID");
      expect(rEmbedded.keySourceLabel).toBe("Tertanam dalam signature");
      expect(rEmbedded.embeddedKeyWarning).toBe(true);
    }
  });

  it("menjalankan S2 (tampered.txt) sesuai VEC-08 Opsi A dan membandingkan Opsi B (TC-CS-VER-05)", async () => {
    const rA = await verifyDocument({
      documentBytes: tamperedBytes,
      documentName: "tampered.txt",
      signatureInput: sampleSigText,
      keySource: { kind: "local", publicKeyPem: alicePubPem },
    });
    expect(rA.kind).toBe("report");
    if (rA.kind !== "report") return;
    expect(rA.status).toBe("TIDAK VALID");
    expect(rA.checks).toEqual({
      metadata: "lulus",
      hash: "gagal",
      fingerprint: "lulus",
      ecdsa: "gagal",
    });
    expect(rA.reasons.map((r) => r.id)).toEqual(["ERR-06", "ERR-14"]);

    const rB = await verifyDocument({
      documentBytes: tamperedBytes,
      documentName: "tampered.txt",
      signatureInput: sampleSigText,
      keySource: { kind: "local", publicKeyPem: alicePubPem },
      payloadMode: "B",
    });
    expect(rB.kind).toBe("report");
    if (rB.kind === "report") {
      expect(rB.status).toBe("TIDAK VALID");
      expect(rB.checks.hash).toBe("gagal");
      expect(rB.checks.ecdsa).toBe("lulus");
    }
  });

  it("menjalankan S3a (kunci Charlie) dan S3b (signature other.txt VEC-06) sesuai VEC-08 (TC-CS-VER-08)", async () => {
    const r3a = await verifyDocument({
      documentBytes: originalBytes,
      documentName: "original.txt",
      signatureInput: sampleSigText,
      keySource: { kind: "local", publicKeyPem: charliePubPem },
    });
    expect(r3a.kind).toBe("report");
    if (r3a.kind === "report") {
      expect(r3a.status).toBe("TIDAK VALID");
      expect(r3a.checks).toEqual({
        metadata: "lulus",
        hash: "lulus",
        fingerprint: "gagal",
        ecdsa: "gagal",
      });
      expect(r3a.reasons.map((r) => r.id)).toEqual(["ERR-13", "ERR-14"]);
    }

    const sigOtherJson = JSON.parse(sampleSigText) as {
      documentHash: { value: string };
      signature: { value: string };
    };
    sigOtherJson.documentHash.value = vectors.hashes["other.txt"];
    sigOtherJson.signature.value = vectors.vec06.signatureValue;
    const sigOtherText = JSON.stringify(sigOtherJson);

    const validOther = await verifyDocument({
      documentBytes: otherBytes,
      documentName: "other.txt",
      signatureInput: sigOtherText,
      keySource: { kind: "local", publicKeyPem: alicePubPem },
    });
    expect(validOther.kind).toBe("report");
    if (validOther.kind === "report") {
      expect(validOther.status).toBe("VALID");
    }

    const r3b = await verifyDocument({
      documentBytes: originalBytes,
      documentName: "original.txt",
      signatureInput: sigOtherText,
      keySource: { kind: "local", publicKeyPem: alicePubPem },
    });
    expect(r3b.kind).toBe("report");
    if (r3b.kind === "report") {
      expect(r3b.status).toBe("TIDAK VALID");
      expect(r3b.checks).toEqual({
        metadata: "lulus",
        hash: "gagal",
        fingerprint: "lulus",
        ecdsa: "gagal",
      });
    }
  });

  it("menggagalkan verifikasi saat metadata VEC-07 diubah (TC-CS-VER-06)", async () => {
    // 1. Ubah timestamp atau displayName -> METADATA lulus, ECDSA gagal -> TIDAK VALID
    for (const mutate of [
      (o: Record<string, unknown>) => {
        o.timestamp = "2026-12-11T10:00:01.000Z";
      },
      (o: Record<string, unknown>) => {
        (o.signer as Record<string, unknown>).displayName = "Alicia";
      },
    ]) {
      const obj = JSON.parse(sampleSigText) as Record<string, unknown>;
      mutate(obj);
      const res = await verifyDocument({
        documentBytes: originalBytes,
        documentName: "original.txt",
        signatureInput: JSON.stringify(obj),
        keySource: { kind: "local", publicKeyPem: alicePubPem },
      });
      expect(res.kind).toBe("report");
      if (res.kind === "report") {
        expect(res.status).toBe("TIDAK VALID");
        expect(res.checks.metadata).toBe("lulus");
        expect(res.checks.ecdsa).toBe("gagal");
      }
    }

    // 2. Ubah documentHash agar cocok dengan tampered.txt, verifikasi dengan tampered.txt -> HASH lulus, ECDSA gagal -> TIDAK VALID
    const tamperedHashObj = JSON.parse(sampleSigText) as {
      documentHash: { value: string };
    };
    tamperedHashObj.documentHash.value = vectors.hashes["tampered.txt"];
    const resTamperedMatch = await verifyDocument({
      documentBytes: tamperedBytes,
      documentName: "tampered.txt",
      signatureInput: JSON.stringify(tamperedHashObj),
      keySource: { kind: "local", publicKeyPem: alicePubPem },
    });
    expect(resTamperedMatch.kind).toBe("report");
    if (resTamperedMatch.kind === "report") {
      expect(resTamperedMatch.status).toBe("TIDAK VALID");
      expect(resTamperedMatch.checks.hash).toBe("lulus");
      expect(resTamperedMatch.checks.ecdsa).toBe("gagal");
    }

    // 3. Ubah publicKeyFingerprint ke Charlie (dengan kunci Alice) -> FINGERPRINT gagal -> TIDAK VALID
    const fpObj = JSON.parse(sampleSigText) as {
      signer: { publicKeyFingerprint: string };
    };
    fpObj.signer.publicKeyFingerprint = vectors.keys.charlieFingerprint;
    const resFp = await verifyDocument({
      documentBytes: originalBytes,
      documentName: "original.txt",
      signatureInput: JSON.stringify(fpObj),
      keySource: { kind: "local", publicKeyPem: alicePubPem },
    });
    expect(resFp.kind).toBe("report");
    if (resFp.kind === "report") {
      expect(resFp.status).toBe("TIDAK VALID");
      expect(resFp.checks.fingerprint).toBe("gagal");
    }
  });

  it("menolak digest dokumen mentah sebagai payload signature (VEC-02: no double-hash bug)", async () => {
    const alicePub = await importPublicKey(alicePubPem);
    const sigBytes = base64urlDecodeStrict(vectors.vec02.signatureValue);
    const docHashHexBytes = utf8Encode(vectors.hashes["original.txt"]);
    const docHashRawBytes = hexToBytes(vectors.hashes["original.txt"]);

    expect(
      await globalThis.crypto.subtle.verify(
        { name: "ECDSA", hash: "SHA-256" },
        alicePub.publicKey,
        toArrayBuffer(sigBytes),
        toArrayBuffer(docHashHexBytes),
      ),
    ).toBe(false);

    expect(
      await globalThis.crypto.subtle.verify(
        { name: "ECDSA", hash: "SHA-256" },
        alicePub.publicKey,
        toArrayBuffer(sigBytes),
        toArrayBuffer(docHashRawBytes),
      ),
    ).toBe(false);
  });

  it("menolak signature acak 64 byte meski HASH lulus (TC-CS-VER-07)", async () => {
    const obj = JSON.parse(sampleSigText) as {
      signature: { value: string };
    };
    const random64 = globalThis.crypto.getRandomValues(new Uint8Array(64));
    obj.signature.value = base64urlEncode(random64);

    const res = await verifyDocument({
      documentBytes: originalBytes,
      documentName: "original.txt",
      signatureInput: JSON.stringify(obj),
      keySource: { kind: "local", publicKeyPem: alicePubPem },
    });
    expect(res.kind).toBe("report");
    if (res.kind === "report") {
      expect(res.checks.hash).toBe("lulus");
      expect(res.checks.ecdsa).toBe("gagal");
      expect(res.status).toBe("TIDAK VALID");
    }
  });

  it("tidak memanggil subtle.verify bila signature non-kanonis (ERR-05, TC-CS-VER-04)", async () => {
    const verifySpy = vi.spyOn(globalThis.crypto.subtle, "verify");
    try {
      const obj = JSON.parse(sampleSigText) as {
        signature: { value: string };
      };
      obj.signature.value = obj.signature.value.slice(0, 85) + "B";

      const res = await verifyDocument({
        documentBytes: originalBytes,
        documentName: "original.txt",
        signatureInput: JSON.stringify(obj),
        keySource: { kind: "local", publicKeyPem: alicePubPem },
      });

      expect(verifySpy).not.toHaveBeenCalled();
      expect(res.kind).toBe("report");
      if (res.kind === "report") {
        expect(res.status).toBe("TIDAK VALID");
        expect(res.checks.metadata).toBe("gagal");
        expect(res.checks.ecdsa).toBe("tidak dijalankan");
        expect(res.reasons.some((r) => r.id === "ERR-05")).toBe(true);
      }
    } finally {
      verifySpy.mockRestore();
    }
  });

  it("menangani publicKeyPem tertanam diganti kunci Charlie (TC-CS-VER-12), kunci pilihan rusak (TC-CS-VER-13), dan input hilang (TC-CS-VER-14)", async () => {
    const obj = JSON.parse(sampleSigText) as {
      signer: { publicKeyPem: string };
    };
    obj.signer.publicKeyPem = charliePubPem;

    const r12 = await verifyDocument({
      documentBytes: originalBytes,
      documentName: "original.txt",
      signatureInput: JSON.stringify(obj),
      keySource: { kind: "embedded" },
    });
    expect(r12.kind).toBe("report");
    if (r12.kind === "report") {
      expect(r12.status).toBe("TIDAK VALID");
      expect(r12.checks.fingerprint).toBe("gagal");
      expect(r12.checks.ecdsa).toBe("gagal");
    }

    const r13 = await verifyDocument({
      documentBytes: originalBytes,
      documentName: "original.txt",
      signatureInput: sampleSigText,
      keySource: { kind: "local", publicKeyPem: "bukan pem" },
    });
    expect(r13).toMatchObject({
      kind: "input-error",
      error: { id: "ERR-02" },
    });

    const r14 = await verifyDocument({
      documentBytes: null,
      documentName: "",
      signatureInput: sampleSigText,
      keySource: { kind: "embedded" },
    });
    expect(r14).toMatchObject({
      kind: "input-error",
      error: { id: "ERR-10" },
    });
  });

  it("mengembalikan FORMAT TIDAK DIDUKUNG untuk field ekstra atau versi 2.0", async () => {
    const obj = JSON.parse(sampleSigText) as Record<string, unknown>;
    obj.extraField = true;
    const res = await verifyDocument({
      documentBytes: originalBytes,
      documentName: "original.txt",
      signatureInput: JSON.stringify(obj),
      keySource: { kind: "local", publicKeyPem: alicePubPem },
    });
    expect(res.kind).toBe("report");
    if (res.kind === "report") {
      expect(res.status).toBe("FORMAT TIDAK DIDUKUNG");
      expect(res.reasons[0]?.id).toBe("ERR-04");
    }
  });

  it("menjalankan siklus penuh signDocument -> verifyDocument dengan kunci hasil impor dan deterministik (TC-CS-VER-16/17)", async () => {
    const signingKey = await importSigningKey(alicePrivPem);
    const signed = await signDocument({
      documentBytes: originalBytes,
      documentName: "original.txt",
      signingKey,
      publicKeyPem: alicePubPem,
      displayName: "Alice",
    });

    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date("2000-01-01T00:00:00.000Z"));
      const verified = await verifyDocument({
        documentBytes: originalBytes,
        documentName: "copy-name.txt",
        signatureInput: signed.signatureJson,
        keySource: { kind: "local", publicKeyPem: alicePubPem },
      });
      expect(verified.kind).toBe("report");
      if (verified.kind === "report") {
        expect(verified.status).toBe("VALID");
      }
    } finally {
      vi.useRealTimers();
    }

    const vecPayload = buildCanonicalPayload({
      formatVersion: "1.0",
      documentHash: vectors.hashes["original.txt"],
      hashAlgorithm: "SHA-256",
      signatureAlgorithm: "ECDSA",
      curve: "P-256",
      timestamp: "2026-12-11T10:00:00.000Z",
      signerDisplayName: "Alice",
      publicKeyFingerprint: vectors.keys.aliceFingerprint,
    });
    expect(vecPayload.bytes).toHaveLength(333);
  });
});

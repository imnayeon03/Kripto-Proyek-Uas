# Fixtures Uji Kriptografi (CS §14)

**PERINGATAN: HANYA UNTUK UJI.**
Kunci privat dan publik di direktori ini berasal dari test vector (`docs/cryptography-specification.md` §14).
DILARANG menggunakan kunci ini untuk dokumen nyata atau di luar pengujian.

## Daftar Berkas

- `original.txt` — Dokumen asli (51 byte, diakhiri LF `0x0a`), SHA-256: `e83421d09097ceda4cb574a9601f5fd49c1162bfc588cc1b59812292342a071d`
- `tampered.txt` — Dokumen termodifikasi 1 karakter (`.` → `,`, 51 byte, LF `0x0a`), SHA-256: `2db8172786d21bdf3b2dff59d245be8135fab15521a52986274ab8ac11550520`
- `other.txt` — Dokumen lain (30 byte, LF `0x0a`), SHA-256: `625d20982ff0848cc2c262d4ba69fd1f196dffb908bfc2aef88b35c9fbf4f0e1`
- `alice.private.pem` — Private key uji Alice (PKCS#8, ECDSA P-256, HANYA UNTUK UJI)
- `alice.public.pem` — Public key uji Alice (SPKI, ECDSA P-256, HANYA UNTUK UJI)
- `charlie.public.pem` — Public key uji Charlie (SPKI, ECDSA P-256, HANYA UNTUK UJI)
- `sample.sig.json` — Detached signature VEC-05 untuk `original.txt` oleh Alice
- `vectors.json` — Nilai hash, fingerprint, payload kanonis, dan signature referensi CS §14

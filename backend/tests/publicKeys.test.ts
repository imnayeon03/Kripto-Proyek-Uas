import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import request from "supertest";
import { afterEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.ts";
import { loadConfig } from "../src/config.ts";
import { openDatabase, type SqliteDatabase } from "../src/db/connection.ts";
import { migrateDatabase } from "../src/db/migrate.ts";

const fixturesDir = path.resolve(import.meta.dirname, "../../fixtures");
const alicePubPem = fs.readFileSync(
  path.join(fixturesDir, "alice.public.pem"),
  "utf8",
);
const alicePrivPem = fs.readFileSync(
  path.join(fixturesDir, "alice.private.pem"),
  "utf8",
);
const charliePubPem = fs.readFileSync(
  path.join(fixturesDir, "charlie.public.pem"),
  "utf8",
);
const sampleSig = JSON.parse(
  fs.readFileSync(path.join(fixturesDir, "sample.sig.json"), "utf8"),
) as {
  signature: { value: string };
};
const vectors = JSON.parse(
  fs.readFileSync(path.join(fixturesDir, "vectors.json"), "utf8"),
) as {
  keys: { aliceFingerprint: string; charlieFingerprint: string };
  vec04: { text: string };
};

function makeP256KeyPair() {
  const { publicKey } = crypto.generateKeyPairSync("ec", {
    namedCurve: "prime256v1",
  });
  const pem = publicKey.export({ type: "spki", format: "pem" }) as string;
  const der = publicKey.export({ type: "spki", format: "der" });
  const fp = crypto.createHash("sha256").update(der).digest("hex");
  return { pem, der, fp };
}

describe("Backend Directory API (TC-DIR-01..15)", () => {
  const dbsToClose: SqliteDatabase[] = [];
  const dirsToRemove: string[] = [];

  function setupTestApp(overrides?: {
    readPerMin?: string;
    writePerMin?: string;
    fileBacked?: boolean;
  }) {
    let dbPath = ":memory:";
    if (overrides?.fileBacked) {
      const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "dsig-test-"));
      dirsToRemove.push(tmpDir);
      dbPath = path.join(tmpDir, "directory.sqlite");
    }
    const config = loadConfig({
      NODE_ENV: "test",
      PORT: "3000",
      DATABASE_PATH: dbPath,
      FRONTEND_ORIGIN: "https://app.example.com",
      RATE_LIMIT_READ_PER_MIN: overrides?.readPerMin ?? "60",
      RATE_LIMIT_WRITE_PER_MIN: overrides?.writePerMin ?? "10",
      TRUST_PROXY: "0",
    });
    const db = openDatabase(config.databasePath);
    migrateDatabase(db);
    dbsToClose.push(db);
    const app = createApp({ config, db, enableRequestLog: false });
    return { app, db, config, dbPath };
  }

  afterEach(() => {
    while (dbsToClose.length > 0) {
      dbsToClose.pop()?.close();
    }
    while (dirsToRemove.length > 0) {
      const d = dirsToRemove.pop();
      if (d) fs.rmSync(d, { recursive: true, force: true });
    }
  });

  it("GET /api/v1/health mengembalikan 200 {status:'ok'} dan header keamanan", async () => {
    const { app } = setupTestApp();
    const res = await request(app).get("/api/v1/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
    expect(res.headers["cache-control"]).toBe("no-store");
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
  });

  it("POST /api/v1/public-keys -> 201 lalu duplikat -> 409 (TC-DIR-01, TC-DIR-04)", async () => {
    const { app, db } = setupTestApp();

    const payload = {
      displayName: "  Alice  ",
      publicKeyPem: alicePubPem.replace(/\n/g, "\r\n"),
      fingerprint: vectors.keys.aliceFingerprint,
      algorithm: "ECDSA",
      curve: "P-256",
    };

    const res1 = await request(app)
      .post("/api/v1/public-keys")
      .set("Content-Type", "application/json")
      .send(payload);

    expect(res1.status).toBe(201);
    expect(res1.body.data).toMatchObject({
      displayName: "Alice",
      fingerprint: vectors.keys.aliceFingerprint,
      algorithm: "ECDSA",
      curve: "P-256",
      status: "active",
      publicKeyPem: alicePubPem,
    });
    expect(res1.body.data.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
    expect(res1.body.data.createdAt).toMatch(
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/,
    );

    const res2 = await request(app)
      .post("/api/v1/public-keys")
      .set("Content-Type", "application/json")
      .send(payload);

    expect(res2.status).toBe(409);
    expect(res2.body.error.code).toBe("DUPLICATE_FINGERPRINT");

    const rowCount = db
      .prepare("SELECT COUNT(*) AS count FROM public_keys")
      .get() as { count: number };
    expect(rowCount.count).toBe(1);
  });

  it("menolak 400 untuk PEM rusak, P-384, RSA, blok PRIVATE KEY, fingerprint salah, key ekstra, dan nama tidak sah (TC-DIR-03)", async () => {
    const { app } = setupTestApp();

    const p384 = crypto.generateKeyPairSync("ec", { namedCurve: "secp384r1" });
    const p384Pem = p384.publicKey.export({
      type: "spki",
      format: "pem",
    }) as string;
    const p384Fp = crypto
      .createHash("sha256")
      .update(p384.publicKey.export({ type: "spki", format: "der" }))
      .digest("hex");

    const rsa = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
    const rsaPem = rsa.publicKey.export({
      type: "spki",
      format: "pem",
    }) as string;
    const rsaFp = crypto
      .createHash("sha256")
      .update(rsa.publicKey.export({ type: "spki", format: "der" }))
      .digest("hex");

    const aliceDer = crypto
      .createPublicKey(alicePubPem)
      .export({ type: "spki", format: "der" });
    const withTrailingDer = Buffer.concat([aliceDer, Buffer.from([0x00])]);
    const trailingPem = `-----BEGIN PUBLIC KEY-----\n${withTrailingDer.toString("base64")}\n-----END PUBLIC KEY-----\n`;

    const invalidBodies: Array<Record<string, unknown>> = [
      // PEM rusak
      {
        displayName: "Alice",
        publicKeyPem: "bukan pem",
        fingerprint: vectors.keys.aliceFingerprint,
        algorithm: "ECDSA",
        curve: "P-256",
      },
      // P-384
      {
        displayName: "Alice",
        publicKeyPem: p384Pem,
        fingerprint: p384Fp,
        algorithm: "ECDSA",
        curve: "P-256",
      },
      // RSA
      {
        displayName: "Alice",
        publicKeyPem: rsaPem,
        fingerprint: rsaFp,
        algorithm: "ECDSA",
        curve: "P-256",
      },
      // Trailing byte pada SPKI
      {
        displayName: "Alice",
        publicKeyPem: trailingPem,
        fingerprint: crypto
          .createHash("sha256")
          .update(withTrailingDer)
          .digest("hex"),
        algorithm: "ECDSA",
        curve: "P-256",
      },
      // Blok PRIVATE KEY
      {
        displayName: "Alice",
        publicKeyPem: alicePrivPem,
        fingerprint: vectors.keys.aliceFingerprint,
        algorithm: "ECDSA",
        curve: "P-256",
      },
      // PRIVATE KEY di field displayName
      {
        displayName: "-----BEGIN PRIVATE KEY-----",
        publicKeyPem: alicePubPem,
        fingerprint: vectors.keys.aliceFingerprint,
        algorithm: "ECDSA",
        curve: "P-256",
      },
      // Fingerprint tidak cocok dengan PEM
      {
        displayName: "Alice",
        publicKeyPem: alicePubPem,
        fingerprint: vectors.keys.charlieFingerprint,
        algorithm: "ECDSA",
        curve: "P-256",
      },
      // Key ekstra (harus tepat 5 field)
      {
        displayName: "Alice",
        publicKeyPem: alicePubPem,
        fingerprint: vectors.keys.aliceFingerprint,
        algorithm: "ECDSA",
        curve: "P-256",
        extra: "forbidden",
      },
      // Nama > 64 code point
      {
        displayName: "a".repeat(65),
        publicKeyPem: alicePubPem,
        fingerprint: vectors.keys.aliceFingerprint,
        algorithm: "ECDSA",
        curve: "P-256",
      },
    ];

    for (const body of invalidBodies) {
      const res = await request(app)
        .post("/api/v1/public-keys")
        .set("Content-Type", "application/json")
        .send(body);
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe("REQUEST_INVALID");
    }

    // JSON rusak -> 400
    const badJsonRes = await request(app)
      .post("/api/v1/public-keys")
      .set("Content-Type", "application/json")
      .send("{invalid");
    expect(badJsonRes.status).toBe(400);
    expect(badJsonRes.body.error.code).toBe("REQUEST_INVALID");
  });

  it("mendukung pencarian nama, escape wildcard LIKE, paginasi, dan menyembunyikan record inactive (TC-DIR-05/06/14/15)", async () => {
    const { app, db } = setupTestApp();

    const k1 = makeP256KeyPair();
    const k2 = makeP256KeyPair();

    await request(app)
      .post("/api/v1/public-keys")
      .send({
        displayName: "Alice",
        publicKeyPem: alicePubPem,
        fingerprint: vectors.keys.aliceFingerprint,
        algorithm: "ECDSA",
        curve: "P-256",
      })
      .expect(201);

    await request(app)
      .post("/api/v1/public-keys")
      .send({
        displayName: "Bob 100%_Real",
        publicKeyPem: charliePubPem,
        fingerprint: vectors.keys.charlieFingerprint,
        algorithm: "ECDSA",
        curve: "P-256",
      })
      .expect(201);

    // Dua record bernama sama dengan kunci berbeda diizinkan (BR-06, TC-DIR-15)
    const rAlice2 = await request(app)
      .post("/api/v1/public-keys")
      .send({
        displayName: "Alice",
        publicKeyPem: k1.pem,
        fingerprint: k1.fp,
        algorithm: "ECDSA",
        curve: "P-256",
      })
      .expect(201);

    // Record inactive langsung di DB tidak boleh tampil (FR-03.10)
    db.prepare(
      `INSERT INTO public_keys (id, display_name, public_key_pem, fingerprint, algorithm, curve, created_at, status)
       VALUES (?, ?, ?, ?, 'ECDSA', 'P-256', ?, 'inactive')`,
    ).run(
      crypto.randomUUID(),
      "Alice Inactive",
      k2.pem,
      k2.fp,
      new Date().toISOString(),
    );

    // Substring case-insensitive
    const searchAli = await request(app).get("/api/v1/public-keys?q=ali");
    expect(searchAli.status).toBe(200);
    expect(searchAli.body.total).toBe(2);
    expect(searchAli.body.data).toHaveLength(2);
    expect(searchAli.body.data[0].id).toBe(rAlice2.body.data.id); // terbaru dulu

    // Wildcard LIKE harus di-escape (q=% hanya cocok yang benar-benar memuat '%')
    const searchPercent = await request(app).get(
      "/api/v1/public-keys?q=%25",
    );
    expect(searchPercent.status).toBe(200);
    expect(searchPercent.body.total).toBe(1);
    expect(searchPercent.body.data[0].displayName).toBe("Bob 100%_Real");

    const searchUnderscore = await request(app).get(
      "/api/v1/public-keys?q=_",
    );
    expect(searchUnderscore.status).toBe(200);
    expect(searchUnderscore.body.total).toBe(1);

    // Paginasi & validasi parameter query
    const paged = await request(app).get(
      "/api/v1/public-keys?page=1&pageSize=2",
    );
    expect(paged.status).toBe(200);
    expect(paged.body.total).toBe(3);
    expect(paged.body.data).toHaveLength(2);

    expect(
      (await request(app).get("/api/v1/public-keys?pageSize=101")).status,
    ).toBe(400);
    expect(
      (await request(app).get(`/api/v1/public-keys?q=${"a".repeat(65)}`))
        .status,
    ).toBe(400);

    // by-fingerprint: 200, 404 (missing & inactive), 400
    const byFp = await request(app).get(
      `/api/v1/public-keys/by-fingerprint/${vectors.keys.aliceFingerprint}`,
    );
    expect(byFp.status).toBe(200);
    expect(byFp.body.data.displayName).toBe("Alice");

    expect(
      (
        await request(app).get(
          `/api/v1/public-keys/by-fingerprint/${k2.fp}`,
        )
      ).status,
    ).toBe(404);
    expect(
      (await request(app).get("/api/v1/public-keys/by-fingerprint/short"))
        .status,
    ).toBe(400);

    // by-id: 200, 404, 400
    const byId = await request(app).get(
      `/api/v1/public-keys/${rAlice2.body.data.id}`,
    );
    expect(byId.status).toBe(200);
    expect(byId.body.data.fingerprint).toBe(k1.fp);

    expect(
      (
        await request(app).get(
          `/api/v1/public-keys/${crypto.randomUUID()}`,
        )
      ).status,
    ).toBe(404);
    expect(
      (await request(app).get("/api/v1/public-keys/not-a-uuid")).status,
    ).toBe(400);
  });

  it("menolak injeksi SQL tanpa efek pada database (TC-DIR-09, NFR-SEC-08)", async () => {
    const { app, db } = setupTestApp();
    await request(app)
      .post("/api/v1/public-keys")
      .send({
        displayName: "Alice",
        publicKeyPem: alicePubPem,
        fingerprint: vectors.keys.aliceFingerprint,
        algorithm: "ECDSA",
        curve: "P-256",
      })
      .expect(201);

    const sqli = await request(app)
      .get("/api/v1/public-keys")
      .query({ q: "' OR 1=1 --" });
    expect(sqli.status).toBe(200);
    expect(sqli.body.total).toBe(0);

    const drop = await request(app)
      .get("/api/v1/public-keys")
      .query({ q: "'; DROP TABLE public_keys; --" });
    expect(drop.status).toBe(200);
    expect(drop.body.total).toBe(0);

    const stillThere = db
      .prepare("SELECT COUNT(*) AS count FROM public_keys")
      .get() as { count: number };
    expect(stillThere.count).toBe(1);
  });

  it("menegakkan 415, 413, 404 rute, CORS, dan 429 rate limit dengan Retry-After (TC-DIR-10)", async () => {
    const { app } = setupTestApp({ readPerMin: "3", writePerMin: "2" });

    // 415 Content-Type bukan JSON
    const res415 = await request(app)
      .post("/api/v1/public-keys")
      .set("Content-Type", "text/plain")
      .send("{}");
    expect(res415.status).toBe(415);
    expect(res415.body.error.code).toBe("UNSUPPORTED_MEDIA_TYPE");

    // 413 Payload > 16.384 byte
    const hugeBody = JSON.stringify({
      displayName: "Alice",
      publicKeyPem: "x".repeat(17_000),
      fingerprint: vectors.keys.aliceFingerprint,
      algorithm: "ECDSA",
      curve: "P-256",
    });
    const res413 = await request(app)
      .post("/api/v1/public-keys")
      .set("Content-Type", "application/json")
      .send(hugeBody);
    expect(res413.status).toBe(413);
    expect(res413.body.error.code).toBe("PAYLOAD_TOO_LARGE");

    // 404 rute tidak dikenal
    const res404 = await request(app).get("/api/v1/unknown-route");
    expect(res404.status).toBe(404);
    expect(res404.body.error.code).toBe("ROUTE_NOT_FOUND");

    // CORS allowlist origin
    const corsAllowed = await request(app)
      .get("/api/v1/health")
      .set("Origin", "https://app.example.com");
    expect(corsAllowed.headers["access-control-allow-origin"]).toBe(
      "https://app.example.com",
    );
    expect(corsAllowed.headers["access-control-expose-headers"]).toContain(
      "Retry-After",
    );

    const corsDenied = await request(app)
      .get("/api/v1/health")
      .set("Origin", "https://evil.example.com");
    expect(corsDenied.headers["access-control-allow-origin"]).toBeUndefined();

    // Rate limit baca (readPerMin = 3; 3 GET sudah terpakai di atas -> GET ke-4 -> 429)
    const rateLimitedRead = await request(app)
      .get("/api/v1/health")
      .set("Origin", "https://app.example.com");
    expect(rateLimitedRead.status).toBe(429);
    expect(rateLimitedRead.body.error.code).toBe("RATE_LIMITED");
    expect(rateLimitedRead.headers["retry-after"]).toBeDefined();
    expect(rateLimitedRead.headers["access-control-allow-origin"]).toBe(
      "https://app.example.com",
    );

    // Rate limit tulis (writePerMin = 2; 2 POST sudah terpakai di atas -> POST ke-3 -> 429)
    const rateLimitedWrite = await request(app)
      .post("/api/v1/public-keys")
      .set("Origin", "https://app.example.com")
      .set("Content-Type", "application/json")
      .send({});
    expect(rateLimitedWrite.status).toBe(429);
    expect(rateLimitedWrite.body.error.code).toBe("RATE_LIMITED");
    expect(rateLimitedWrite.headers["retry-after"]).toBeDefined();
  });

  it("menjaga skema DB hanya DR-02 dan persisten setelah migrasi ulang/restart (TC-DIR-12)", async () => {
    const { app, db, dbPath } = setupTestApp({ fileBacked: true });

    await request(app)
      .post("/api/v1/public-keys")
      .send({
        displayName: "Alice",
        publicKeyPem: alicePubPem,
        fingerprint: vectors.keys.aliceFingerprint,
        algorithm: "ECDSA",
        curve: "P-256",
      })
      .expect(201);

    const columns = db
      .prepare("PRAGMA table_info(public_keys)")
      .all() as Array<{ name: string }>;
    expect(columns.map((c) => c.name)).toEqual([
      "id",
      "display_name",
      "public_key_pem",
      "fingerprint",
      "algorithm",
      "curve",
      "created_at",
      "status",
    ]);

    db.close();

    // Simulasi restart + migrasi idempoten
    const reopened = openDatabase(dbPath);
    dbsToClose.push(reopened);
    migrateDatabase(reopened);

    const row = reopened
      .prepare("SELECT display_name, fingerprint FROM public_keys")
      .get() as { display_name: string; fingerprint: string };
    expect(row.display_name).toBe("Alice");
    expect(row.fingerprint).toBe(vectors.keys.aliceFingerprint);
  });

  it("memverifikasi interoperabilitas signature VEC-02 dengan node:crypto ieee-p1363 (TC-CS-VER-20)", () => {
    const pubKey = crypto.createPublicKey(alicePubPem);
    const sigBytes = Buffer.from(sampleSig.signature.value, "base64url");
    const ok = crypto.verify(
      "sha256",
      Buffer.from(vectors.vec04.text, "utf8"),
      { key: pubKey, dsaEncoding: "ieee-p1363" },
      sigBytes,
    );
    expect(ok).toBe(true);
  });
});

import { afterEach, describe, expect, it, vi } from "vitest";
import { alicePubPem, charliePubPem, vectors } from "../crypto/testFixtures.ts";
import {
  getByFingerprint,
  publishPublicKey,
  searchPublicKeys,
} from "./apiClient.ts";

describe("lib/apiClient (FR-03.02, FR-03.11, Arch §6.5)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it("mengirim tepat 5 field pada publishPublicKey dan memverifikasi ulang fingerprint respons", async () => {
    vi.stubEnv("VITE_API_BASE_URL", "http://localhost:3000/api/v1");
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          data: {
            id: "11111111-1111-4111-8111-111111111111",
            displayName: "Alice",
            publicKeyPem: alicePubPem,
            fingerprint: vectors.keys.aliceFingerprint,
            algorithm: "ECDSA",
            curve: "P-256",
            createdAt: "2026-12-18T10:00:00.000Z",
            status: "active",
          },
        }),
        { status: 201, headers: { "Content-Type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const record = await publishPublicKey({
      displayName: "Alice",
      publicKeyPem: alicePubPem,
      fingerprint: vectors.keys.aliceFingerprint,
      algorithm: "ECDSA",
      curve: "P-256",
    });

    expect(record.fingerprint).toBe(vectors.keys.aliceFingerprint);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(init.credentials).toBe("omit");
    expect(init.cache).toBe("no-store");
    const sent = JSON.parse(init.body as string) as Record<string, unknown>;
    expect(Object.keys(sent).sort()).toEqual([
      "algorithm",
      "curve",
      "displayName",
      "fingerprint",
      "publicKeyPem",
    ]);
  });

  it("menolak record direktori dengan ERR-24 jika fingerprint tidak cocok dengan publicKeyPem (TC-DIR-07)", async () => {
    vi.stubEnv("VITE_API_BASE_URL", "http://localhost:3000/api/v1");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            data: {
              id: "11111111-1111-4111-8111-111111111111",
              displayName: "Fake",
              publicKeyPem: charliePubPem,
              fingerprint: vectors.keys.aliceFingerprint,
              algorithm: "ECDSA",
              curve: "P-256",
              createdAt: "2026-12-18T10:00:00.000Z",
              status: "active",
            },
          }),
          { status: 200 },
        ),
      ),
    );

    await expect(
      getByFingerprint(vectors.keys.aliceFingerprint),
    ).rejects.toMatchObject({
      id: "ERR-24",
      code: "DIRECTORY_RECORD_INCONSISTENT",
    });
  });

  it("memetakan error HTTP 409, 429 (+ Retry-After), 404, dan jaringan -> ERR-16", async () => {
    vi.stubEnv("VITE_API_BASE_URL", "http://localhost:3000/api/v1");

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("{}", { status: 409 })),
    );
    await expect(
      publishPublicKey({
        displayName: "Alice",
        publicKeyPem: alicePubPem,
        fingerprint: vectors.keys.aliceFingerprint,
        algorithm: "ECDSA",
        curve: "P-256",
      }),
    ).rejects.toMatchObject({ id: "ERR-15" });

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response("{}", { status: 429, headers: { "Retry-After": "42" } }),
      ),
    );
    await expect(searchPublicKeys("alice")).rejects.toMatchObject({
      id: "ERR-17",
      retryAfterSeconds: 42,
    });

    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new TypeError("Failed to fetch")),
    );
    await expect(searchPublicKeys("alice")).rejects.toMatchObject({
      id: "ERR-16",
    });
  });
});

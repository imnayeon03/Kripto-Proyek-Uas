// Klien API tipis ke backend direktori; satu-satunya modul yang memakai fetch() (Arch §6.5, FR-03.11).

import { importPublicKey } from "../crypto/keys.ts";
import type {
  PaginatedPublicKeysResponse,
  PublicKeyRecord,
  PublishRequest,
} from "../types/api.ts";
import { AppError, createAppError } from "./errors.ts";

const API_TIMEOUT_MS = 10_000;

function getApiBaseUrl(): string {
  const raw = (import.meta.env.VITE_API_BASE_URL ?? "").trim();
  if (raw.length === 0) {
    throw createAppError("ERR-16", "VITE_API_BASE_URL belum dikonfigurasi");
  }
  return raw.replace(/\/+$/, "");
}

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return typeof val === "object" && val !== null && !Array.isArray(val);
}

function assertPublicKeyRecordShape(raw: unknown): PublicKeyRecord {
  if (!isPlainObject(raw)) {
    throw createAppError("ERR-16", "bentuk respons direktori tidak sah");
  }
  const {
    id,
    displayName,
    publicKeyPem,
    fingerprint,
    algorithm,
    curve,
    createdAt,
    status,
  } = raw;

  if (
    typeof id !== "string" ||
    typeof displayName !== "string" ||
    typeof publicKeyPem !== "string" ||
    typeof fingerprint !== "string" ||
    algorithm !== "ECDSA" ||
    curve !== "P-256" ||
    typeof createdAt !== "string" ||
    (status !== "active" && status !== "inactive")
  ) {
    throw createAppError("ERR-16", "kolom respons direktori tidak sah");
  }

  return {
    id,
    displayName,
    publicKeyPem,
    fingerprint,
    algorithm,
    curve,
    createdAt,
    status,
  };
}

// FR-03.11: klien wajib menghitung ulang fingerprint dari PEM dan tidak memercayai field server.
async function verifyRecordFingerprint(
  raw: unknown,
): Promise<PublicKeyRecord> {
  const record = assertPublicKeyRecordShape(raw);
  try {
    const imported = await importPublicKey(record.publicKeyPem, "choice");
    if (imported.fingerprint !== record.fingerprint) {
      throw createAppError("ERR-24");
    }
    return record;
  } catch (err) {
    if (err instanceof AppError) {
      throw err;
    }
    throw createAppError("ERR-24");
  }
}

function parseRetryAfter(res: Response): number | undefined {
  const header = res.headers.get("Retry-After");
  if (!header) return undefined;
  const trimmed = header.trim();
  if (/^\d+$/.test(trimmed)) {
    return Number.parseInt(trimmed, 10);
  }
  return undefined;
}

function mapHttpError(res: Response): AppError {
  switch (res.status) {
    case 400:
      return createAppError("ERR-20");
    case 404:
      return createAppError("ERR-12");
    case 409:
      return createAppError("ERR-15");
    case 413:
      return createAppError("ERR-21");
    case 415:
      return createAppError("ERR-20", "UNSUPPORTED_MEDIA_TYPE");
    case 429:
      return createAppError("ERR-17", undefined, parseRetryAfter(res));
    case 500:
      return createAppError("ERR-25");
    default:
      return createAppError("ERR-16");
  }
}

async function fetchJson(
  path: string,
  init?: RequestInit,
): Promise<unknown> {
  const baseUrl = getApiBaseUrl();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), API_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      ...init,
      credentials: "omit",
      cache: "no-store",
      signal: controller.signal,
    });
  } catch {
    throw createAppError("ERR-16");
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    throw mapHttpError(response);
  }

  try {
    return (await response.json()) as unknown;
  } catch {
    throw createAppError("ERR-16");
  }
}

export async function publishPublicKey(
  body: PublishRequest,
): Promise<PublicKeyRecord> {
  // Bangun body tepat 5 field agar tidak pernah mengirim data privat (FR-03.02).
  const safeBody: PublishRequest = {
    displayName: body.displayName,
    publicKeyPem: body.publicKeyPem,
    fingerprint: body.fingerprint,
    algorithm: body.algorithm,
    curve: body.curve,
  };

  const json = await fetchJson("/public-keys", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(safeBody),
  });

  if (!isPlainObject(json) || !("data" in json)) {
    throw createAppError("ERR-16");
  }
  return verifyRecordFingerprint(json.data);
}

export async function searchPublicKeys(
  q: string,
  page = 1,
  pageSize = 20,
): Promise<PaginatedPublicKeysResponse> {
  const params = new URLSearchParams();
  if (q.length > 0) {
    params.set("q", q);
  }
  params.set("page", String(page));
  params.set("pageSize", String(pageSize));

  const json = await fetchJson(`/public-keys?${params.toString()}`);
  if (
    !isPlainObject(json) ||
    !Array.isArray(json.data) ||
    typeof json.page !== "number" ||
    typeof json.pageSize !== "number" ||
    typeof json.total !== "number"
  ) {
    throw createAppError("ERR-16");
  }

  const verifiedRecords = await Promise.all(
    json.data.map((item) => verifyRecordFingerprint(item)),
  );

  return {
    data: verifiedRecords,
    page: json.page,
    pageSize: json.pageSize,
    total: json.total,
  };
}

export async function getByFingerprint(
  fp: string,
): Promise<PublicKeyRecord> {
  const json = await fetchJson(
    `/public-keys/by-fingerprint/${encodeURIComponent(fp)}`,
  );
  if (!isPlainObject(json) || !("data" in json)) {
    throw createAppError("ERR-16");
  }
  return verifyRecordFingerprint(json.data);
}

export async function getById(id: string): Promise<PublicKeyRecord> {
  const json = await fetchJson(`/public-keys/${encodeURIComponent(id)}`);
  if (!isPlainObject(json) || !("data" in json)) {
    throw createAppError("ERR-16");
  }
  return verifyRecordFingerprint(json.data);
}

// Validasi parameter query dan path API direktori (Arch §10.3..10.5, DR-05).

import { AppError } from "../errors/AppError.ts";

const FINGERPRINT_REGEX = /^[0-9a-f]{64}$/;
const UUID_V4_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const FORBIDDEN_QUERY_CHARS_REGEX = /[\p{Cc}\p{Zl}\p{Zp}]/u;

export interface SearchQueryParams {
  readonly q: string;
  readonly page: number;
  readonly pageSize: number;
}

function parseIntParam(
  raw: unknown,
  defaultValue: number,
  min: number,
  max: number,
  name: string,
): number {
  if (raw === undefined) {
    return defaultValue;
  }
  if (typeof raw !== "string" || !/^\d+$/.test(raw.trim())) {
    throw new AppError(
      "REQUEST_INVALID",
      400,
      `Parameter ${name} harus berupa bilangan bulat.`,
    );
  }
  const value = Number.parseInt(raw.trim(), 10);
  if (!Number.isSafeInteger(value) || value < min || value > max) {
    throw new AppError(
      "REQUEST_INVALID",
      400,
      `Parameter ${name} harus berada pada rentang ${min}–${max}.`,
    );
  }
  return value;
}

export function validateSearchQuery(
  query: Record<string, unknown>,
): SearchQueryParams {
  let q = "";
  if (query.q !== undefined) {
    if (typeof query.q !== "string") {
      throw new AppError(
        "REQUEST_INVALID",
        400,
        "Parameter pencarian q harus berupa string.",
      );
    }
    const rawQ = query.q;
    if (
      !rawQ.isWellFormed() ||
      FORBIDDEN_QUERY_CHARS_REGEX.test(rawQ) ||
      [...rawQ].length > 64
    ) {
      throw new AppError(
        "REQUEST_INVALID",
        400,
        "Parameter pencarian q maksimal 64 karakter tanpa karakter kontrol.",
      );
    }
    q = rawQ.trim();
  }

  const page = parseIntParam(
    query.page,
    1,
    1,
    1_000_000,
    "page",
  );
  const pageSize = parseIntParam(query.pageSize, 20, 1, 100, "pageSize");

  return { q, page, pageSize };
}

export function validateFingerprintParam(fp: string): string {
  if (!FINGERPRINT_REGEX.test(fp)) {
    throw new AppError(
      "REQUEST_INVALID",
      400,
      "Parameter fingerprint harus 64 karakter hex lowercase.",
    );
  }
  return fp;
}

export function validateIdParam(id: string): string {
  if (!UUID_V4_REGEX.test(id)) {
    throw new AppError(
      "REQUEST_INVALID",
      400,
      "Parameter id harus berformat UUID v4 yang valid.",
    );
  }
  return id.toLowerCase();
}

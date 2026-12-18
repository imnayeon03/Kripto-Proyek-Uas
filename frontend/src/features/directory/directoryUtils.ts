import { HEX_64_LOWER_REGEX } from "../../crypto/constants.ts";
import { type AppError, createAppError } from "../../lib/errors.ts";

const FORBIDDEN_QUERY_CHARS_REGEX = /[\p{Cc}\p{Zl}\p{Zp}]/u;

export type SearchTermValidation =
  | { readonly ok: true; readonly value: string }
  | { readonly ok: false; readonly error: AppError };

export function validateDirectorySearchTerm(raw: string): SearchTermValidation {
  if (!raw.isWellFormed() || FORBIDDEN_QUERY_CHARS_REGEX.test(raw)) {
    return {
      ok: false,
      error: createAppError(
        "ERR-20",
        "kata pencarian tidak boleh memuat karakter kontrol",
      ),
    };
  }
  const trimmed = raw.trim();
  if ([...trimmed].length > 64) {
    return {
      ok: false,
      error: createAppError(
        "ERR-20",
        "kata pencarian maksimal 64 karakter",
      ),
    };
  }
  return { ok: true, value: trimmed };
}

export function buildPaginationSummary(
  page: number,
  totalPages: number,
  total: number,
): string {
  return `Halaman ${page} dari ${totalPages}, ${total} hasil`;
}

export function compareFingerprintsStrict(
  expectedRaw: string,
  actualFingerprint: string,
): "match" | "mismatch" | "invalid-format" {
  const expected = expectedRaw.trim();
  if (!HEX_64_LOWER_REGEX.test(expected)) {
    return "invalid-format";
  }
  return expected === actualFingerprint ? "match" : "mismatch";
}

// Validasi dan normalisasi nama tampilan (trim, NFC, 1-64 code point) memakai aturan tunggal crypto/ (Arch §6.1, DR-05).

import {
  isValidDisplayName,
  normalizeDisplayName,
} from "../crypto/payload.ts";
import { AppError, toAppError } from "./errors.ts";

export type DisplayNameResult =
  | { readonly ok: true; readonly value: string }
  | { readonly ok: false; readonly error: AppError };

export function validateAndNormalizeDisplayName(
  raw: string,
): DisplayNameResult {
  try {
    return { ok: true, value: normalizeDisplayName(raw) };
  } catch (err) {
    return { ok: false, error: toAppError(err) };
  }
}

export { isValidDisplayName };

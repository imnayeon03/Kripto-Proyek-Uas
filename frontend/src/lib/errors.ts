// Pembungkus AppError berbasis katalog ERR-01..ERR-25 (Req §9, Arch §14.2).

import {
  CryptoError,
  ERROR_CATALOG,
  type ErrorId,
  type ErrorInfo,
  type SymbolicErrorCode,
} from "../crypto/errors.ts";

export class AppError extends Error {
  readonly id: ErrorId;
  readonly code: SymbolicErrorCode;
  readonly hint: string;
  readonly retryAfterSeconds?: number;

  constructor(
    id: ErrorId,
    detailMessage?: string,
    retryAfterSeconds?: number,
  ) {
    const entry = ERROR_CATALOG[id];
    const message = detailMessage
      ? `${entry.message} (${detailMessage})`
      : entry.message;
    super(message);
    this.name = "AppError";
    this.id = entry.id;
    this.code = entry.code;
    this.hint = entry.hint;
    this.retryAfterSeconds = retryAfterSeconds;
  }

  toErrorInfo(): ErrorInfo {
    return {
      id: this.id,
      code: this.code,
      message: this.message,
      hint: this.hint,
    };
  }
}

export function createAppError(
  id: ErrorId,
  detailMessage?: string,
  retryAfterSeconds?: number,
): AppError {
  return new AppError(id, detailMessage, retryAfterSeconds);
}

export function toAppError(err: unknown): AppError {
  if (err instanceof AppError) {
    return err;
  }
  if (err instanceof CryptoError) {
    return new AppError(err.id, undefined);
  }
  return new AppError("ERR-19");
}

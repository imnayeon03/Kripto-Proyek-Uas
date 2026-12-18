// Kelas error terstruktur backend tanpa stack trace atau data sensitif (Arch §7.4, §10.1).

export type ApiErrorCode =
  | "REQUEST_INVALID"
  | "PUBLIC_KEY_NOT_FOUND"
  | "ROUTE_NOT_FOUND"
  | "DUPLICATE_FINGERPRINT"
  | "PAYLOAD_TOO_LARGE"
  | "UNSUPPORTED_MEDIA_TYPE"
  | "RATE_LIMITED"
  | "INTERNAL_ERROR";

export class AppError extends Error {
  readonly code: ApiErrorCode;
  readonly httpStatus: number;

  constructor(code: ApiErrorCode, httpStatus: number, message: string) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.httpStatus = httpStatus;
  }
}

export class DuplicateFingerprintError extends Error {
  constructor() {
    super("Fingerprint already exists");
    this.name = "DuplicateFingerprintError";
  }
}

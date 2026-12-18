// Error handler global tanpa stack trace (Arch §7.4, §10.1, FR-08.07).

import type { NextFunction, Request, Response } from "express";
import { AppError } from "../errors/AppError.ts";
import type { ErrorResponse } from "../types/publicKey.ts";

interface BodyParserError {
  readonly type?: string;
  readonly status?: number;
}

export function errorHandlerMiddleware(
  err: unknown,
  _req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (res.headersSent) {
    next(err);
    return;
  }

  if (err instanceof AppError) {
    res.locals.errorCode = err.code;
    const body: ErrorResponse = {
      error: {
        code: err.code,
        message: err.message,
      },
    };
    res.status(err.httpStatus).json(body);
    return;
  }

  if (typeof err === "object" && err !== null) {
    const bpErr = err as BodyParserError;
    if (bpErr.type === "entity.too.large" || bpErr.status === 413) {
      res.locals.errorCode = "PAYLOAD_TOO_LARGE";
      res.status(413).json({
        error: {
          code: "PAYLOAD_TOO_LARGE",
          message: "Ukuran permintaan melebihi batas maksimum 16.384 byte.",
        },
      } satisfies ErrorResponse);
      return;
    }

    if (bpErr.type === "entity.parse.failed" || bpErr.status === 400) {
      res.locals.errorCode = "REQUEST_INVALID";
      res.status(400).json({
        error: {
          code: "REQUEST_INVALID",
          message: "Body JSON tidak valid.",
        },
      } satisfies ErrorResponse);
      return;
    }
  }

  res.locals.errorCode = "INTERNAL_ERROR";
  res.status(500).json({
    error: {
      code: "INTERNAL_ERROR",
      message: "Terjadi kesalahan internal pada server.",
    },
  } satisfies ErrorResponse);
}

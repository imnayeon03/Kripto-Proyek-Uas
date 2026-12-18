// Penjaga Content-Type (415) dan batas body JSON 16.384 byte (413) (Arch §7.3, §10.1).

import express, { type NextFunction, type Request, type Response } from "express";
import { AppError } from "../errors/AppError.ts";

const MAX_BODY_BYTES = 16_384;

export function createRequestGuards() {
  const jsonParser = express.json({
    limit: MAX_BODY_BYTES,
    strict: true,
  });

  return [
    (req: Request, _res: Response, next: NextFunction): void => {
      if (
        req.method === "GET" ||
        req.method === "HEAD" ||
        req.method === "OPTIONS"
      ) {
        next();
        return;
      }

      if (req.is("application/json") !== "application/json") {
        next(
          new AppError(
            "UNSUPPORTED_MEDIA_TYPE",
            415,
            "Content-Type harus application/json.",
          ),
        );
        return;
      }

      next();
    },
    (req: Request, res: Response, next: NextFunction): void => {
      if (
        req.method === "GET" ||
        req.method === "HEAD" ||
        req.method === "OPTIONS"
      ) {
        next();
        return;
      }
      jsonParser(req, res, next);
    },
  ];
}

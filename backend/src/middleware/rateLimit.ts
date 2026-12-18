// Rate limiter baca (60/menit) dan tulis (10/menit) dengan Retry-After (Arch §7.2, §10.1, NFR-SEC-07).

import type { NextFunction, Request, Response } from "express";
import rateLimit from "express-rate-limit";

export function createRateLimitMiddleware(params: {
  readonly readPerMin: number;
  readonly writePerMin: number;
}) {
  const rateLimitHandler = (
    _req: Request,
    res: Response,
    _next: NextFunction,
    options: { windowMs: number },
  ): void => {
    if (!res.getHeader("Retry-After")) {
      res.setHeader(
        "Retry-After",
        String(Math.ceil(options.windowMs / 1000)),
      );
    }
    res.locals.errorCode = "RATE_LIMITED";
    res.status(429).json({
      error: {
        code: "RATE_LIMITED",
        message: "Terlalu banyak permintaan. Coba lagi nanti.",
      },
    });
  };

  const readLimiter = rateLimit({
    windowMs: 60_000,
    limit: params.readPerMin,
    standardHeaders: true,
    legacyHeaders: true,
    skip: (req) => req.method === "OPTIONS",
    handler: rateLimitHandler,
  });

  const writeLimiter = rateLimit({
    windowMs: 60_000,
    limit: params.writePerMin,
    standardHeaders: true,
    legacyHeaders: true,
    skip: (req) => req.method === "OPTIONS",
    handler: rateLimitHandler,
  });

  return (req: Request, res: Response, next: NextFunction): void => {
    if (req.method === "OPTIONS") {
      next();
      return;
    }
    if (req.method === "GET" || req.method === "HEAD") {
      readLimiter(req, res, next);
      return;
    }
    writeLimiter(req, res, next);
  };
}

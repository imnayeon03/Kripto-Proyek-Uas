// Log request tanpa body atau material kunci (Arch §7.2, §13.3, NFR-SEC-05).

import type { NextFunction, Request, Response } from "express";

export function createRequestLogMiddleware(enabled: boolean) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!enabled) {
      next();
      return;
    }

    const start = Date.now();
    res.on("finish", () => {
      const durationMs = Date.now() - start;
      const errorCode =
        typeof res.locals.errorCode === "string"
          ? res.locals.errorCode
          : undefined;
      const entry = errorCode
        ? {
            method: req.method,
            path: req.path,
            status: res.statusCode,
            durationMs,
            errorCode,
          }
        : {
            method: req.method,
            path: req.path,
            status: res.statusCode,
            durationMs,
          };
      console.log(JSON.stringify(entry));
    });

    next();
  };
}

import helmet from "helmet";
import type { NextFunction, Request, Response } from "express";

export function createSecurityMiddleware() {
  const helmetMiddleware = helmet();
  return [
    helmetMiddleware,
    (_req: Request, res: Response, next: NextFunction): void => {
      res.setHeader("Cache-Control", "no-store");
      res.setHeader("X-Content-Type-Options", "nosniff");
      next();
    },
  ];
}

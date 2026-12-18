import type { NextFunction, Request, Response } from "express";
import { AppError } from "../errors/AppError.ts";

export function notFoundMiddleware(
  _req: Request,
  _res: Response,
  next: NextFunction,
): void {
  next(new AppError("ROUTE_NOT_FOUND", 404, "Rute tidak ditemukan."));
}

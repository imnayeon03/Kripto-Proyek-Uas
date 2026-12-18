import { Router } from "express";
import type { PublicKeysController } from "../controllers/publicKeys.controller.ts";
import { createHealthRouter } from "./health.routes.ts";
import { createPublicKeysRouter } from "./publicKeys.routes.ts";

export function createApiRouter(controller: PublicKeysController): Router {
  const router = Router();
  router.use("/public-keys", createPublicKeysRouter(controller));
  router.use("/health", createHealthRouter());
  return router;
}

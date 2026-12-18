// Router public keys; by-fingerprint/:fp didaftarkan sebelum /:id (Arch §7.2).

import { Router } from "express";
import type { PublicKeysController } from "../controllers/publicKeys.controller.ts";

export function createPublicKeysRouter(
  controller: PublicKeysController,
): Router {
  const router = Router();
  router.post("/", controller.publish);
  router.get("/", controller.search);
  router.get("/by-fingerprint/:fp", controller.getByFingerprint);
  router.get("/:id", controller.getById);
  return router;
}

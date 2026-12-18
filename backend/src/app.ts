// Perakitan aplikasi Express tanpa listen() agar dapat diuji langsung dengan supertest (Arch §7.1-7.2).

import express, { type Express } from "express";
import type { AppConfig } from "./config.ts";
import { PublicKeysController } from "./controllers/publicKeys.controller.ts";
import type { SqliteDatabase } from "./db/connection.ts";
import { createCorsMiddleware } from "./middleware/cors.ts";
import { errorHandlerMiddleware } from "./middleware/errorHandler.ts";
import { notFoundMiddleware } from "./middleware/notFound.ts";
import { createRateLimitMiddleware } from "./middleware/rateLimit.ts";
import { createRequestGuards } from "./middleware/requestGuards.ts";
import { createRequestLogMiddleware } from "./middleware/requestLog.ts";
import { createSecurityMiddleware } from "./middleware/security.ts";
import { PublicKeysRepository } from "./repositories/publicKeys.repository.ts";
import { createApiRouter } from "./routes/index.ts";
import { PublicKeysService } from "./services/publicKeys.service.ts";

export interface CreateAppOptions {
  readonly config: AppConfig;
  readonly db: SqliteDatabase;
  readonly enableRequestLog?: boolean;
}

export function createApp(options: CreateAppOptions): Express {
  const { config, db } = options;
  const app = express();

  app.set("trust proxy", config.trustProxy);
  app.disable("x-powered-by");

  const repository = new PublicKeysRepository(db);
  const service = new PublicKeysService(repository);
  const controller = new PublicKeysController(service);

  // Urutan normatif Arch §7.2: security -> requestLog -> cors -> rateLimit -> requestGuards -> router -> notFound -> errorHandler
  app.use(createSecurityMiddleware());
  app.use(
    createRequestLogMiddleware(
      options.enableRequestLog ?? config.nodeEnv !== "test",
    ),
  );
  app.use(createCorsMiddleware(config.frontendOrigin));
  app.use(
    createRateLimitMiddleware({
      readPerMin: config.rateLimitReadPerMin,
      writePerMin: config.rateLimitWritePerMin,
    }),
  );
  app.use(createRequestGuards());

  app.use("/api/v1", createApiRouter(controller));

  app.use(notFoundMiddleware);
  app.use(errorHandlerMiddleware);

  return app;
}

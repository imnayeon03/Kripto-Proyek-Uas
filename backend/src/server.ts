// Entry point server backend: muat env, buka DB, migrasi, listen, dan graceful shutdown (Arch §7.1, §13.3).

import fs from "node:fs";
import { createApp } from "./app.ts";
import { loadConfig } from "./config.ts";
import { openDatabase } from "./db/connection.ts";
import { migrateDatabase } from "./db/migrate.ts";

if (fs.existsSync(".env") && typeof process.loadEnvFile === "function") {
  process.loadEnvFile(".env");
}

const config = loadConfig();
const db = openDatabase(config.databasePath);
migrateDatabase(db);

const app = createApp({ config, db });
const server = app.listen(config.port, () => {
  console.log(
    JSON.stringify({
      event: "server_started",
      port: config.port,
      nodeEnv: config.nodeEnv,
    }),
  );
});

function shutdown(signal: string): void {
  console.log(JSON.stringify({ event: "server_stopping", signal }));
  server.close(() => {
    db.close();
    process.exit(0);
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

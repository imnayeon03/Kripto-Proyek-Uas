// Migrasi idempoten skema tabel public_keys sesuai DR-02 (Arch §9.2, §9.4, NFR-REL-04).

import type { SqliteDatabase } from "./connection.ts";

export function migrateDatabase(db: SqliteDatabase): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS public_keys (
      id TEXT PRIMARY KEY,
      display_name TEXT NOT NULL,
      public_key_pem TEXT NOT NULL,
      fingerprint TEXT NOT NULL UNIQUE,
      algorithm TEXT NOT NULL CHECK (algorithm = 'ECDSA'),
      curve TEXT NOT NULL CHECK (curve = 'P-256'),
      created_at TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive'))
    );

    CREATE INDEX IF NOT EXISTS idx_public_keys_display_name
      ON public_keys (display_name COLLATE NOCASE);

    CREATE INDEX IF NOT EXISTS idx_public_keys_created_at
      ON public_keys (created_at DESC);
  `);
}

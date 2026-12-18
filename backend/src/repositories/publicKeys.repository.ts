// Satu-satunya layer akses SQL; seluruh query parameterized (Arch §7.5, §9.4, NFR-SEC-08).

import type { SqliteDatabase } from "../db/connection.ts";
import { DuplicateFingerprintError } from "../errors/AppError.ts";
import type { PublicKeyRecord } from "../types/publicKey.ts";

interface PublicKeyRow {
  id: string;
  display_name: string;
  public_key_pem: string;
  fingerprint: string;
  algorithm: "ECDSA";
  curve: "P-256";
  created_at: string;
  status: "active" | "inactive";
}

function mapRowToRecord(row: PublicKeyRow): PublicKeyRecord {
  return {
    id: row.id,
    displayName: row.display_name,
    publicKeyPem: row.public_key_pem,
    fingerprint: row.fingerprint,
    algorithm: row.algorithm,
    curve: row.curve,
    createdAt: row.created_at,
    status: row.status,
  };
}

function escapeLikePattern(term: string): string {
  return term.replace(/[\\%_]/g, "\\$&");
}

function isUniqueConstraintError(err: unknown): boolean {
  if (typeof err === "object" && err !== null && "code" in err) {
    const code = (err as { code: unknown }).code;
    return (
      code === "SQLITE_CONSTRAINT_UNIQUE" || code === "SQLITE_CONSTRAINT"
    );
  }
  return false;
}

export class PublicKeysRepository {
  private readonly db: SqliteDatabase;

  constructor(db: SqliteDatabase) {
    this.db = db;
  }

  insert(record: PublicKeyRecord): PublicKeyRecord {
    const stmt = this.db.prepare(`
      INSERT INTO public_keys (
        id,
        display_name,
        public_key_pem,
        fingerprint,
        algorithm,
        curve,
        created_at,
        status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    try {
      stmt.run(
        record.id,
        record.displayName,
        record.publicKeyPem,
        record.fingerprint,
        record.algorithm,
        record.curve,
        record.createdAt,
        record.status,
      );
      return record;
    } catch (err) {
      if (isUniqueConstraintError(err)) {
        throw new DuplicateFingerprintError();
      }
      throw err;
    }
  }

  searchActive(params: {
    readonly q: string;
    readonly page: number;
    readonly pageSize: number;
  }): { readonly items: readonly PublicKeyRecord[]; readonly total: number } {
    const offset = (params.page - 1) * params.pageSize;

    if (params.q.length === 0) {
      const countRow = this.db
        .prepare(
          "SELECT COUNT(*) AS total FROM public_keys WHERE status = 'active'",
        )
        .get() as { total: number };

      const rows = this.db
        .prepare(
          `SELECT id, display_name, public_key_pem, fingerprint, algorithm, curve, created_at, status
           FROM public_keys
           WHERE status = 'active'
           ORDER BY created_at DESC, rowid DESC
           LIMIT ? OFFSET ?`,
        )
        .all(params.pageSize, offset) as PublicKeyRow[];

      return {
        items: rows.map(mapRowToRecord),
        total: countRow.total,
      };
    }

    const pattern = `%${escapeLikePattern(params.q)}%`;
    const countRow = this.db
      .prepare(
        `SELECT COUNT(*) AS total
         FROM public_keys
         WHERE status = 'active' AND display_name LIKE ? ESCAPE '\\'`,
      )
      .get(pattern) as { total: number };

    const rows = this.db
      .prepare(
        `SELECT id, display_name, public_key_pem, fingerprint, algorithm, curve, created_at, status
         FROM public_keys
         WHERE status = 'active' AND display_name LIKE ? ESCAPE '\\'
         ORDER BY created_at DESC, rowid DESC
         LIMIT ? OFFSET ?`,
      )
      .all(pattern, params.pageSize, offset) as PublicKeyRow[];

    return {
      items: rows.map(mapRowToRecord),
      total: countRow.total,
    };
  }

  findActiveByFingerprint(fingerprint: string): PublicKeyRecord | null {
    const row = this.db
      .prepare(
        `SELECT id, display_name, public_key_pem, fingerprint, algorithm, curve, created_at, status
         FROM public_keys
         WHERE fingerprint = ? AND status = 'active'
         LIMIT 1`,
      )
      .get(fingerprint) as PublicKeyRow | undefined;

    return row ? mapRowToRecord(row) : null;
  }

  findActiveById(id: string): PublicKeyRecord | null {
    const row = this.db
      .prepare(
        `SELECT id, display_name, public_key_pem, fingerprint, algorithm, curve, created_at, status
         FROM public_keys
         WHERE id = ? AND status = 'active'
         LIMIT 1`,
      )
      .get(id) as PublicKeyRow | undefined;

    return row ? mapRowToRecord(row) : null;
  }
}

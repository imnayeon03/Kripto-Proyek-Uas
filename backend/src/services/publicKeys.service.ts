// Orkestrasi aturan bisnis direktori public key tanpa objek HTTP (Arch §7.2).

import crypto from "node:crypto";
import { AppError, DuplicateFingerprintError } from "../errors/AppError.ts";
import type { PublicKeysRepository } from "../repositories/publicKeys.repository.ts";
import type {
  PaginatedPublicKeysResponse,
  PublicKeyRecord,
  PublishRequest,
} from "../types/publicKey.ts";
import type { SearchQueryParams } from "../validation/query.ts";

export class PublicKeysService {
  private readonly repo: PublicKeysRepository;

  constructor(repo: PublicKeysRepository) {
    this.repo = repo;
  }

  publish(input: PublishRequest): PublicKeyRecord {
    const record: PublicKeyRecord = {
      id: crypto.randomUUID(),
      displayName: input.displayName,
      publicKeyPem: input.publicKeyPem,
      fingerprint: input.fingerprint,
      algorithm: input.algorithm,
      curve: input.curve,
      createdAt: new Date().toISOString(),
      status: "active",
    };

    try {
      return this.repo.insert(record);
    } catch (err) {
      if (err instanceof DuplicateFingerprintError) {
        throw new AppError(
          "DUPLICATE_FINGERPRINT",
          409,
          "Public key dengan fingerprint ini sudah dipublikasikan.",
        );
      }
      throw err;
    }
  }

  search(params: SearchQueryParams): PaginatedPublicKeysResponse {
    const { items, total } = this.repo.searchActive(params);
    return {
      data: items,
      page: params.page,
      pageSize: params.pageSize,
      total,
    };
  }

  getByFingerprint(fingerprint: string): PublicKeyRecord {
    const found = this.repo.findActiveByFingerprint(fingerprint);
    if (!found) {
      throw new AppError(
        "PUBLIC_KEY_NOT_FOUND",
        404,
        "Public key dengan fingerprint tersebut tidak ditemukan.",
      );
    }
    return found;
  }

  getById(id: string): PublicKeyRecord {
    const found = this.repo.findActiveById(id);
    if (!found) {
      throw new AppError(
        "PUBLIC_KEY_NOT_FOUND",
        404,
        "Public key dengan ID tersebut tidak ditemukan.",
      );
    }
    return found;
  }
}

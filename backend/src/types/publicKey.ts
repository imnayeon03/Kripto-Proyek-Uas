// Tipe kontrak API direktori public key (DR-03, Arch §10).

export type KeyRecordStatus = "active" | "inactive";

export interface PublicKeyRecord {
  readonly id: string;
  readonly displayName: string;
  readonly publicKeyPem: string;
  readonly fingerprint: string;
  readonly algorithm: "ECDSA";
  readonly curve: "P-256";
  readonly createdAt: string;
  readonly status: KeyRecordStatus;
}

export interface PublishRequest {
  readonly displayName: string;
  readonly publicKeyPem: string;
  readonly fingerprint: string;
  readonly algorithm: "ECDSA";
  readonly curve: "P-256";
}

export interface PaginatedPublicKeysResponse {
  readonly data: readonly PublicKeyRecord[];
  readonly page: number;
  readonly pageSize: number;
  readonly total: number;
}

export interface ErrorResponse {
  readonly error: {
    readonly code: string;
    readonly message: string;
  };
}

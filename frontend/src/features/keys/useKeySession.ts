import { createContext, useContext } from "react";

export interface KeySessionState {
  readonly signingKey: CryptoKey | null;
  readonly publicKeyPem: string | null;
  readonly publicKeyFingerprint: string | null;
  readonly privateKeyBlob: Blob | null;
  readonly privateKeyDownloaded: boolean;
  readonly source: "generated" | "imported" | null;
}

export interface KeySessionContextValue {
  readonly session: KeySessionState;
  readonly setGeneratedKey: (payload: {
    readonly signingKey: CryptoKey;
    readonly publicKeyPem: string;
    readonly publicKeyFingerprint: string;
    readonly privateKeyBlob: Blob;
  }) => void;
  readonly setImportedKey: (payload: {
    readonly signingKey: CryptoKey;
    readonly publicKeyPem: string;
    readonly publicKeyFingerprint: string;
  }) => void;
  readonly markPrivateDownloaded: () => void;
  readonly clearSession: () => void;
}

export const KeySessionContext = createContext<KeySessionContextValue | null>(
  null,
);

export function useKeySession(): KeySessionContextValue {
  const ctx = useContext(KeySessionContext);
  if (!ctx) {
    throw new Error("useKeySession harus dipakai di dalam KeySessionProvider");
  }
  return ctx;
}

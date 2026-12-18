import { type ReactNode, useCallback, useEffect, useReducer } from "react";
import { KeySessionContext, type KeySessionState } from "./useKeySession.ts";

type KeySessionAction =
  | {
      readonly type: "SET_GENERATED";
      readonly signingKey: CryptoKey;
      readonly publicKeyPem: string;
      readonly publicKeyFingerprint: string;
      readonly privateKeyBlob: Blob;
    }
  | {
      readonly type: "SET_IMPORTED";
      readonly signingKey: CryptoKey;
      readonly publicKeyPem: string;
      readonly publicKeyFingerprint: string;
    }
  | { readonly type: "MARK_PRIVATE_DOWNLOADED" }
  | { readonly type: "CLEAR_SESSION" };

const INITIAL_STATE: KeySessionState = {
  signingKey: null,
  publicKeyPem: null,
  publicKeyFingerprint: null,
  privateKeyBlob: null,
  privateKeyDownloaded: false,
  source: null,
};

function keySessionReducer(
  state: KeySessionState,
  action: KeySessionAction,
): KeySessionState {
  switch (action.type) {
    case "SET_GENERATED":
      return {
        signingKey: action.signingKey,
        publicKeyPem: action.publicKeyPem,
        publicKeyFingerprint: action.publicKeyFingerprint,
        privateKeyBlob: action.privateKeyBlob,
        privateKeyDownloaded: false,
        source: "generated",
      };
    case "SET_IMPORTED":
      return {
        signingKey: action.signingKey,
        publicKeyPem: action.publicKeyPem,
        publicKeyFingerprint: action.publicKeyFingerprint,
        privateKeyBlob: null,
        privateKeyDownloaded: true,
        source: "imported",
      };
    case "MARK_PRIVATE_DOWNLOADED":
      // Lepas referensi Blob setelah unduhan pertama (OA-03, Arch §8.A).
      return {
        ...state,
        privateKeyBlob: null,
        privateKeyDownloaded: true,
      };
    case "CLEAR_SESSION":
      return INITIAL_STATE;
  }
}

export function KeySessionProvider({
  children,
}: {
  readonly children: ReactNode;
}) {
  const [session, dispatch] = useReducer(keySessionReducer, INITIAL_STATE);

  // FR-01.08: aktifkan peringatan keluar hanya bila Blob private key belum diunduh.
  useEffect(() => {
    if (session.privateKeyBlob === null || session.privateKeyDownloaded) {
      return;
    }

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [session.privateKeyBlob, session.privateKeyDownloaded]);

  const setGeneratedKey = useCallback(
    (payload: {
      readonly signingKey: CryptoKey;
      readonly publicKeyPem: string;
      readonly publicKeyFingerprint: string;
      readonly privateKeyBlob: Blob;
    }) => {
      dispatch({ type: "SET_GENERATED", ...payload });
    },
    [],
  );

  const setImportedKey = useCallback(
    (payload: {
      readonly signingKey: CryptoKey;
      readonly publicKeyPem: string;
      readonly publicKeyFingerprint: string;
    }) => {
      dispatch({ type: "SET_IMPORTED", ...payload });
    },
    [],
  );

  const markPrivateDownloaded = useCallback(() => {
    dispatch({ type: "MARK_PRIVATE_DOWNLOADED" });
  }, []);

  const clearSession = useCallback(() => {
    dispatch({ type: "CLEAR_SESSION" });
  }, []);

  return (
    <KeySessionContext.Provider
      value={{
        session,
        setGeneratedKey,
        setImportedKey,
        markPrivateDownloaded,
        clearSession,
      }}
    >
      {children}
    </KeySessionContext.Provider>
  );
}

import { useCallback, useReducer, useRef } from "react";
import { importSigningKey } from "../../crypto/keys.ts";
import { type SignDocumentResult, signDocument } from "../../crypto/sign.ts";
import { validateAndNormalizeDisplayName } from "../../lib/displayName.ts";
import { type AppError, createAppError, toAppError } from "../../lib/errors.ts";
import { readFileBytes, readPemFileText } from "../../lib/fileGuard.ts";
import type { KeySessionState } from "../keys/useKeySession.ts";

export type SigningKeyMode = "session" | "import";

export interface SigningState {
  readonly status: "idle" | "working" | "done" | "error";
  readonly result: SignDocumentResult | null;
  readonly documentName: string | null;
  readonly error: AppError | null;
}

export type SigningAction =
  | { readonly type: "INPUT_CHANGED" }
  | { readonly type: "START" }
  | {
      readonly type: "SUCCESS";
      readonly result: SignDocumentResult;
      readonly documentName: string;
    }
  | { readonly type: "ERROR"; readonly error: AppError };

export const INITIAL_SIGNING_STATE: SigningState = {
  status: "idle",
  result: null,
  documentName: null,
  error: null,
};

export function signingReducer(
  _state: SigningState,
  action: SigningAction,
): SigningState {
  switch (action.type) {
    case "INPUT_CHANGED":
      // FR-08.08: setiap perubahan input membersihkan hasil dan error lama.
      return INITIAL_SIGNING_STATE;
    case "START":
      return {
        status: "working",
        result: null,
        documentName: null,
        error: null,
      };
    case "SUCCESS":
      return {
        status: "done",
        result: action.result,
        documentName: action.documentName,
        error: null,
      };
    case "ERROR":
      return {
        status: "error",
        result: null,
        documentName: null,
        error: action.error,
      };
  }
}

export interface ExecuteSignParams {
  readonly documentFile: File | null;
  readonly displayName: string;
  readonly keyMode: SigningKeyMode;
  readonly session: KeySessionState;
  readonly privateKeyFile: File | null;
  readonly publicKeyFile: File | null;
}

export function useSigning() {
  const [state, dispatch] = useReducer(signingReducer, INITIAL_SIGNING_STATE);
  const workingRef = useRef(false);

  const notifyInputChanged = useCallback(() => {
    dispatch({ type: "INPUT_CHANGED" });
  }, []);

  const executeSign = useCallback(async (params: ExecuteSignParams) => {
    if (workingRef.current) {
      return;
    }

    if (!params.documentFile) {
      dispatch({ type: "ERROR", error: createAppError("ERR-10") });
      return;
    }

    const nameCheck = validateAndNormalizeDisplayName(params.displayName);
    if (!nameCheck.ok) {
      dispatch({ type: "ERROR", error: nameCheck.error });
      return;
    }

    if (params.keyMode === "session") {
      if (!params.session.signingKey || !params.session.publicKeyPem) {
        dispatch({ type: "ERROR", error: createAppError("ERR-10") });
        return;
      }
    } else if (!params.privateKeyFile || !params.publicKeyFile) {
      dispatch({ type: "ERROR", error: createAppError("ERR-10") });
      return;
    }

    workingRef.current = true;
    dispatch({ type: "START" });

    try {
      let signingKey: CryptoKey;
      let publicKeyPem: string;

      if (params.keyMode === "session") {
        signingKey = params.session.signingKey!;
        publicKeyPem = params.session.publicKeyPem!;
      } else {
        // PEM private key hanya hidup lokal di scope async ini, tidak masuk state/DOM.
        const privPem = await readPemFileText(params.privateKeyFile!);
        signingKey = await importSigningKey(privPem);
        publicKeyPem = await readPemFileText(params.publicKeyFile!);
      }

      const documentBytes = await readFileBytes(params.documentFile);
      const result = await signDocument({
        documentBytes,
        documentName: params.documentFile.name,
        signingKey,
        publicKeyPem,
        displayName: nameCheck.value,
      });

      dispatch({
        type: "SUCCESS",
        result,
        documentName: params.documentFile.name,
      });
    } catch (err) {
      dispatch({ type: "ERROR", error: toAppError(err) });
    } finally {
      workingRef.current = false;
    }
  }, []);

  return {
    state,
    notifyInputChanged,
    executeSign,
  };
}

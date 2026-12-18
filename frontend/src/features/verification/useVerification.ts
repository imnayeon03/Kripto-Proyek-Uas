import { useCallback, useReducer, useRef } from "react";
import {
  type PublicKeySourceInput,
  type VerificationReport,
  verifyDocument,
} from "../../crypto/verify.ts";
import {
  type AppError,
  AppError as AppErrorClass,
  createAppError,
  toAppError,
} from "../../lib/errors.ts";
import { readFileBytes, readPemFileText } from "../../lib/fileGuard.ts";
import type { SelectedKeySource } from "./PublicKeySourcePicker.tsx";

export interface VerificationState {
  readonly status: "idle" | "working" | "report" | "input-error";
  readonly report: VerificationReport | null;
  readonly error: AppError | null;
}

export type VerificationAction =
  | { readonly type: "INPUT_CHANGED" }
  | { readonly type: "START" }
  | { readonly type: "REPORT"; readonly report: VerificationReport }
  | { readonly type: "INPUT_ERROR"; readonly error: AppError };

export const INITIAL_VERIFICATION_STATE: VerificationState = {
  status: "idle",
  report: null,
  error: null,
};

export function verificationReducer(
  _state: VerificationState,
  action: VerificationAction,
): VerificationState {
  switch (action.type) {
    case "INPUT_CHANGED":
      return INITIAL_VERIFICATION_STATE;
    case "START":
      return { status: "working", report: null, error: null };
    case "REPORT":
      return { status: "report", report: action.report, error: null };
    case "INPUT_ERROR":
      return { status: "input-error", report: null, error: action.error };
  }
}

export interface ExecuteVerificationParams {
  readonly documentFile: File | null;
  readonly signatureFile: File | null;
  readonly keySource: SelectedKeySource;
}

export function useVerification() {
  const [state, dispatch] = useReducer(
    verificationReducer,
    INITIAL_VERIFICATION_STATE,
  );
  const workingRef = useRef(false);

  const notifyInputChanged = useCallback(() => {
    dispatch({ type: "INPUT_CHANGED" });
  }, []);

  const executeVerification = useCallback(
    async (params: ExecuteVerificationParams) => {
      if (workingRef.current) {
        return;
      }

      if (!params.documentFile || !params.signatureFile) {
        dispatch({ type: "INPUT_ERROR", error: createAppError("ERR-10") });
        return;
      }

      if (params.keySource.kind === "local" && !params.keySource.file) {
        dispatch({ type: "INPUT_ERROR", error: createAppError("ERR-10") });
        return;
      }

      if (params.keySource.kind === "directory" && !params.keySource.record) {
        dispatch({ type: "INPUT_ERROR", error: createAppError("ERR-10") });
        return;
      }

      workingRef.current = true;
      dispatch({ type: "START" });

      try {
        const [documentBytes, signatureBytes] = await Promise.all([
          readFileBytes(params.documentFile),
          readFileBytes(params.signatureFile),
        ]);

        let cryptoKeySource: PublicKeySourceInput;
        if (params.keySource.kind === "local") {
          const pemText = await readPemFileText(params.keySource.file!);
          cryptoKeySource = { kind: "local", publicKeyPem: pemText };
        } else if (params.keySource.kind === "directory") {
          const rec = params.keySource.record!;
          cryptoKeySource = {
            kind: "directory",
            publicKeyPem: rec.publicKeyPem,
            expectedFingerprint: rec.fingerprint,
            displayName: rec.displayName,
          };
        } else {
          cryptoKeySource = { kind: "embedded" };
        }

        const outcome = await verifyDocument({
          documentBytes,
          documentName: params.documentFile.name,
          signatureInput: signatureBytes,
          keySource: cryptoKeySource,
        });

        if (outcome.kind === "input-error") {
          dispatch({
            type: "INPUT_ERROR",
            error: new AppErrorClass(outcome.error.id, undefined),
          });
        } else {
          dispatch({ type: "REPORT", report: outcome });
        }
      } catch (err) {
        dispatch({ type: "INPUT_ERROR", error: toAppError(err) });
      } finally {
        workingRef.current = false;
      }
    },
    [],
  );

  return {
    state,
    notifyInputChanged,
    executeVerification,
  };
}

import { type FormEvent, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { Alert } from "../../components/Alert.tsx";
import { Button } from "../../components/Button.tsx";
import { useCryptoSupport } from "../../components/cryptoSupportContext.ts";
import { FilePicker } from "../../components/FilePicker.tsx";
import { COPY } from "../../lib/copy.ts";
import type { PublicKeyRecord } from "../../types/api.ts";
import {
  PublicKeySourcePicker,
  type SelectedKeySource,
} from "./PublicKeySourcePicker.tsx";
import { VerifyResult } from "./VerifyResult.tsx";
import { useVerification } from "./useVerification.ts";

interface VerifyLocationState {
  readonly selectedKeyRecord?: PublicKeyRecord;
}

export function VerifyForm() {
  const { cryptoSupported } = useCryptoSupport();
  const location = useLocation();
  const locationState = location.state as VerifyLocationState | null;
  const preselectedRecord = locationState?.selectedKeyRecord ?? null;

  const { state, notifyInputChanged, executeVerification } = useVerification();

  const [documentFile, setDocumentFile] = useState<File | null>(null);
  const [signatureFile, setSignatureFile] = useState<File | null>(null);
  const [keySource, setKeySource] = useState<SelectedKeySource>(() =>
    preselectedRecord
      ? { kind: "directory", record: preselectedRecord }
      : { kind: "embedded" },
  );

  const errorRef = useRef<HTMLDivElement | null>(null);
  const resultHeadingRef = useRef<HTMLHeadingElement | null>(null);

  useEffect(() => {
    if (state.status === "input-error") {
      errorRef.current?.focus();
    } else if (state.status === "report") {
      resultHeadingRef.current?.focus();
    }
  }, [state.status]);

  const isWorking = state.status === "working";

  const missingFields: string[] = [];
  if (!documentFile) missingFields.push("dokumen");
  if (!signatureFile) missingFields.push("berkas signature (.sig.json)");
  if (keySource.kind === "local" && !keySource.file) {
    missingFields.push("public key PEM lokal");
  }
  if (keySource.kind === "directory" && !keySource.record) {
    missingFields.push("kunci dari direktori");
  }

  const canSubmit =
    cryptoSupported && !isWorking && missingFields.length === 0;

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!canSubmit) return;

    void executeVerification({
      documentFile,
      signatureFile,
      keySource,
    });
  }

  return (
    <div className="space-y-6">
      <Alert variant="info" title="Privasi dokumen" message={COPY.privacyNote} />

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-lg border border-slate-300 bg-white p-4 sm:p-6"
      >
        <ol className="space-y-6">
          <li className="space-y-2">
            <h2 className="text-lg font-semibold text-slate-900">
              1. Dokumen yang diterima
            </h2>
            <FilePicker
              kind="document"
              label="Pilih dokumen yang akan diverifikasi"
              requiredMark
              file={documentFile}
              disabled={isWorking || !cryptoSupported}
              onSelectFile={(f) => {
                setDocumentFile(f);
                notifyInputChanged();
              }}
            />
          </li>

          <li className="space-y-2 border-t border-slate-200 pt-5">
            <h2 className="text-lg font-semibold text-slate-900">
              2. Berkas signature (.sig.json)
            </h2>
            <FilePicker
              kind="signature"
              label="Pilih berkas detached signature"
              requiredMark
              file={signatureFile}
              disabled={isWorking || !cryptoSupported}
              onSelectFile={(f) => {
                setSignatureFile(f);
                notifyInputChanged();
              }}
            />
          </li>

          <li className="space-y-2 border-t border-slate-200 pt-5">
            <h2 className="text-lg font-semibold text-slate-900">
              3. Public key
            </h2>
            <PublicKeySourcePicker
              value={keySource}
              disabled={isWorking || !cryptoSupported}
              onChange={(next) => {
                setKeySource(next);
                notifyInputChanged();
              }}
            />
          </li>
        </ol>

        <div className="space-y-2 border-t border-slate-200 pt-4">
          <Button
            type="submit"
            variant="primary"
            busy={isWorking}
            busyLabel="Memeriksa…"
            disabled={!canSubmit}
            fullWidthMobile
          >
            {COPY.buttons.verify}
          </Button>

          <p aria-live="polite" className="text-sm text-slate-700">
            {isWorking
              ? "Menghitung hash dan memeriksa tanda tangan…"
              : missingFields.length > 0
                ? `Lengkapi: ${missingFields.join(", ")}.`
                : "Semua masukan siap. Klik Verifikasi untuk memeriksa di browser."}
          </p>
        </div>
      </form>

      {/* Error input tidak boleh menampilkan StatusBadge (BR-13, UX-04). */}
      {state.status === "input-error" && state.error ? (
        <Alert
          alertRef={errorRef}
          variant="error"
          title="Masukan tidak dapat diverifikasi"
          code={`${state.error.id} · ${state.error.code}`}
          message={state.error.message}
          hint={state.error.hint}
        />
      ) : null}

      {state.status === "report" && state.report ? (
        <VerifyResult headingRef={resultHeadingRef} report={state.report} />
      ) : null}
    </div>
  );
}

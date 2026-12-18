import { type FormEvent, useEffect, useRef, useState } from "react";
import { Alert } from "../../components/Alert.tsx";
import { Button } from "../../components/Button.tsx";
import { useCryptoSupport } from "../../components/cryptoSupportContext.ts";
import { Field } from "../../components/Field.tsx";
import { FilePicker } from "../../components/FilePicker.tsx";
import { COPY } from "../../lib/copy.ts";
import { validateAndNormalizeDisplayName } from "../../lib/displayName.ts";
import { useKeySession } from "../keys/useKeySession.ts";
import { SignResult } from "./SignResult.tsx";
import { type SigningKeyMode, useSigning } from "./useSigning.ts";

export function SignForm() {
  const { cryptoSupported } = useCryptoSupport();
  const { session } = useKeySession();
  const { state, notifyInputChanged, executeSign } = useSigning();

  const hasSessionKey =
    session.signingKey !== null &&
    session.publicKeyPem !== null &&
    session.publicKeyFingerprint !== null;

  const [documentFile, setDocumentFile] = useState<File | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [nameTouched, setNameTouched] = useState(false);
  const [keyMode, setKeyMode] = useState<SigningKeyMode>(
    hasSessionKey ? "session" : "import",
  );
  const [privateKeyFile, setPrivateKeyFile] = useState<File | null>(null);
  const [publicKeyFile, setPublicKeyFile] = useState<File | null>(null);

  const errorRef = useRef<HTMLDivElement | null>(null);
  const resultHeadingRef = useRef<HTMLHeadingElement | null>(null);

  // Bila status sesi kunci berubah menjadi kosong saat keyMode === "session", pindah ke import.
  useEffect(() => {
    if (!hasSessionKey && keyMode === "session") {
      setKeyMode("import");
    }
  }, [hasSessionKey, keyMode]);

  useEffect(() => {
    if (state.status === "error") {
      errorRef.current?.focus();
    } else if (state.status === "done") {
      resultHeadingRef.current?.focus();
    }
  }, [state.status]);

  const isWorking = state.status === "working";
  const nameValidation = validateAndNormalizeDisplayName(displayName);
  const nameError =
    nameTouched && !nameValidation.ok ? nameValidation.error.message : undefined;

  const missingFields: string[] = [];
  if (!documentFile) missingFields.push("dokumen");
  if (!nameValidation.ok) missingFields.push("nama tampilan yang sah");
  if (keyMode === "session") {
    if (!hasSessionKey) missingFields.push("kunci sesi");
  } else {
    if (!privateKeyFile) missingFields.push("private key PEM");
    if (!publicKeyFile) missingFields.push("public key PEM");
  }

  const canSubmit =
    cryptoSupported && !isWorking && missingFields.length === 0;

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setNameTouched(true);
    if (!canSubmit) return;

    void executeSign({
      documentFile,
      displayName,
      keyMode,
      session,
      privateKeyFile,
      publicKeyFile,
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
          {/* 1. Dokumen */}
          <li className="space-y-2">
            <h2 className="text-lg font-semibold text-slate-900">1. Dokumen</h2>
            <FilePicker
              kind="document"
              label="Pilih berkas dokumen"
              requiredMark
              file={documentFile}
              disabled={isWorking || !cryptoSupported}
              onSelectFile={(f) => {
                setDocumentFile(f);
                notifyInputChanged();
              }}
            />
          </li>

          {/* 2. Nama tampilan */}
          <li className="space-y-2 border-t border-slate-200 pt-5">
            <h2 className="text-lg font-semibold text-slate-900">
              2. Nama tampilan penandatangan
            </h2>
            <Field
              label="Nama tampilan"
              requiredMark
              value={displayName}
              disabled={isWorking || !cryptoSupported}
              placeholder="Contoh: Alice"
              helperText="1–64 karakter, tanpa karakter kontrol. Nilai ini ikut ditandatangani dalam payload."
              errorText={nameError}
              onChange={(e) => {
                setDisplayName(e.target.value);
                notifyInputChanged();
              }}
              onBlur={() => setNameTouched(true)}
            />
          </li>

          {/* 3 & 4. Kunci */}
          <li className="space-y-4 border-t border-slate-200 pt-5">
            <h2 className="text-lg font-semibold text-slate-900">
              3. Kunci penandatanganan (ECDSA P-256)
            </h2>

            <fieldset className="space-y-3" disabled={isWorking || !cryptoSupported}>
              <legend className="text-sm font-medium text-slate-900">
                Sumber kunci <span className="font-normal text-slate-700">(wajib)</span>
              </legend>

              <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border border-slate-300 bg-slate-50 p-3">
                <input
                  type="radio"
                  name="signing-key-mode"
                  value="session"
                  checked={keyMode === "session"}
                  disabled={!hasSessionKey || isWorking || !cryptoSupported}
                  onChange={() => {
                    setKeyMode("session");
                    notifyInputChanged();
                  }}
                  className="mt-1 h-4 w-4 accent-blue-700"
                />
                <span className="text-sm text-slate-900">
                  <span className="font-medium">
                    Gunakan kunci sesi aktif
                  </span>
                  {hasSessionKey && session.publicKeyFingerprint ? (
                    <span className="block text-slate-700">
                      Fingerprint:{" "}
                      <code className="font-mono">
                        {session.publicKeyFingerprint.slice(0, 8)}…
                      </code>{" "}
                      (private key dan public key pasangan otomatis dari sesi).
                    </span>
                  ) : (
                    <span className="block text-slate-700">
                      Belum ada kunci sesi. Buat atau impor di halaman Kunci,
                      atau pilih impor berkas di bawah.
                    </span>
                  )}
                </span>
              </label>

              <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border border-slate-300 bg-slate-50 p-3">
                <input
                  type="radio"
                  name="signing-key-mode"
                  value="import"
                  checked={keyMode === "import"}
                  disabled={isWorking || !cryptoSupported}
                  onChange={() => {
                    setKeyMode("import");
                    notifyInputChanged();
                  }}
                  className="mt-1 h-4 w-4 accent-blue-700"
                />
                <span className="text-sm text-slate-900">
                  <span className="font-medium">Impor berkas PEM</span>
                  <span className="block text-slate-700">
                    Pilih berkas private key PKCS#8 dan public key SPKI pasangan.
                  </span>
                </span>
              </label>
            </fieldset>

            {keyMode === "import" ? (
              <div className="space-y-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
                <FilePicker
                  kind="pem"
                  label="Private key (PEM PRIVATE KEY, PKCS#8 P-256)"
                  requiredMark
                  file={privateKeyFile}
                  disabled={isWorking || !cryptoSupported}
                  onSelectFile={(f) => {
                    setPrivateKeyFile(f);
                    notifyInputChanged();
                  }}
                />
                <FilePicker
                  kind="pem"
                  label="4. Public key pasangan (PEM PUBLIC KEY, SPKI P-256)"
                  requiredMark
                  file={publicKeyFile}
                  disabled={isWorking || !cryptoSupported}
                  onSelectFile={(f) => {
                    setPublicKeyFile(f);
                    notifyInputChanged();
                  }}
                />
              </div>
            ) : null}
          </li>
        </ol>

        <div className="space-y-2 border-t border-slate-200 pt-4">
          <Button
            type="submit"
            variant="primary"
            busy={isWorking}
            busyLabel="Menandatangani…"
            disabled={!canSubmit}
            fullWidthMobile
          >
            {COPY.buttons.sign}
          </Button>

          <p
            aria-live="polite"
            className="text-sm text-slate-700"
          >
            {isWorking
              ? "Menghitung hash dan membuat tanda tangan…"
              : missingFields.length > 0
                ? `Lengkapi: ${missingFields.join(", ")}.`
                : "Semua masukan siap. Klik Tanda tangani untuk memproses di browser."}
          </p>
        </div>
      </form>

      {state.status === "error" && state.error ? (
        <Alert
          alertRef={errorRef}
          variant="error"
          title="Penandatanganan gagal"
          code={`${state.error.id} · ${state.error.code}`}
          message={state.error.message}
          hint={state.error.hint}
        />
      ) : null}

      {state.status === "done" && state.result && state.documentName ? (
        <SignResult
          headingRef={resultHeadingRef}
          result={state.result}
          documentName={state.documentName}
        />
      ) : null}
    </div>
  );
}

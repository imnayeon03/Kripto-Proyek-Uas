import { useRef, useState } from "react";
import { Alert } from "../components/Alert.tsx";
import { Button } from "../components/Button.tsx";
import { Field } from "../components/Field.tsx";
import { HexValue } from "../components/HexValue.tsx";
import { CheckIcon, KeyIcon } from "../components/icons.tsx";
import { GenerateKeyPanel } from "../features/keys/GenerateKeyPanel.tsx";
import { KeyDownloadPanel } from "../features/keys/KeyDownloadPanel.tsx";
import { useKeySession } from "../features/keys/useKeySession.ts";
import { PrivateKeyImport } from "../features/keys/PrivateKeyImport.tsx";
import { PublishDialog } from "../features/keys/PublishDialog.tsx";
import { COPY } from "../lib/copy.ts";
import { validateAndNormalizeDisplayName } from "../lib/displayName.ts";
import type { PublicKeyRecord } from "../types/api.ts";

export function KeysPage() {
  const { session, clearSession } = useKeySession();

  const [displayName, setDisplayName] = useState("");
  const [nameTouched, setNameTouched] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [publishResult, setPublishResult] = useState<{
    readonly record: PublicKeyRecord;
    readonly duplicateExisting: boolean;
  } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const publishTriggerRef = useRef<HTMLButtonElement | null>(null);

  const hasSessionKey =
    session.signingKey !== null &&
    session.publicKeyPem !== null &&
    session.publicKeyFingerprint !== null;

  const nameValidation = validateAndNormalizeDisplayName(displayName);
  const nameError =
    nameTouched && !nameValidation.ok ? nameValidation.error.message : undefined;

  function handleOpenPublish() {
    setNameTouched(true);
    if (!nameValidation.ok || !hasSessionKey) {
      return;
    }
    setDialogOpen(true);
  }

  function handleConfirmClear() {
    clearSession();
    setConfirmClear(false);
    setPublishResult(null);
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900">{COPY.keys.title}</h1>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          {hasSessionKey && session.publicKeyFingerprint ? (
            <span className="inline-flex items-center gap-1.5 rounded-md border border-green-700 bg-green-50 px-3 py-1 font-medium text-green-900">
              <CheckIcon className="h-4 w-4" />
              <span>
                Kunci sesi aktif ·{" "}
                <code className="font-mono">
                  {session.publicKeyFingerprint.slice(0, 8)}…
                </code>
              </span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-slate-100 px-3 py-1 font-medium text-slate-800">
              <KeyIcon className="h-4 w-4" />
              <span>Belum ada kunci sesi</span>
            </span>
          )}
        </div>
      </div>

      <GenerateKeyPanel />
      <PrivateKeyImport />
      <KeyDownloadPanel />

      {hasSessionKey && session.publicKeyPem && session.publicKeyFingerprint ? (
        <section className="space-y-4 rounded-lg border border-slate-300 bg-white p-4 sm:p-6">
          <div className="space-y-1">
            <h2 className="text-xl font-semibold text-slate-900">
              Publikasi ke direktori (opsional)
            </h2>
            <p className="text-sm text-slate-700">
              Publikasikan hanya public key dan nama tampilan Anda agar pihak
              lain dapat mencarinya di direktori.
            </p>
          </div>

          <Field
            label="Nama tampilan pemilik kunci"
            requiredMark
            value={displayName}
            placeholder="Contoh: Alice"
            helperText="1–64 karakter tanpa karakter kontrol. Nama bersifat self-asserted."
            errorText={nameError}
            onChange={(e) => {
              setDisplayName(e.target.value);
              setPublishResult(null);
            }}
            onBlur={() => setNameTouched(true)}
          />

          <Button
            buttonRef={publishTriggerRef}
            variant="secondary"
            disabled={!nameValidation.ok}
            fullWidthMobile
            onClick={handleOpenPublish}
          >
            {COPY.buttons.publishPublicKey}
          </Button>

          {publishResult ? (
            <div className="space-y-3">
              <Alert
                variant={publishResult.duplicateExisting ? "warning" : "success"}
                title={
                  publishResult.duplicateExisting
                    ? "Fingerprint ini sudah dipublikasikan"
                    : "Public key dipublikasikan"
                }
                code={
                  publishResult.duplicateExisting
                    ? "ERR-15 · DUPLICATE_FINGERPRINT"
                    : undefined
                }
                message={
                  publishResult.duplicateExisting
                    ? "Menampilkan data public key yang sudah terdaftar di direktori."
                    : "Record publik berhasil disimpan ke direktori."
                }
              />

              <div className="space-y-2 rounded-lg border border-slate-300 bg-slate-50 p-4 text-sm">
                <p>
                  <span className="font-medium">ID record:</span>{" "}
                  <code className="font-mono text-xs">
                    {publishResult.record.id}
                  </code>
                </p>
                <p>
                  <span className="font-medium">Nama tampilan:</span>{" "}
                  <bdi dir="auto">{publishResult.record.displayName}</bdi>
                </p>
                <HexValue
                  label="Fingerprint"
                  value={publishResult.record.fingerprint}
                  grouped
                />
                <p className="text-slate-700">
                  {COPY.directory.selfAssertedBanner}
                </p>
              </div>
            </div>
          ) : null}

          <PublishDialog
            open={dialogOpen}
            displayName={nameValidation.ok ? nameValidation.value : ""}
            publicKeyPem={session.publicKeyPem}
            fingerprint={session.publicKeyFingerprint}
            triggerRef={publishTriggerRef}
            onClose={() => setDialogOpen(false)}
            onPublished={(record, duplicateExisting) => {
              setDialogOpen(false);
              setPublishResult({ record, duplicateExisting });
            }}
          />
        </section>
      ) : null}

      {hasSessionKey ? (
        <section className="space-y-3 rounded-lg border border-slate-300 bg-white p-4 sm:p-6">
          <h2 className="text-lg font-semibold text-slate-900">Kelola sesi</h2>

          {confirmClear ? (
            <Alert
              variant="warning"
              title="Hapus kunci dari sesi?"
              message={COPY.keys.deleteConfirm}
              actions={
                <div className="flex flex-wrap gap-2">
                  <Button variant="danger" onClick={handleConfirmClear}>
                    Ya, hapus kunci dari sesi
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => setConfirmClear(false)}
                  >
                    {COPY.buttons.cancel}
                  </Button>
                </div>
              }
            />
          ) : (
            <Button
              variant="danger"
              fullWidthMobile
              onClick={() => setConfirmClear(true)}
            >
              {COPY.buttons.clearSessionKey}
            </Button>
          )}
        </section>
      ) : null}
    </div>
  );
}

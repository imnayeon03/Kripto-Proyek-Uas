import { useRef, useState } from "react";
import { Alert } from "../../components/Alert.tsx";
import { Button } from "../../components/Button.tsx";
import { useCryptoSupport } from "../../components/cryptoSupportContext.ts";
import { FilePicker } from "../../components/FilePicker.tsx";
import { importPublicKey, importSigningKey } from "../../crypto/keys.ts";
import { COPY } from "../../lib/copy.ts";
import { type AppError, createAppError, toAppError } from "../../lib/errors.ts";
import { readPemFileText } from "../../lib/fileGuard.ts";
import { useKeySession } from "./useKeySession.ts";

export function PrivateKeyImport() {
  const { cryptoSupported } = useCryptoSupport();
  const { session, setImportedKey } = useKeySession();

  const [privateKeyFile, setPrivateKeyFile] = useState<File | null>(null);
  const [publicKeyFile, setPublicKeyFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmReplace, setConfirmReplace] = useState(false);
  const [error, setError] = useState<AppError | null>(null);
  const alertRef = useRef<HTMLDivElement | null>(null);

  async function runImport() {
    if (!privateKeyFile || !publicKeyFile) {
      setError(createAppError("ERR-10"));
      setTimeout(() => alertRef.current?.focus(), 0);
      return;
    }

    setBusy(true);
    setError(null);
    setConfirmReplace(false);
    try {
      // PEM private key hanya dibaca lokal sementara di fungsi ini, tidak disimpan ke state/DOM.
      const privPem = await readPemFileText(privateKeyFile);
      const signingKey = await importSigningKey(privPem);

      const pubPem = await readPemFileText(publicKeyFile);
      const importedPub = await importPublicKey(pubPem, "choice");

      setImportedKey({
        signingKey,
        publicKeyPem: importedPub.canonicalPem,
        publicKeyFingerprint: importedPub.fingerprint,
      });
    } catch (err) {
      setError(toAppError(err));
      setTimeout(() => alertRef.current?.focus(), 0);
    } finally {
      setBusy(false);
    }
  }

  function handleImportClick() {
    if (session.privateKeyBlob !== null && !session.privateKeyDownloaded) {
      setConfirmReplace(true);
      return;
    }
    void runImport();
  }

  return (
    <section className="space-y-4 rounded-lg border border-slate-300 bg-white p-4 sm:p-6">
      <div className="space-y-1">
        <h2 className="text-xl font-semibold text-slate-900">
          Impor kunci yang sudah ada
        </h2>
        <p className="text-sm text-slate-700">{COPY.keys.importPairNote}</p>
      </div>

      <FilePicker
        kind="pem"
        label="Private key (PEM berlabel PRIVATE KEY, PKCS#8 P-256)"
        requiredMark
        file={privateKeyFile}
        disabled={busy || !cryptoSupported}
        onSelectFile={(f) => {
          setPrivateKeyFile(f);
          setError(null);
          setConfirmReplace(false);
        }}
      />

      <FilePicker
        kind="pem"
        label="Public key pasangan (PEM berlabel PUBLIC KEY, SPKI P-256)"
        requiredMark
        file={publicKeyFile}
        disabled={busy || !cryptoSupported}
        onSelectFile={(f) => {
          setPublicKeyFile(f);
          setError(null);
          setConfirmReplace(false);
        }}
      />

      {confirmReplace ? (
        <Alert
          variant="warning"
          title="Konfirmasi penggantian kunci sesi"
          message={COPY.keys.replaceUnexportedConfirm}
          actions={
            <div className="flex flex-wrap gap-2">
              <Button
                variant="danger"
                busy={busy}
                onClick={() => {
                  void runImport();
                }}
              >
                Ya, ganti dengan kunci impor
              </Button>
              <Button
                variant="secondary"
                disabled={busy}
                onClick={() => setConfirmReplace(false)}
              >
                {COPY.buttons.cancel}
              </Button>
            </div>
          }
        />
      ) : (
        <Button
          variant="secondary"
          busy={busy}
          busyLabel="Mengimpor kunci…"
          disabled={!cryptoSupported || !privateKeyFile || !publicKeyFile}
          fullWidthMobile
          onClick={handleImportClick}
        >
          Impor kunci ke sesi
        </Button>
      )}

      {!privateKeyFile || !publicKeyFile ? (
        <p className="text-sm text-slate-700">
          Lengkapi: berkas private key PEM dan public key pasangan PEM.
        </p>
      ) : null}

      {error ? (
        <Alert
          alertRef={alertRef}
          variant="error"
          title="Impor kunci gagal"
          code={`${error.id} · ${error.code}`}
          message={error.message}
          hint={error.hint}
        />
      ) : null}
    </section>
  );
}

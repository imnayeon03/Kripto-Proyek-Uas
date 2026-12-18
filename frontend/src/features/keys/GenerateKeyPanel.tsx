import { useRef, useState } from "react";
import { Alert } from "../../components/Alert.tsx";
import { Button } from "../../components/Button.tsx";
import { useCryptoSupport } from "../../components/cryptoSupportContext.ts";
import { generateKeyMaterial } from "../../crypto/keys.ts";
import { COPY } from "../../lib/copy.ts";
import { type AppError, toAppError } from "../../lib/errors.ts";
import { useKeySession } from "./useKeySession.ts";

export function GenerateKeyPanel() {
  const { cryptoSupported } = useCryptoSupport();
  const { session, setGeneratedKey } = useKeySession();

  const [busy, setBusy] = useState(false);
  const [confirmReplace, setConfirmReplace] = useState(false);
  const [error, setError] = useState<AppError | null>(null);
  const alertRef = useRef<HTMLDivElement | null>(null);

  async function runGenerate() {
    setBusy(true);
    setError(null);
    setConfirmReplace(false);
    try {
      const mat = await generateKeyMaterial();
      setGeneratedKey({
        signingKey: mat.signingKey,
        publicKeyPem: mat.publicKeyPem,
        publicKeyFingerprint: mat.publicKeyFingerprint,
        privateKeyBlob: mat.privateKeyBlob,
      });
    } catch (err) {
      setError(toAppError(err));
      setTimeout(() => alertRef.current?.focus(), 0);
    } finally {
      setBusy(false);
    }
  }

  function handleClick() {
    if (session.privateKeyBlob !== null && !session.privateKeyDownloaded) {
      setConfirmReplace(true);
      return;
    }
    void runGenerate();
  }

  return (
    <section className="space-y-4 rounded-lg border border-slate-300 bg-white p-4 sm:p-6">
      <div className="space-y-1">
        <h2 className="text-xl font-semibold text-slate-900">
          Buat pasangan kunci baru
        </h2>
        <p className="text-sm text-slate-700">
          Membuat pasangan kunci ECDSA P-256 baru secara lokal di browser.
        </p>
      </div>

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
                  void runGenerate();
                }}
              >
                Ya, buat kunci baru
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
          variant="primary"
          busy={busy}
          busyLabel="Membuat kunci…"
          disabled={!cryptoSupported}
          fullWidthMobile
          onClick={handleClick}
        >
          {COPY.buttons.generateKeyPair}
        </Button>
      )}

      {error ? (
        <Alert
          alertRef={alertRef}
          variant="error"
          title="Pembuatan kunci gagal"
          code={`${error.id} · ${error.code}`}
          message={error.message}
          hint={error.hint}
        />
      ) : null}
    </section>
  );
}

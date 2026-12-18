import { type RefObject, useEffect, useId, useRef, useState } from "react";
import { Alert } from "../../components/Alert.tsx";
import { Button } from "../../components/Button.tsx";
import { ALGORITHM, CURVE } from "../../crypto/constants.ts";
import { getByFingerprint, publishPublicKey } from "../../lib/apiClient.ts";
import { COPY } from "../../lib/copy.ts";
import { type AppError, toAppError } from "../../lib/errors.ts";
import type { PublicKeyRecord } from "../../types/api.ts";

export interface PublishDialogProps {
  readonly open: boolean;
  readonly displayName: string;
  readonly publicKeyPem: string;
  readonly fingerprint: string;
  readonly triggerRef: RefObject<HTMLButtonElement | null>;
  readonly onClose: () => void;
  readonly onPublished: (
    record: PublicKeyRecord,
    duplicateExisting: boolean,
  ) => void;
}

export function PublishDialog({
  open,
  displayName,
  publicKeyPem,
  fingerprint,
  triggerRef,
  onClose,
  onPublished,
}: PublishDialogProps) {
  const titleId = useId();
  const descId = useId();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const cancelBtnRef = useRef<HTMLButtonElement | null>(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<AppError | null>(null);

  useEffect(() => {
    if (!open) {
      setError(null);
      setBusy(false);
      return;
    }

    // Fokus awal pada tombol "Batal" (UX §7.13).
    cancelBtnRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (!busy) {
          event.preventDefault();
          onClose();
        }
        return;
      }

      if (event.key === "Tab" && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), summary, a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (focusables.length === 0) return;
        const first = focusables[0]!;
        const last = focusables[focusables.length - 1]!;
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    const triggerEl = triggerRef.current;
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      triggerEl?.focus();
    };
  }, [open, busy, onClose, triggerRef]);

  if (!open) {
    return null;
  }

  async function handleConfirm() {
    setBusy(true);
    setError(null);
    try {
      const created = await publishPublicKey({
        displayName,
        publicKeyPem,
        fingerprint,
        algorithm: ALGORITHM,
        curve: CURVE,
      });
      onPublished(created, false);
    } catch (err) {
      const appErr = toAppError(err);
      if (appErr.id === "ERR-15") {
        // 409 duplikat: ambil record yang sudah ada (Arch §10.2, UX §7.13).
        try {
          const existing = await getByFingerprint(fingerprint);
          onPublished(existing, true);
          return;
        } catch (fetchErr) {
          setError(toAppError(fetchErr));
          return;
        }
      }
      setError(appErr);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-slate-300 bg-white p-6 shadow-xl"
      >
        <h2 id={titleId} className="text-xl font-bold text-slate-900">
          {COPY.publishDialog.title}
        </h2>

        <p id={descId} className="mt-2 text-sm leading-relaxed text-slate-800">
          {COPY.publishDialog.disclosure}
        </p>

        <div className="mt-4 overflow-hidden rounded-lg border border-slate-300">
          <dl className="divide-y divide-slate-200 text-sm">
            <div className="p-3 sm:grid sm:grid-cols-3 sm:gap-4">
              <dt className="font-medium text-slate-900">Nama tampilan</dt>
              <dd className="mt-1 text-slate-900 sm:col-span-2 sm:mt-0">
                <bdi dir="auto">{displayName}</bdi>
              </dd>
            </div>
            <div className="p-3 sm:grid sm:grid-cols-3 sm:gap-4">
              <dt className="font-medium text-slate-900">Fingerprint</dt>
              <dd className="mt-1 font-mono text-xs break-all text-slate-900 sm:col-span-2 sm:mt-0">
                {fingerprint}
              </dd>
            </div>
            <div className="p-3 sm:grid sm:grid-cols-3 sm:gap-4">
              <dt className="font-medium text-slate-900">Algoritma</dt>
              <dd className="mt-1 font-mono text-slate-900 sm:col-span-2 sm:mt-0">
                {ALGORITHM}
              </dd>
            </div>
            <div className="p-3 sm:grid sm:grid-cols-3 sm:gap-4">
              <dt className="font-medium text-slate-900">Kurva</dt>
              <dd className="mt-1 font-mono text-slate-900 sm:col-span-2 sm:mt-0">
                {CURVE}
              </dd>
            </div>
            <div className="p-3">
              <details>
                <summary className="cursor-pointer font-medium text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700">
                  Public key (PEM SPKI)
                </summary>
                <pre className="mt-2 overflow-x-auto font-mono text-xs text-slate-900">
                  {publicKeyPem}
                </pre>
              </details>
            </div>
          </dl>
        </div>

        {error ? (
          <div className="mt-4">
            <Alert
              variant="error"
              title="Publikasi gagal"
              code={`${error.id} · ${error.code}`}
              message={
                error.id === "ERR-17" && error.retryAfterSeconds !== undefined
                  ? `Terlalu banyak permintaan. Coba lagi dalam ${error.retryAfterSeconds} detik.`
                  : error.message
              }
              hint={error.hint}
            />
          </div>
        ) : null}

        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <Button
            buttonRef={cancelBtnRef}
            variant="secondary"
            disabled={busy}
            onClick={onClose}
          >
            {COPY.buttons.cancel}
          </Button>
          <Button
            variant="primary"
            busy={busy}
            busyLabel="Memublikasikan…"
            onClick={() => {
              void handleConfirm();
            }}
          >
            {COPY.buttons.confirmPublish}
          </Button>
        </div>
      </div>
    </div>
  );
}

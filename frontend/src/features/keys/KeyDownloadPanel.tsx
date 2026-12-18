import { useState } from "react";
import { Alert } from "../../components/Alert.tsx";
import { Button } from "../../components/Button.tsx";
import { HexValue } from "../../components/HexValue.tsx";
import {
  CheckIcon,
  DownloadIcon,
  WarningIcon,
} from "../../components/icons.tsx";
import { COPY } from "../../lib/copy.ts";
import {
  buildPrivateKeyFilename,
  buildPublicKeyFilename,
  downloadTextFile,
  triggerBlobDownload,
} from "../../lib/download.ts";
import { useKeySession } from "./useKeySession.ts";

export function KeyDownloadPanel() {
  const { session, markPrivateDownloaded } = useKeySession();
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);

  if (
    !session.signingKey ||
    !session.publicKeyPem ||
    !session.publicKeyFingerprint
  ) {
    return null;
  }

  const fp = session.publicKeyFingerprint;
  const pubPem = session.publicKeyPem;
  const isGenerated = session.source === "generated";
  const canDownloadPrivate =
    isGenerated &&
    session.privateKeyBlob !== null &&
    !session.privateKeyDownloaded;

  function handleDownloadPrivate() {
    if (!session.privateKeyBlob) return;
    triggerBlobDownload(session.privateKeyBlob, buildPrivateKeyFilename(fp));
    markPrivateDownloaded();
    setDownloadNotice("Berkas private key diunduh.");
  }

  function handleDownloadPublic() {
    downloadTextFile(
      pubPem,
      buildPublicKeyFilename(fp),
      "application/x-pem-file",
    );
    setDownloadNotice("Berkas public key diunduh.");
  }

  return (
    <section className="space-y-4 rounded-lg border border-slate-300 bg-white p-4 sm:p-6">
      <h2 className="text-xl font-semibold text-slate-900">
        Material kunci sesi aktif
      </h2>

      <HexValue
        label="Fingerprint public key (SHA-256 DER SPKI)"
        value={fp}
        grouped
        copyable
      />

      <details className="rounded-lg border border-slate-300 bg-slate-50 p-3">
        <summary className="cursor-pointer text-sm font-medium text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700">
          Lihat public key (PEM SPKI)
        </summary>
        <pre className="mt-2 overflow-x-auto font-mono text-xs leading-relaxed text-slate-900">
          {pubPem}
        </pre>
      </details>

      {/* Dua peringatan wajib selalu terlihat di atas tombol unduh private key (UX §8.2, §9.2). */}
      <div className="space-y-3">
        <Alert
          variant="warning"
          title="Peringatan kehilangan kunci"
          message={COPY.keys.w1}
        />
        <Alert
          variant="warning"
          title="Peringatan kerahasiaan kunci"
          message={COPY.keys.w2}
        />
      </div>

      <div className="space-y-1 text-sm text-slate-700">
        <p>{COPY.keys.sessionNote}</p>
        <p>{COPY.keys.memoryNote}</p>
      </div>

      {isGenerated ? (
        <div className="flex items-center gap-2 text-sm font-medium">
          <span>Status unduhan private key:</span>
          {session.privateKeyDownloaded ? (
            <span className="inline-flex items-center gap-1 rounded-md border border-green-700 bg-green-50 px-2.5 py-0.5 text-xs font-semibold text-green-900">
              <CheckIcon className="h-4 w-4" />
              <span>{COPY.keys.downloadedStatus}</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-md border border-amber-700 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-950">
              <WarningIcon className="h-4 w-4" />
              <span>{COPY.keys.notDownloadedStatus}</span>
            </span>
          )}
        </div>
      ) : null}

      <div className="flex flex-wrap gap-3">
        {isGenerated ? (
          <Button
            variant="primary"
            disabled={!canDownloadPrivate}
            fullWidthMobile
            onClick={handleDownloadPrivate}
          >
            <DownloadIcon className="h-4 w-4 inline mr-1.5" />
            {COPY.buttons.downloadPrivateKey}
          </Button>
        ) : null}

        <Button
          variant="secondary"
          fullWidthMobile
          onClick={handleDownloadPublic}
        >
          <DownloadIcon className="h-4 w-4 inline mr-1.5" />
          {COPY.buttons.downloadPublicKey}
        </Button>
      </div>

      {isGenerated && session.privateKeyDownloaded ? (
        <p className="text-sm text-slate-700">{COPY.keys.downloadedHelper}</p>
      ) : null}

      {downloadNotice ? (
        <p
          role="status"
          aria-live="polite"
          className="text-sm font-medium text-green-900"
        >
          {downloadNotice}
        </p>
      ) : null}
    </section>
  );
}

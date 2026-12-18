import { type RefObject, useState } from "react";
import { Alert } from "../../components/Alert.tsx";
import { Button } from "../../components/Button.tsx";
import { DownloadIcon } from "../../components/icons.tsx";
import type { SignDocumentResult } from "../../crypto/sign.ts";
import { COPY } from "../../lib/copy.ts";
import {
  buildSignatureFilename,
  downloadTextFile,
} from "../../lib/download.ts";
import { InspectionPanel } from "../inspection/InspectionPanel.tsx";

export interface SignResultProps {
  readonly result: SignDocumentResult;
  readonly documentName: string;
  readonly headingRef: RefObject<HTMLHeadingElement | null>;
}

export function SignResult({
  result,
  documentName,
  headingRef,
}: SignResultProps) {
  const [downloaded, setDownloaded] = useState(false);

  function handleDownload() {
    downloadTextFile(
      result.signatureJson,
      buildSignatureFilename(documentName),
      "application/json",
    );
    setDownloaded(true);
  }

  return (
    <div className="space-y-6">
      <section className="space-y-4 rounded-lg border border-slate-300 bg-white p-4 sm:p-6">
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="text-xl font-bold text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
        >
          Hasil penandatanganan
        </h2>

        <Alert
          variant="success"
          title="Dokumen berhasil ditandatangani"
          message="Dokumen berhasil ditandatangani. Verifikasi mandiri: lulus."
        />

        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="primary"
            fullWidthMobile
            onClick={handleDownload}
          >
            <DownloadIcon className="mr-1.5 inline h-4 w-4" />
            {COPY.buttons.downloadSignature}
          </Button>
          <span className="font-mono text-sm text-slate-700">
            {buildSignatureFilename(documentName)}
          </span>
        </div>

        {downloaded ? (
          <p
            role="status"
            aria-live="polite"
            className="text-sm font-medium text-green-900"
          >
            Berkas diunduh.
          </p>
        ) : null}
      </section>

      <InspectionPanel data={result.inspection} />
    </div>
  );
}

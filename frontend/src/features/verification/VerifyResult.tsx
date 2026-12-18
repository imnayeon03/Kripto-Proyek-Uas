import { type RefObject } from "react";
import { Alert } from "../../components/Alert.tsx";
import { CheckList } from "../../components/CheckList.tsx";
import { StatusBadge } from "../../components/StatusBadge.tsx";
import type { VerificationReport } from "../../crypto/verify.ts";
import { COPY } from "../../lib/copy.ts";
import { InspectionPanel } from "../inspection/InspectionPanel.tsx";

export interface VerifyResultProps {
  readonly report: VerificationReport;
  readonly headingRef: RefObject<HTMLHeadingElement | null>;
}

const FIVE_MINUTES_MS = 5 * 60 * 1000;

export function VerifyResult({ report, headingRef }: VerifyResultProps) {
  const summary =
    report.status === "VALID"
      ? COPY.verify.validSummary
      : report.status === "TIDAK VALID"
        ? COPY.verify.invalidSummary
        : COPY.verify.unsupportedSummary;

  const computedFp = report.inspection.publicKey.computedFingerprint ?? "";
  const validMeaning = COPY.verify.validMeaningTemplate.replace(
    "{fingerprint}",
    computedFp,
  );

  // FR-06.18 (Could): pemberitahuan non-blokir jika timestamp > 5 menit di depan jam verifikator.
  const isFutureTimestamp =
    report.timestamp !== null &&
    !Number.isNaN(Date.parse(report.timestamp)) &&
    Date.parse(report.timestamp) > Date.now() + FIVE_MINUTES_MS;

  return (
    <div className="space-y-6">
      <section className="space-y-4 rounded-lg border border-slate-300 bg-white p-4 sm:p-6">
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="text-xl font-bold text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
        >
          Hasil verifikasi
        </h2>

        <div aria-live="polite" className="space-y-3">
          <StatusBadge status={report.status} />
          <p className="text-base font-medium text-slate-900">{summary}</p>
        </div>

        <p className="text-sm text-slate-700">
          <span className="font-medium text-slate-900">
            Sumber kunci yang dipakai:
          </span>{" "}
          {report.keySourceLabel}
        </p>

        {/* Pernyataan makna VALID selalu tampil tanpa interaksi tambahan (FR-06.15, UX §9.3). */}
        {report.status === "VALID" ? (
          <Alert
            variant="success"
            title="Makna status VALID"
            message={validMeaning}
          />
        ) : null}

        {/* Peringatan kunci tertanam wajib tampil bila sumber efektif = tertanam (FR-06.16, UX §9.4). */}
        {report.embeddedKeyWarning ? (
          <Alert
            variant="warning"
            title="Peringatan kunci tertanam"
            message={COPY.verify.embeddedKeyWarning}
          />
        ) : null}

        {isFutureTimestamp ? (
          <Alert
            variant="info"
            title="Catatan waktu penandatanganan"
            message="Waktu klaim pada signature berada lebih dari 5 menit di depan jam perangkat Anda. Status verifikasi tidak dipengaruhi oleh perbedaan waktu ini."
          />
        ) : null}

        <div className="space-y-2 pt-2">
          <h3 className="text-lg font-semibold text-slate-900">
            Rincian pemeriksaan independen
          </h3>
          <CheckList checks={report.checks} reasons={report.reasons} />
        </div>
      </section>

      <InspectionPanel
        data={report.inspection}
        verificationStatus={report.status}
        verificationReasons={report.reasons}
      />
    </div>
  );
}

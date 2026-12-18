import { Button } from "../../components/Button.tsx";
import { HexValue } from "../../components/HexValue.tsx";
import { COPY } from "../../lib/copy.ts";
import type { PublicKeyRecord } from "../../types/api.ts";

export interface KeyRecordCardProps {
  readonly record: PublicKeyRecord;
  readonly selected?: boolean;
  readonly actionLabel?: string;
  readonly onSelect: (record: PublicKeyRecord) => void;
}

export function KeyRecordCard({
  record,
  selected = false,
  actionLabel = COPY.buttons.useForVerification,
  onSelect,
}: KeyRecordCardProps) {
  return (
    <article
      className={`space-y-3 rounded-lg border p-4 ${
        selected
          ? "border-blue-700 bg-blue-50/40"
          : "border-slate-300 bg-white"
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 space-y-1">
          <h3 className="text-base font-semibold text-slate-900 break-words">
            <bdi dir="auto">{record.displayName}</bdi>
          </h3>
          <p className="text-xs text-slate-700">
            Dipublikasikan{" "}
            <span className="font-mono">{record.createdAt}</span>
          </p>
        </div>

        <Button
          variant={selected ? "secondary" : "primary"}
          onClick={() => onSelect(record)}
        >
          {selected ? "Dipilih" : actionLabel}
        </Button>
      </div>

      <HexValue
        label="Fingerprint (SHA-256 DER SPKI)"
        value={record.fingerprint}
        grouped
        copyable
      />

      <p className="rounded border border-amber-700 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-950">
        {COPY.directory.selfAssertedBanner}
      </p>

      <details className="rounded-lg border border-slate-300 bg-slate-50 p-2.5">
        <summary className="cursor-pointer text-sm font-medium text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700">
          Lihat public key
        </summary>
        <pre className="mt-2 overflow-x-auto font-mono text-xs leading-relaxed text-slate-900">
          {record.publicKeyPem}
        </pre>
      </details>
    </article>
  );
}

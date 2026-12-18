import type { ErrorId, ErrorInfo } from "../crypto/errors.ts";
import type { CheckStatus, VerificationChecks } from "../crypto/verify.ts";
import { CheckIcon, CrossIcon, MinusIcon } from "./icons.tsx";

export interface CheckListProps {
  readonly checks: VerificationChecks;
  readonly reasons: readonly ErrorInfo[];
}

interface CheckRowMeta {
  readonly key: keyof VerificationChecks;
  readonly label: string;
  readonly errIds: readonly ErrorId[];
}

const CHECK_ROWS: readonly CheckRowMeta[] = [
  {
    key: "metadata",
    label: "Metadata signature sah",
    errIds: ["ERR-11", "ERR-05", "ERR-04"],
  },
  {
    key: "hash",
    label: "Hash dokumen cocok dengan signature",
    errIds: ["ERR-06", "ERR-19"],
  },
  {
    key: "fingerprint",
    label: "Fingerprint kunci cocok dengan signature",
    errIds: ["ERR-13"],
  },
  {
    key: "ecdsa",
    label: "Tanda tangan ECDSA sah untuk payload dan kunci",
    errIds: ["ERR-14", "ERR-19"],
  },
];

const STATUS_DISPLAY: Record<
  CheckStatus,
  { text: string; badgeClass: string }
> = {
  lulus: {
    text: "Lulus",
    badgeClass: "bg-green-50 text-green-900 border-green-700",
  },
  gagal: {
    text: "Gagal",
    badgeClass: "bg-red-50 text-red-900 border-red-700",
  },
  "tidak dijalankan": {
    text: "Tidak dijalankan",
    badgeClass: "bg-slate-100 text-slate-800 border-slate-400",
  },
};

export function CheckList({ checks, reasons }: CheckListProps) {
  return (
    <ul className="divide-y divide-slate-200 rounded-lg border border-slate-300 bg-white">
      {CHECK_ROWS.map((row) => {
        const status = checks[row.key];
        const display = STATUS_DISPLAY[status];
        const matchingReasons =
          status === "gagal"
            ? reasons.filter((r) => row.errIds.includes(r.id))
            : [];

        return (
          <li key={row.key} className="p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-medium text-slate-900">
                {row.label}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold ${display.badgeClass}`}
              >
                {status === "lulus" ? (
                  <CheckIcon className="h-4 w-4" />
                ) : status === "gagal" ? (
                  <CrossIcon className="h-4 w-4" />
                ) : (
                  <MinusIcon className="h-4 w-4" />
                )}
                <span>{display.text}</span>
              </span>
            </div>

            {matchingReasons.length > 0 ? (
              <div className="mt-2 space-y-1 text-sm text-red-900">
                {matchingReasons.map((reason, idx) => (
                  <p key={`${reason.id}-${idx}`}>
                    <span className="font-mono font-semibold">{reason.id}</span>
                    {": "}
                    {reason.message}
                  </p>
                ))}
              </div>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

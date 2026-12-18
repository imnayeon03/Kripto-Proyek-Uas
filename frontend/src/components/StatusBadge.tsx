import type { VerificationStatus } from "../crypto/verify.ts";
import { CheckIcon, CrossIcon, WarningIcon } from "./icons.tsx";

export interface StatusBadgeProps {
  readonly status: VerificationStatus;
}

const STATUS_STYLE: Record<
  VerificationStatus,
  { container: string; icon: "check" | "cross" | "warning" }
> = {
  VALID: {
    container: "bg-green-50 text-green-900 border-green-700",
    icon: "check",
  },
  "TIDAK VALID": {
    container: "bg-red-50 text-red-900 border-red-700",
    icon: "cross",
  },
  "FORMAT TIDAK DIDUKUNG": {
    container: "bg-amber-50 text-amber-950 border-amber-700",
    icon: "warning",
  },
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const style = STATUS_STYLE[status];

  return (
    <div
      className={`inline-flex items-center gap-3 rounded-lg border-2 px-4 py-3 text-lg font-bold tracking-wide ${style.container}`}
    >
      {style.icon === "check" ? <CheckIcon className="h-6 w-6" /> : null}
      {style.icon === "cross" ? <CrossIcon className="h-6 w-6" /> : null}
      {style.icon === "warning" ? <WarningIcon className="h-6 w-6" /> : null}
      <span>{status}</span>
    </div>
  );
}

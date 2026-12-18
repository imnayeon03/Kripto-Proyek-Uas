import type { ReactNode, Ref } from "react";
import {
  CheckIcon,
  CrossIcon,
  InfoIcon,
  WarningIcon,
} from "./icons.tsx";

export type AlertVariant = "error" | "warning" | "info" | "success";

export interface AlertProps {
  readonly variant: AlertVariant;
  readonly title: string;
  readonly code?: string;
  readonly message: string;
  readonly hint?: string;
  readonly actions?: ReactNode;
  readonly alertRef?: Ref<HTMLDivElement>;
  readonly className?: string;
}

const VARIANT_STYLES: Record<
  AlertVariant,
  { container: string; icon: string }
> = {
  error: {
    container: "bg-red-50 text-red-900 border-red-700",
    icon: "text-red-800",
  },
  warning: {
    container: "bg-amber-50 text-amber-950 border-amber-700",
    icon: "text-amber-800",
  },
  info: {
    container: "bg-slate-100 text-slate-800 border-slate-400",
    icon: "text-slate-700",
  },
  success: {
    container: "bg-green-50 text-green-900 border-green-700",
    icon: "text-green-800",
  },
};

function VariantIcon({
  variant,
  className,
}: {
  readonly variant: AlertVariant;
  readonly className: string;
}) {
  switch (variant) {
    case "error":
      return <CrossIcon className={className} />;
    case "warning":
      return <WarningIcon className={className} />;
    case "success":
      return <CheckIcon className={className} />;
    case "info":
      return <InfoIcon className={className} />;
  }
}

export function Alert({
  variant,
  title,
  code,
  message,
  hint,
  actions,
  alertRef,
  className = "",
}: AlertProps) {
  const styles = VARIANT_STYLES[variant];
  const role =
    variant === "error" || variant === "warning" ? "alert" : "status";

  return (
    <div
      ref={alertRef}
      tabIndex={alertRef ? -1 : undefined}
      role={role}
      className={`rounded-lg border p-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${styles.container} ${className}`}
    >
      <div className="flex items-start gap-3">
        <VariantIcon
          variant={variant}
          className={`mt-0.5 h-5 w-5 shrink-0 ${styles.icon}`}
        />
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <p className="text-sm font-semibold">{title}</p>
            {code ? (
              <span className="font-mono text-xs font-semibold">
                {code}
              </span>
            ) : null}
          </div>
          <p className="text-sm leading-relaxed">{message}</p>
          {hint ? (
            <p className="text-sm leading-relaxed opacity-90">{hint}</p>
          ) : null}
          {actions ? <div className="pt-2">{actions}</div> : null}
        </div>
      </div>
    </div>
  );
}

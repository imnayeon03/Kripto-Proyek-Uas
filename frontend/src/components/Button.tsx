import type { ButtonHTMLAttributes, ReactNode, Ref } from "react";
import { SpinnerIcon } from "./icons.tsx";

export type ButtonVariant = "primary" | "secondary" | "danger" | "link";

export interface ButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "style"> {
  readonly variant?: ButtonVariant;
  readonly busy?: boolean;
  readonly busyLabel?: string;
  readonly fullWidthMobile?: boolean;
  readonly buttonRef?: Ref<HTMLButtonElement>;
  readonly children: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-blue-700 text-white hover:bg-blue-800 border border-blue-700 disabled:bg-slate-300 disabled:text-slate-700 disabled:border-slate-300",
  secondary:
    "bg-white text-slate-900 hover:bg-slate-100 border border-slate-300 disabled:bg-slate-100 disabled:text-slate-500",
  danger:
    "bg-red-700 text-white hover:bg-red-800 border border-red-700 disabled:bg-slate-300 disabled:text-slate-700 disabled:border-slate-300",
  link: "bg-transparent text-blue-700 hover:text-blue-900 underline px-2 disabled:text-slate-500 disabled:no-underline",
};

export function Button({
  variant = "secondary",
  busy = false,
  busyLabel,
  fullWidthMobile = false,
  disabled = false,
  type = "button",
  className = "",
  buttonRef,
  onClick,
  children,
  ...rest
}: ButtonProps) {
  const isDisabled = disabled || busy;

  return (
    <button
      ref={buttonRef}
      type={type}
      disabled={isDisabled}
      aria-disabled={isDisabled}
      aria-busy={busy || undefined}
      onClick={(e) => {
        if (isDisabled) {
          e.preventDefault();
          return;
        }
        onClick?.(e);
      }}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-not-allowed ${
        fullWidthMobile ? "w-full sm:w-auto" : ""
      } ${VARIANT_CLASSES[variant]} ${className}`}
      {...rest}
    >
      {busy ? <SpinnerIcon className="h-4 w-4 shrink-0" /> : null}
      <span>{busy && busyLabel ? busyLabel : children}</span>
    </button>
  );
}

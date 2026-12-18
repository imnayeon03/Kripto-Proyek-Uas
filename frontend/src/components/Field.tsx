import { type InputHTMLAttributes, useId } from "react";

export interface FieldProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "style" | "id"> {
  readonly id?: string;
  readonly label: string;
  readonly requiredMark?: boolean;
  readonly helperText?: string;
  readonly errorText?: string;
}

export function Field({
  id,
  label,
  requiredMark = false,
  helperText,
  errorText,
  className = "",
  ...rest
}: FieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const helperId = `${inputId}-helper`;
  const errorId = `${inputId}-error`;

  const describedBy: string[] = [];
  if (helperText) describedBy.push(helperId);
  if (errorText) describedBy.push(errorId);

  return (
    <div className="space-y-1.5">
      <label
        htmlFor={inputId}
        className="block text-sm font-medium text-slate-900"
      >
        {label}{" "}
        {requiredMark ? (
          <span className="text-slate-700 font-normal">(wajib)</span>
        ) : null}
      </label>

      <input
        id={inputId}
        aria-invalid={errorText ? "true" : undefined}
        aria-describedby={
          describedBy.length > 0 ? describedBy.join(" ") : undefined
        }
        className={`block min-h-11 w-full rounded-lg border px-3 py-2 text-base text-slate-900 bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:bg-slate-100 disabled:text-slate-600 ${
          errorText ? "border-red-700" : "border-slate-300"
        } ${className}`}
        {...rest}
      />

      {helperText ? (
        <p id={helperId} className="text-sm text-slate-700">
          {helperText}
        </p>
      ) : null}

      {errorText ? (
        <p id={errorId} role="alert" className="text-sm font-medium text-red-900">
          {errorText}
        </p>
      ) : null}
    </div>
  );
}

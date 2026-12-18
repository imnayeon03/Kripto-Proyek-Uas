import { type DragEvent, useId, useRef, useState } from "react";
import { COPY } from "../lib/copy.ts";
import type { AppError } from "../lib/errors.ts";
import {
  type PickerFileKind,
  formatFileSize,
  validateFileMeta,
} from "../lib/fileGuard.ts";
import { Alert } from "./Alert.tsx";
import { Button } from "./Button.tsx";
import { DocumentIcon } from "./icons.tsx";

export interface FilePickerProps {
  readonly id?: string;
  readonly kind: PickerFileKind;
  readonly label: string;
  readonly requiredMark?: boolean;
  readonly file: File | null;
  readonly disabled?: boolean;
  readonly onSelectFile: (file: File | null) => void;
}

const KIND_HELP: Record<
  PickerFileKind,
  { accept: string; helper: string }
> = {
  document: {
    accept: ".pdf,.docx,.png,.jpg,.jpeg,.txt",
    helper:
      "Format diterima: .pdf, .docx, .png, .jpg, .jpeg, .txt · ukuran 1 byte–10 MB (10.485.760 byte).",
  },
  signature: {
    accept: ".json,application/json",
    helper: "Format diterima: berkas .json · ukuran maksimal 64 KB.",
  },
  pem: {
    accept: ".pem,application/x-pem-file",
    helper: "Format diterima: berkas .pem · ukuran maksimal 4 KB.",
  },
};

export function FilePicker({
  id,
  kind,
  label,
  requiredMark = false,
  file,
  disabled = false,
  onSelectFile,
}: FilePickerProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const helperId = `${inputId}-helper`;
  const errorId = `${inputId}-error`;
  const inputRef = useRef<HTMLInputElement | null>(null);

  const [validationError, setValidationError] = useState<AppError | null>(null);
  const [mimeWarning, setMimeWarning] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const meta = KIND_HELP[kind];

  function handleIncomingFile(candidate: File | null) {
    if (!candidate) {
      setValidationError(null);
      setMimeWarning(null);
      onSelectFile(null);
      return;
    }

    const res = validateFileMeta(candidate, kind);
    if (!res.ok) {
      setValidationError(res.error ?? null);
      setMimeWarning(null);
      onSelectFile(null);
      if (inputRef.current) {
        inputRef.current.value = "";
      }
      return;
    }

    setValidationError(null);
    setMimeWarning(res.mimeWarning ?? null);
    onSelectFile(candidate);
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    const dropped = e.dataTransfer.files?.[0] ?? null;
    handleIncomingFile(dropped);
  }

  function handleClear() {
    setValidationError(null);
    setMimeWarning(null);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
    onSelectFile(null);
  }

  const describedBy = validationError ? `${helperId} ${errorId}` : helperId;

  return (
    <div className="space-y-2">
      <label
        htmlFor={inputId}
        className="block text-sm font-medium text-slate-900"
      >
        {label}{" "}
        {requiredMark ? (
          <span className="font-normal text-slate-700">(wajib)</span>
        ) : null}
      </label>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`rounded-lg border border-dashed p-4 transition-colors ${
          isDragging
            ? "border-blue-700 bg-blue-50"
            : validationError
              ? "border-red-700 bg-red-50/40"
              : "border-slate-300 bg-white"
        }`}
      >
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept={meta.accept}
          disabled={disabled}
          aria-invalid={validationError ? "true" : undefined}
          aria-describedby={describedBy}
          onChange={(e) => {
            const picked = e.target.files?.[0] ?? null;
            handleIncomingFile(picked);
          }}
          className="block w-full text-sm text-slate-900 file:mr-4 file:min-h-11 file:cursor-pointer file:rounded-lg file:border file:border-slate-300 file:bg-slate-100 file:px-4 file:py-2 file:text-sm file:font-medium file:text-slate-900 hover:file:bg-slate-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        />
        <p id={helperId} className="mt-2 text-sm text-slate-700">
          {meta.helper}
        </p>
      </div>

      {file ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2">
          <div className="flex min-w-0 items-center gap-2">
            <DocumentIcon className="h-5 w-5 text-slate-700" />
            <div className="min-w-0">
              <p className="break-all text-sm font-medium text-slate-900">
                <bdi dir="auto">{file.name}</bdi>
              </p>
              <p className="text-sm text-slate-700">
                {formatFileSize(file.size)}
              </p>
            </div>
          </div>
          <Button
            variant="secondary"
            disabled={disabled}
            onClick={handleClear}
          >
            {COPY.buttons.clearSelection}
          </Button>
        </div>
      ) : null}

      {validationError ? (
        <div id={errorId}>
          <Alert
            variant="error"
            title="Berkas tidak valid"
            code={`${validationError.id} · ${validationError.code}`}
            message={validationError.message}
            hint={validationError.hint}
          />
        </div>
      ) : null}

      {mimeWarning ? (
        <Alert
          variant="warning"
          title="Peringatan tipe MIME"
          message={mimeWarning}
        />
      ) : null}
    </div>
  );
}

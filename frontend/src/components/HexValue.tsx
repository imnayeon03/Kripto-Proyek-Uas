import { useEffect, useState } from "react";
import { Button } from "./Button.tsx";
import { CheckIcon, CopyIcon } from "./icons.tsx";

export interface HexValueProps {
  readonly label?: string;
  readonly value: string;
  readonly grouped?: boolean;
  readonly copyable?: boolean;
}

function splitIntoChunks(value: string, chunkSize: number): string[] {
  const chunks: string[] = [];
  for (let i = 0; i < value.length; i += chunkSize) {
    chunks.push(value.slice(i, i + chunkSize));
  }
  return chunks;
}

export function HexValue({
  label,
  value,
  grouped = false,
  copyable = false,
}: HexValueProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch {
      // Clipboard API dapat tidak tersedia di beberapa konteks; abaikan diam-diam.
    }
  }

  return (
    <div className="space-y-1">
      {label ? (
        <p className="text-sm font-medium text-slate-900">{label}</p>
      ) : null}
      <div className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2">
        {/* Nilai data tanpa pemisah; pengelompokan hanya visual lewat span (A-03, A11Y-08). */}
        <code
          aria-label={value}
          className="min-w-0 flex-1 font-mono text-sm leading-relaxed text-slate-900 break-all"
        >
          {grouped
            ? splitIntoChunks(value, 8).map((chunk, idx) => (
                <span key={idx} className="mr-2 inline-block last:mr-0">
                  {chunk}
                </span>
              ))
            : value}
        </code>
        {copyable ? (
          <Button
            variant="secondary"
            onClick={() => {
              void handleCopy();
            }}
            aria-live="polite"
            className="shrink-0"
          >
            {copied ? (
              <CheckIcon className="h-4 w-4" />
            ) : (
              <CopyIcon className="h-4 w-4" />
            )}
            <span>{copied ? "Tersalin" : "Salin"}</span>
          </Button>
        ) : null}
      </div>
    </div>
  );
}

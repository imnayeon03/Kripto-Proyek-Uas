import { CheckIcon, CrossIcon } from "../../components/icons.tsx";
import { countHexDifferences } from "./hashDiffUtils.ts";

export interface HashDiffProps {
  readonly expectedHex: string;
  readonly computedHex: string;
}

export function HashDiff({ expectedHex, computedHex }: HashDiffProps) {
  const diffCount = countHexDifferences(expectedHex, computedHex);
  const identical = diffCount === 0 && expectedHex.length === computedHex.length;
  const summary = identical
    ? `Identik (${computedHex.length} dari ${computedHex.length} karakter sama)`
    : `${diffCount} dari ${Math.max(expectedHex.length, computedHex.length)} karakter berbeda`;

  return (
    <div className="space-y-3 rounded-lg border border-slate-300 bg-slate-50 p-3">
      <div className="flex flex-wrap items-center gap-2 text-sm font-medium">
        {identical ? (
          <span className="inline-flex items-center gap-1.5 text-green-900">
            <CheckIcon className="h-4 w-4" />
            <span>{summary}</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-red-900">
            <CrossIcon className="h-4 w-4" />
            <span>{summary}</span>
          </span>
        )}
      </div>

      <div className="space-y-2">
        <div>
          <p className="text-xs font-medium text-slate-700">
            Diharapkan (dari signature)
          </p>
          <code
            aria-label={`Diharapkan (dari signature): ${expectedHex}. ${summary}`}
            className="mt-1 block rounded border border-slate-300 bg-white px-2.5 py-2 font-mono text-sm break-all text-slate-900"
          >
            {expectedHex}
          </code>
        </div>

        <div>
          <p className="text-xs font-medium text-slate-700">
            Hasil hitung (dokumen yang diterima)
          </p>
          <code
            aria-label={`Hasil hitung (dokumen yang diterima): ${computedHex}. ${summary}`}
            className="mt-1 block rounded border border-slate-300 bg-white px-2.5 py-2 font-mono text-sm break-all text-slate-900"
          >
            {[...computedHex].map((char, idx) => {
              const isDiff = char !== expectedHex[idx];
              return isDiff ? (
                <mark
                  key={idx}
                  className="bg-red-100 font-bold text-red-900 underline"
                >
                  {char}
                </mark>
              ) : (
                <span key={idx}>{char}</span>
              );
            })}
          </code>
        </div>
      </div>
    </div>
  );
}

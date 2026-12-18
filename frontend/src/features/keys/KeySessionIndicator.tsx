import { Link } from "react-router-dom";
import { KeyIcon } from "../../components/icons.tsx";
import { useKeySession } from "./useKeySession.ts";

export function KeySessionIndicator() {
  const { session } = useKeySession();

  if (session.signingKey && session.publicKeyFingerprint) {
    const fp8 = session.publicKeyFingerprint.slice(0, 8);
    return (
      <div className="inline-flex flex-wrap items-center gap-2 rounded-lg border border-green-700 bg-green-50 px-3 py-1.5 text-xs font-medium text-green-900">
        <KeyIcon className="h-4 w-4 text-green-800" />
        <span>
          Kunci sesi aktif · <code className="font-mono">{fp8}…</code>
        </span>
        <Link
          to="/kunci"
          className="underline hover:text-green-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
        >
          Kelola
        </Link>
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-800">
      <KeyIcon className="h-4 w-4 text-slate-600" />
      <span>Belum ada kunci sesi</span>
    </div>
  );
}

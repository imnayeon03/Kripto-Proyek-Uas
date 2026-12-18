import { VerifyForm } from "../features/verification/VerifyForm.tsx";
import { COPY } from "../lib/copy.ts";

export function VerifyPage() {
  return (
    <div className="max-w-4xl space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">{COPY.verify.title}</h1>
      <VerifyForm />
    </div>
  );
}

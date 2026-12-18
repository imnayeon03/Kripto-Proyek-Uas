import { SignForm } from "../features/signing/SignForm.tsx";

export function SignPage() {
  return (
    <div className="max-w-4xl space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">
        Tanda Tangani Dokumen
      </h1>
      <SignForm />
    </div>
  );
}

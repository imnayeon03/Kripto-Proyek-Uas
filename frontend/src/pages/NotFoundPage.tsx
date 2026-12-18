import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <section className="max-w-xl space-y-4 rounded-lg border border-slate-300 bg-white p-6">
      <h1 className="text-2xl font-bold text-slate-900">
        Halaman tidak ditemukan
      </h1>
      <p className="text-base text-slate-700">
        Halaman yang Anda tuju tidak tersedia. Gunakan tautan di bawah untuk
        kembali.
      </p>
      <Link
        to="/"
        className="inline-flex min-h-11 items-center rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
      >
        Kembali ke Beranda
      </Link>
    </section>
  );
}

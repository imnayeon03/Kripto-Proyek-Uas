import { Link } from "react-router-dom";
import { COPY } from "../lib/copy.ts";

const ACTION_CARDS = [
  {
    to: "/kunci",
    title: "1. Buat kunci",
    description:
      "Buat pasangan kunci ECDSA P-256 baru atau impor berkas PEM yang sudah Anda miliki, lalu simpan private key secara lokal.",
  },
  {
    to: "/tanda-tangan",
    title: "2. Tanda tangani dokumen",
    description:
      "Hitung hash SHA-256 dokumen di browser dan hasilkan detached signature JSON (.sig.json) dengan private key Anda.",
  },
  {
    to: "/verifikasi",
    title: "3. Verifikasi dokumen",
    description:
      "Periksa keaslian byte dokumen terhadap detached signature dan public key, serta pelajari detail nilai kriptografinya.",
  },
] as const;

export function HomePage() {
  return (
    <div className="space-y-6">
      <section className="space-y-3 rounded-lg border border-slate-300 bg-white p-4 sm:p-6">
        <h1 className="text-2xl font-bold text-slate-900">{COPY.home.title}</h1>
        <p className="text-base leading-relaxed text-slate-800">
          {COPY.home.intro}
        </p>
      </section>

      <section aria-labelledby="tindakan-utama" className="space-y-3">
        <h2
          id="tindakan-utama"
          className="text-xl font-semibold text-slate-900"
        >
          Mulai alur kerja
        </h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {ACTION_CARDS.map((card) => (
            <Link
              key={card.to}
              to={card.to}
              className="flex flex-col justify-between rounded-lg border border-slate-300 bg-white p-4 transition-colors hover:border-blue-700 hover:bg-blue-50/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 sm:p-5"
            >
              <div className="space-y-2">
                <h3 className="text-lg font-semibold text-blue-800">
                  {card.title}
                </h3>
                <p className="text-sm leading-relaxed text-slate-700">
                  {card.description}
                </p>
              </div>
              <span className="mt-4 text-sm font-medium text-blue-700 underline">
                Buka halaman →
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section
        aria-labelledby="cara-kerja"
        className="space-y-3 rounded-lg border border-slate-300 bg-white p-4 sm:p-6"
      >
        <h2 id="cara-kerja" className="text-xl font-semibold text-slate-900">
          Cara kerjanya
        </h2>
        <ol className="grid gap-4 sm:grid-cols-2">
          {COPY.home.howItWorks.map((step) => (
            <li
              key={step.title}
              className="rounded-lg border border-slate-200 bg-slate-50 p-4"
            >
              <h3 className="text-base font-semibold text-slate-900">
                {step.title}
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-700">
                {step.description}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <section
        id="batasan"
        aria-labelledby="batasan-heading"
        className="space-y-3 rounded-lg border border-amber-700 bg-amber-50 p-4 text-amber-950 sm:p-6"
      >
        <h2 id="batasan-heading" className="text-xl font-semibold">
          Batasan
        </h2>
        <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed">
          {COPY.home.limitations.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>

      <section
        aria-labelledby="privasi-heading"
        className="space-y-2 rounded-lg border border-slate-300 bg-white p-4 sm:p-6"
      >
        <h2
          id="privasi-heading"
          className="text-xl font-semibold text-slate-900"
        >
          Privasi
        </h2>
        <p className="text-sm leading-relaxed text-slate-800">
          {COPY.home.privacy}
        </p>
      </section>
    </div>
  );
}

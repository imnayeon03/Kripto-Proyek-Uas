import { type ReactNode, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { CryptoGate } from "./CryptoGate.tsx";
import { KeyIcon } from "./icons.tsx";
import { KeySessionIndicator } from "../features/keys/KeySessionIndicator.tsx";
import { COPY } from "../lib/copy.ts";

const NAV_ITEMS = [
  { to: "/", label: "Beranda" },
  { to: "/kunci", label: "Kunci" },
  { to: "/tanda-tangan", label: "Tanda Tangan" },
  { to: "/verifikasi", label: "Verifikasi" },
  { to: "/direktori", label: "Direktori" },
] as const;

export function Layout({ children }: { readonly children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-blue-700 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:outline focus:outline-2 focus:outline-offset-2 focus:outline-blue-700"
      >
        Lewati ke konten
      </a>

      <header className="border-b border-slate-300 bg-white">
        <div className="mx-auto max-w-5xl px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              to="/"
              className="inline-flex min-h-11 items-center gap-2 text-base font-bold text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            >
              <KeyIcon className="h-5 w-5 text-blue-700" />
              <span>{COPY.appName}</span>
            </Link>

            <div className="flex items-center gap-2">
              <div className="hidden sm:block">
                <KeySessionIndicator />
              </div>

              <button
                type="button"
                aria-expanded={menuOpen}
                aria-controls="mobile-primary-nav"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 sm:hidden"
              >
                {menuOpen ? "Tutup menu" : "Menu"}
              </button>
            </div>
          </div>

          <div className="mt-2 sm:hidden">
            <KeySessionIndicator />
          </div>

          <nav
            id="mobile-primary-nav"
            aria-label="Utama"
            className={`${menuOpen ? "mt-3 block" : "hidden"} sm:mt-3 sm:block`}
          >
            <ul className="flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:gap-2">
              {NAV_ITEMS.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.to === "/"}
                    onClick={() => setMenuOpen(false)}
                    className={({ isActive }) =>
                      `inline-flex min-h-11 w-full items-center rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 sm:w-auto ${
                        isActive
                          ? "bg-blue-700 text-white"
                          : "text-slate-900 hover:bg-slate-100"
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>

      <main
        id="main-content"
        className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6"
      >
        <CryptoGate>{children}</CryptoGate>
      </main>

      <footer className="border-t border-slate-300 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-sm text-slate-700 sm:px-6">
          <p>{COPY.footer.disclaimer}</p>
          <Link
            to="/#batasan"
            className="font-medium text-blue-700 underline hover:text-blue-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            {COPY.footer.limitationsLink}
          </Link>
        </div>
      </footer>
    </div>
  );
}

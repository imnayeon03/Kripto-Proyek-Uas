import { useEffect } from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { ErrorBoundary } from "./components/ErrorBoundary.tsx";
import { Layout } from "./components/Layout.tsx";
import { KeySessionProvider } from "./features/keys/KeySessionContext.tsx";
import { COPY } from "./lib/copy.ts";
import { DirectoryPage } from "./pages/DirectoryPage.tsx";
import { HomePage } from "./pages/HomePage.tsx";
import { KeysPage } from "./pages/KeysPage.tsx";
import { NotFoundPage } from "./pages/NotFoundPage.tsx";
import { SignPage } from "./pages/SignPage.tsx";
import { VerifyPage } from "./pages/VerifyPage.tsx";

const ROUTE_TITLES: Record<string, string> = {
  "/": COPY.home.title,
  "/kunci": COPY.keys.title,
  "/tanda-tangan": "Tanda Tangani Dokumen",
  "/verifikasi": COPY.verify.title,
  "/direktori": COPY.directory.title,
};

function DocumentTitleSync() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    const h1 = ROUTE_TITLES[pathname] ?? "Halaman tidak ditemukan";
    document.title = `${h1} — ${COPY.appName}`;

    if (hash) {
      const target = document.getElementById(hash.slice(1));
      target?.scrollIntoView();
    }
  }, [pathname, hash]);

  return null;
}

export function App() {
  return (
    <ErrorBoundary>
      <KeySessionProvider>
        <BrowserRouter>
          <DocumentTitleSync />
          <Layout>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/kunci" element={<KeysPage />} />
              <Route path="/tanda-tangan" element={<SignPage />} />
              <Route path="/verifikasi" element={<VerifyPage />} />
              <Route path="/direktori" element={<DirectoryPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Layout>
        </BrowserRouter>
      </KeySessionProvider>
    </ErrorBoundary>
  );
}

import { type ReactNode, useEffect, useState } from "react";
import { assertCryptoSupported } from "../crypto/support.ts";
import { COPY } from "../lib/copy.ts";
import { Alert } from "./Alert.tsx";
import {
  CryptoGateContext,
  type CryptoGateContextValue,
} from "./cryptoSupportContext.ts";

export function CryptoGate({ children }: { readonly children: ReactNode }) {
  const [state, setState] = useState<CryptoGateContextValue>({
    cryptoSupported: true,
    checked: false,
  });

  useEffect(() => {
    let active = true;
    assertCryptoSupported()
      .then(() => {
        if (active) {
          setState({ cryptoSupported: true, checked: true });
        }
      })
      .catch(() => {
        if (active) {
          setState({ cryptoSupported: false, checked: true });
        }
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <CryptoGateContext.Provider value={state}>
      {state.checked && !state.cryptoSupported ? (
        <div className="mb-6">
          <Alert
            variant="error"
            title={COPY.cryptoDisabledNotice}
            code="ERR-18 · CRYPTO_UNSUPPORTED"
            message={COPY.cryptoUnsupported}
          />
        </div>
      ) : null}
      {children}
    </CryptoGateContext.Provider>
  );
}

import { createContext, useContext } from "react";

export interface CryptoGateContextValue {
  readonly cryptoSupported: boolean;
  readonly checked: boolean;
}

export const CryptoGateContext = createContext<CryptoGateContextValue>({
  cryptoSupported: true,
  checked: false,
});

export function useCryptoSupport(): CryptoGateContextValue {
  return useContext(CryptoGateContext);
}

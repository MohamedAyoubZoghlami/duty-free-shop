import { createContext, useContext, useState } from 'react';

const CURRENCIES = {
  TND: { symbol: 'TND', rate: 1 },
  EUR: { symbol: '€', rate: 1 / 3.3 },
  USD: { symbol: '$', rate: 1 / 3.1 },
};

const CurrencyContext = createContext(null);

export function CurrencyProvider({ children }) {
  const [currency, setCurrency] = useState('TND');
  const convert = (amountTND) => (parseFloat(amountTND) * CURRENCIES[currency].rate).toFixed(2);
  const format = (amountTND) => `${convert(amountTND)} ${CURRENCIES[currency].symbol}`;
  return (
    <CurrencyContext.Provider value={{ currency, setCurrency, convert, format, currencies: Object.keys(CURRENCIES) }}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  return useContext(CurrencyContext);
}

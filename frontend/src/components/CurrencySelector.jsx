import { useCurrency } from '@/context/CurrencyContext';

export default function CurrencySelector() {
  const { currency, setCurrency, currencies } = useCurrency();
  return (
    <select
      value={currency}
      onChange={(e) => setCurrency(e.target.value)}
      className="text-xs font-medium bg-transparent border border-gray-200 dark:border-gray-700 rounded-lg px-2 py-1.5 text-gray-600 dark:text-gray-400 cursor-pointer hover:border-gray-300 dark:hover:border-gray-600 transition-colors"
    >
      {currencies.map((c) => <option key={c} value={c}>{c}</option>)}
    </select>
  );
}

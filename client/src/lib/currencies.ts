import type { CurrencyCode, CurrencyInfo } from "@shared/schema";

export const CURRENCIES: CurrencyInfo[] = [
  { code: "AED", name: "UAE Dirham", flag: "\u{1F1E6}\u{1F1EA}", symbol: "\u062F.\u0625" },
  { code: "CAD", name: "Canadian Dollar", flag: "\u{1F1E8}\u{1F1E6}", symbol: "C$" },
  { code: "EUR", name: "Euro", flag: "\u{1F1EA}\u{1F1FA}", symbol: "\u20AC" },
  { code: "GBP", name: "British Pound", flag: "\u{1F1EC}\u{1F1E7}", symbol: "\u00A3" },
  { code: "JPY", name: "Japanese Yen", flag: "\u{1F1EF}\u{1F1F5}", symbol: "\u00A5" },
  { code: "PKR", name: "Pakistani Rupee", flag: "\u{1F1F5}\u{1F1F0}", symbol: "Rs" },
  { code: "SGD", name: "Singapore Dollar", flag: "\u{1F1F8}\u{1F1EC}", symbol: "S$" },
  { code: "USD", name: "US Dollar", flag: "\u{1F1FA}\u{1F1F8}", symbol: "$" },
];

export function getCurrencyInfo(code: CurrencyCode): CurrencyInfo {
  return CURRENCIES.find((c) => c.code === code)!;
}

export function formatAmount(amount: number, code: CurrencyCode): string {
  const info = getCurrencyInfo(code);
  if (code === "JPY") {
    return `${info.symbol} ${Math.round(amount).toLocaleString()}`;
  }
  return `${info.symbol} ${amount.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

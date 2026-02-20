import { z } from "zod";

export const currencyCodeSchema = z.enum([
  "USD", "GBP", "EUR", "JPY", "CAD", "AED", "SGD", "PKR"
]);

export type CurrencyCode = z.infer<typeof currencyCodeSchema>;

export interface CurrencyInfo {
  code: CurrencyCode;
  name: string;
  flag: string;
  symbol: string;
}

export interface ExchangeRates {
  base: CurrencyCode;
  rates: Record<string, number>;
  lastUpdated: string;
}

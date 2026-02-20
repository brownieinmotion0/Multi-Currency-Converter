import { useState, useEffect, useCallback } from "react";
import type { CurrencyCode, ExchangeRates } from "@shared/schema";
import { CURRENCIES, getCurrencyInfo, formatAmount } from "@/lib/currencies";
import { useQuery } from "@tanstack/react-query";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { motion, AnimatePresence } from "framer-motion";
import { Minus, Plus, ArrowLeftRight, RefreshCw } from "lucide-react";

interface ConverterProps {
  initialMain: CurrencyCode;
  initialSecondaries: CurrencyCode[];
}

export default function Converter({ initialMain, initialSecondaries }: ConverterProps) {
  const [mainCurrency, setMainCurrency] = useState<CurrencyCode>(initialMain);
  const [secondaries, setSecondaries] = useState<CurrencyCode[]>(initialSecondaries);
  const [amount, setAmount] = useState<string>("1");
  const [addPopoverOpen, setAddPopoverOpen] = useState(false);

  const { data: rates, isLoading, error } = useQuery<ExchangeRates>({
    queryKey: ["/api/rates", mainCurrency],
    refetchInterval: false,
    staleTime: 1000 * 60 * 60,
  });

  const parsedAmount = parseFloat(amount) || 0;

  const getConvertedAmount = useCallback(
    (targetCode: CurrencyCode): number => {
      if (!rates || !rates.rates[targetCode]) return 0;
      return parsedAmount * rates.rates[targetCode];
    },
    [rates, parsedAmount]
  );

  const handleAmountChange = (value: string) => {
    const cleaned = value.replace(/[^0-9.]/g, "");
    const parts = cleaned.split(".");
    if (parts.length > 2) return;
    if (parts[1] && parts[1].length > 4) return;

    const numVal = parseFloat(cleaned);
    if (numVal > 10_000_000_000_000) return;

    setAmount(cleaned);
  };

  const handleSwap = (secondaryCode: CurrencyCode) => {
    const convertedAmount = getConvertedAmount(secondaryCode);
    const oldMain = mainCurrency;

    setMainCurrency(secondaryCode);
    setSecondaries((prev) =>
      prev.map((c) => (c === secondaryCode ? oldMain : c))
    );

    if (convertedAmount > 0) {
      const formatted = secondaryCode === "JPY"
        ? Math.round(convertedAmount).toString()
        : convertedAmount.toFixed(4).replace(/\.?0+$/, "");
      setAmount(formatted || "0");
    }
  };

  const handleRemove = (code: CurrencyCode) => {
    setSecondaries((prev) => prev.filter((c) => c !== code));
  };

  const handleAdd = (code: CurrencyCode) => {
    setSecondaries((prev) => [...prev, code]);
    setAddPopoverOpen(false);
  };

  const usedCurrencies = [mainCurrency, ...secondaries];
  const availableCurrencies = CURRENCIES.filter(
    (c) => !usedCurrencies.includes(c.code)
  );
  const canAddMore = availableCurrencies.length > 0;
  const mainInfo = getCurrencyInfo(mainCurrency);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="border-b border-border/50 px-6 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-2">
          <h1 className="text-lg font-semibold tracking-tight text-foreground" data-testid="text-converter-title">
            Currency Converter
          </h1>
          {rates && (
            <span className="text-[11px] text-muted-foreground" data-testid="text-last-updated">
              Rates updated: {new Date(rates.lastUpdated).toLocaleDateString()}
            </span>
          )}
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center px-4 pt-12 pb-8">
        <div className="w-full max-w-4xl">
          <div className="flex items-center justify-center gap-5 mb-12">
            <div className="flex flex-col items-center">
              <div
                className="w-24 h-24 rounded-full border-2 border-primary bg-background flex flex-col items-center justify-center"
                data-testid="bubble-main"
              >
                <span className="text-3xl leading-none mb-1">{mainInfo.flag}</span>
                <span className="text-xs font-bold text-foreground tracking-wider">
                  {mainCurrency}
                </span>
              </div>
              <span className="text-[10px] text-muted-foreground mt-2 font-medium">
                {mainInfo.name}
              </span>
            </div>

            <div className="flex flex-col items-start gap-1">
              <label className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">
                Amount
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm font-medium">
                  {mainInfo.symbol}
                </span>
                <input
                  data-testid="input-amount"
                  type="text"
                  inputMode="decimal"
                  value={amount}
                  onChange={(e) => handleAmountChange(e.target.value)}
                  className="w-52 h-12 pl-10 pr-4 rounded-md border border-border bg-background text-foreground text-lg font-medium focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                  placeholder="0.00"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-center mb-6">
            <div className="flex items-center gap-2">
              <ArrowLeftRight className="w-3.5 h-3.5 text-muted-foreground" />
              <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
                Converted to
              </span>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-6">
            <AnimatePresence mode="popLayout">
              {secondaries.map((code) => {
                const info = getCurrencyInfo(code);
                const converted = getConvertedAmount(code);
                return (
                  <motion.div
                    key={code}
                    layout
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    transition={{ duration: 0.25 }}
                    className="flex flex-col items-center group"
                  >
                    <div className="relative">
                      <button
                        data-testid={`button-remove-${code}`}
                        className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-10 cursor-pointer"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRemove(code);
                        }}
                      >
                        <Minus className="w-3 h-3" />
                      </button>

                      <button
                        data-testid={`bubble-secondary-${code}`}
                        className="w-18 h-18 rounded-full border-2 border-border bg-background flex flex-col items-center justify-center cursor-pointer transition-all duration-200 hover-elevate active-elevate-2"
                        onClick={() => handleSwap(code)}
                        title={`Make ${code} the main currency`}
                      >
                        <span className="text-2xl leading-none mb-0.5">{info.flag}</span>
                        <span className="text-[10px] font-bold text-foreground tracking-wider">
                          {code}
                        </span>
                      </button>
                    </div>

                    <div className="mt-2 text-center min-w-[80px]">
                      {isLoading ? (
                        <Skeleton className="h-4 w-16 mx-auto" />
                      ) : error ? (
                        <span className="text-[11px] text-destructive">Error</span>
                      ) : (
                        <span
                          data-testid={`text-converted-${code}`}
                          className="text-sm font-semibold text-foreground"
                        >
                          {formatAmount(converted, code)}
                        </span>
                      )}
                      <p className="text-[9px] text-muted-foreground mt-0.5">{info.name}</p>
                    </div>
                  </motion.div>
                );
              })}

              {canAddMore && (
                <motion.div
                  layout
                  key="add-button"
                  className="flex flex-col items-center"
                >
                  <Popover open={addPopoverOpen} onOpenChange={setAddPopoverOpen}>
                    <PopoverTrigger asChild>
                      <button
                        data-testid="button-add-currency"
                        className="w-18 h-18 rounded-full border-2 border-dashed border-muted-foreground/30 bg-muted/20 flex items-center justify-center cursor-pointer transition-all duration-200 hover-elevate"
                      >
                        <Plus className="w-5 h-5 text-muted-foreground/50" />
                      </button>
                    </PopoverTrigger>
                    <PopoverContent className="w-48 p-2" align="center">
                      <div className="space-y-0.5">
                        {availableCurrencies.map((currency) => (
                          <button
                            key={currency.code}
                            data-testid={`button-add-${currency.code}`}
                            className="flex items-center gap-2 w-full px-3 py-2 rounded-md text-sm text-foreground transition-colors cursor-pointer hover-elevate"
                            onClick={() => handleAdd(currency.code)}
                          >
                            <span className="text-lg">{currency.flag}</span>
                            <span className="font-medium">{currency.code}</span>
                            <span className="text-muted-foreground text-xs ml-auto">
                              {currency.name}
                            </span>
                          </button>
                        ))}
                      </div>
                    </PopoverContent>
                  </Popover>
                  <div className="mt-2 text-center min-w-[80px]">
                    <span className="text-[10px] text-muted-foreground">Add currency</span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {isLoading && (
            <div className="flex items-center justify-center gap-2 mt-8">
              <RefreshCw className="w-3.5 h-3.5 text-muted-foreground animate-spin" />
              <span className="text-xs text-muted-foreground">Loading exchange rates...</span>
            </div>
          )}

          {error && (
            <div className="flex items-center justify-center mt-8">
              <div className="bg-destructive/10 text-destructive text-xs px-4 py-2 rounded-md" data-testid="text-error">
                Failed to load exchange rates. Please try again later.
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

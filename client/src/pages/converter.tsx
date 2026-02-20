import { useState, useCallback, useRef, useEffect, useMemo } from "react";
import type { CurrencyCode, ExchangeRates } from "@shared/schema";
import { getCurrencyInfo, formatAmount } from "@/lib/currencies";
import { useQuery } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { Skeleton } from "@/components/ui/skeleton";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeftRight, RefreshCw, Moon, Sun, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/components/theme-provider";

interface ConverterProps {
  initialMain: CurrencyCode;
  initialSecondaries: CurrencyCode[];
  onReset: () => void;
}

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function getTodayParts() {
  const now = new Date();
  return {
    day: now.getDate(),
    month: now.getMonth(),
    year: now.getFullYear(),
  };
}

function getDaysInMonth(month: number, year: number): number {
  return new Date(year, month + 1, 0).getDate();
}

function formatDateParam(day: number, month: number, year: number): string {
  const m = String(month + 1).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  return `${year}-${m}-${d}`;
}

function isToday(day: number, month: number, year: number): boolean {
  const t = getTodayParts();
  return day === t.day && month === t.month && year === t.year;
}

export default function Converter({ initialMain, initialSecondaries, onReset }: ConverterProps) {
  const [mainCurrency, setMainCurrency] = useState<CurrencyCode>(initialMain);
  const [secondaries, setSecondaries] = useState<CurrencyCode[]>([...initialSecondaries].sort());
  const [amount, setAmount] = useState<string>("1");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const inputRef = useRef<HTMLInputElement>(null);

  const today = getTodayParts();
  const [selectedDay, setSelectedDay] = useState(today.day);
  const [selectedMonth, setSelectedMonth] = useState(today.month);
  const [selectedYear, setSelectedYear] = useState(today.year);

  const selectedDateStr = formatDateParam(selectedDay, selectedMonth, selectedYear);
  const viewingToday = isToday(selectedDay, selectedMonth, selectedYear);

  const daysInSelectedMonth = getDaysInMonth(selectedMonth, selectedYear);
  useEffect(() => {
    if (selectedDay > daysInSelectedMonth) {
      setSelectedDay(daysInSelectedMonth);
    }
  }, [selectedMonth, selectedYear, daysInSelectedMonth, selectedDay]);

  const yearOptions = useMemo(() => {
    const years: number[] = [];
    for (let y = today.year; y >= 2000; y--) {
      years.push(y);
    }
    return years;
  }, [today.year]);

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, []);

  const queryKeyDate = viewingToday ? undefined : selectedDateStr;
  const { data: rates, isLoading, error } = useQuery<ExchangeRates>({
    queryKey: ["/api/rates", mainCurrency, queryKeyDate],
    queryFn: async () => {
      const url = viewingToday
        ? `/api/rates/${mainCurrency}`
        : `/api/rates/${mainCurrency}?date=${selectedDateStr}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch rates");
      return res.json();
    },
    staleTime: 0,
    refetchOnMount: "always",
  });

  const rawAmount = amount.replace(/,/g, "");
  const parsedAmount = parseFloat(rawAmount) || 0;

  const getConvertedAmount = useCallback(
    (targetCode: CurrencyCode): number => {
      if (!rates || !rates.rates[targetCode]) return 0;
      return parsedAmount * rates.rates[targetCode];
    },
    [rates, parsedAmount]
  );

  function formatInputValue(raw: string): string {
    const parts = raw.split(".");
    const intPart = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    if (parts.length === 2) {
      return `${intPart}.${parts[1]}`;
    }
    return intPart;
  }

  const handleAmountChange = (value: string) => {
    const cleaned = value.replace(/[^0-9.]/g, "");
    const parts = cleaned.split(".");
    if (parts.length > 2) return;
    if (parts[1] && parts[1].length > 2) return;

    const numVal = parseFloat(cleaned);
    if (numVal > 10_000_000_000_000) return;

    setAmount(formatInputValue(cleaned));
  };

  const handleSwap = (secondaryCode: CurrencyCode) => {
    const convertedAmount = getConvertedAmount(secondaryCode);
    const oldMain = mainCurrency;

    setMainCurrency(secondaryCode);
    setSecondaries((prev) => {
      const updated = prev.filter((c) => c !== secondaryCode);
      updated.push(oldMain);
      return updated.sort();
    });

    if (convertedAmount > 0) {
      const formatted = convertedAmount.toFixed(2);
      setAmount(formatInputValue(formatted));
    }
  };

  const handleRefreshRates = async () => {
    setIsRefreshing(true);
    try {
      const url = viewingToday
        ? `/api/rates/${mainCurrency}?refresh=true`
        : `/api/rates/${mainCurrency}?date=${selectedDateStr}`;
      const res = await fetch(url);
      if (res.ok) {
        const freshRates = await res.json();
        queryClient.setQueryData(["/api/rates", mainCurrency, queryKeyDate], freshRates);
      }
    } finally {
      setIsRefreshing(false);
    }
  };

  function formatLastUpdated(dateStr: string): string {
    try {
      const d = new Date(dateStr);
      const options: Intl.DateTimeFormatOptions = {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "GMT",
        hour12: true,
      };
      const formatted = d.toLocaleString("en-US", options) + " GMT";
      return formatted;
    } catch {
      return dateStr;
    }
  }

  const mainInfo = getCurrencyInfo(mainCurrency);

  const todayDate = new Date();
  const isFutureDate = new Date(selectedYear, selectedMonth, selectedDay) > todayDate;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="border-b border-border/50 px-6 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-2">
          <button
            data-testid="button-back-splash"
            className="cursor-pointer"
            onClick={onReset}
          >
            <h1 className="text-lg font-semibold tracking-tight text-foreground" data-testid="text-converter-title">
              Currency Converter
            </h1>
          </button>
          <div className="flex items-center gap-2">
            <Button
              size="icon"
              variant="ghost"
              onClick={toggleTheme}
              data-testid="button-theme-toggle"
            >
              {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </Button>
            {rates && (
              <div className="flex items-center gap-1.5">
                <button
                  data-testid="button-refresh-rates"
                  className="cursor-pointer text-muted-foreground transition-colors"
                  onClick={handleRefreshRates}
                  disabled={isRefreshing}
                  title="Refresh rates"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
                </button>
                <span className="text-[11px] text-muted-foreground" data-testid="text-last-updated">
                  Rates updated: {formatLastUpdated(rates.lastUpdated)}
                </span>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center px-4 pt-12 pb-8">
        <div className="w-full max-w-4xl">
          <div className="flex flex-col items-center mb-12">
            <div
              className="w-24 h-24 rounded-full border-2 border-primary bg-background flex flex-col items-center justify-center"
              data-testid="bubble-main"
            >
              <span className="text-3xl leading-none mb-1">{mainInfo.flag}</span>
              <span className="text-xs font-bold text-foreground tracking-wider">
                {mainCurrency}
              </span>
            </div>
            <span className="text-[10px] text-muted-foreground mt-2 font-medium mb-3">
              {mainInfo.name}
            </span>

            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm font-medium">
                {mainInfo.symbol}
              </span>
              <input
                ref={inputRef}
                data-testid="input-amount"
                type="text"
                inputMode="decimal"
                value={amount}
                onChange={(e) => handleAmountChange(e.target.value)}
                onFocus={(e) => e.target.select()}
                className="w-52 h-12 pl-10 pr-4 rounded-md border border-border bg-background text-foreground text-lg font-medium focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all text-center"
                placeholder="0.00"
              />
            </div>

            <div className="flex items-center gap-3 mt-5">
              <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
              <div className="flex items-center gap-1.5">
                <select
                  data-testid="select-day"
                  value={selectedDay}
                  onChange={(e) => setSelectedDay(parseInt(e.target.value))}
                  className="bg-background border border-border rounded-md px-2 py-1.5 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary cursor-pointer appearance-none text-center min-w-[48px]"
                >
                  {Array.from({ length: daysInSelectedMonth }, (_, i) => i + 1).map((d) => (
                    <option key={d} value={d}>{String(d).padStart(2, "0")}</option>
                  ))}
                </select>
                <select
                  data-testid="select-month"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
                  className="bg-background border border-border rounded-md px-2 py-1.5 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary cursor-pointer appearance-none text-center min-w-[52px]"
                >
                  {MONTHS.map((m, i) => (
                    <option key={i} value={i}>{m}</option>
                  ))}
                </select>
                <select
                  data-testid="select-year"
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                  className="bg-background border border-border rounded-md px-2 py-1.5 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary cursor-pointer appearance-none text-center min-w-[60px]"
                >
                  {yearOptions.map((y) => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </div>
              {!viewingToday && (
                <button
                  data-testid="button-reset-date"
                  className="text-[10px] text-primary font-medium cursor-pointer hover:underline"
                  onClick={() => {
                    const t = getTodayParts();
                    setSelectedDay(t.day);
                    setSelectedMonth(t.month);
                    setSelectedYear(t.year);
                  }}
                >
                  Today
                </button>
              )}
            </div>
            {isFutureDate && (
              <p className="text-[10px] text-destructive mt-2">
                Future dates are not available
              </p>
            )}
          </div>

          <div className="flex items-center justify-center mb-6">
            <div className="flex items-center gap-2">
              <ArrowLeftRight className="w-3.5 h-3.5 text-muted-foreground" />
              <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
                {viewingToday ? "Converted to" : `Rates on ${selectedDateStr}`}
              </span>
            </div>
          </div>

          <div className="flex justify-center gap-6 overflow-x-auto pb-2">
            <AnimatePresence mode="popLayout">
              {secondaries.map((code) => {
                const info = getCurrencyInfo(code);
                const converted = getConvertedAmount(code);
                const hasRate = rates?.rates[code] !== undefined;
                return (
                  <motion.div
                    key={code}
                    layout
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    transition={{ duration: 0.25 }}
                    className="flex flex-col items-center"
                  >
                    <button
                      data-testid={`bubble-secondary-${code}`}
                      className="w-24 h-24 rounded-full border-2 border-border bg-background flex flex-col items-center justify-center cursor-pointer transition-all duration-200 hover-elevate active-elevate-2"
                      onClick={() => handleSwap(code)}
                      title={`Make ${code} the main currency`}
                    >
                      <span className="text-3xl leading-none mb-1">{info.flag}</span>
                      <span className="text-xs font-bold text-foreground tracking-wider">
                        {code}
                      </span>
                    </button>

                    <div className="mt-2 text-center min-w-[90px]">
                      {isLoading ? (
                        <Skeleton className="h-4 w-16 mx-auto" />
                      ) : error || isFutureDate ? (
                        <span className="text-[11px] text-destructive">
                          {isFutureDate ? "—" : "Error"}
                        </span>
                      ) : !hasRate ? (
                        <span className="text-[11px] text-muted-foreground">N/A</span>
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
            </AnimatePresence>
          </div>

          {isLoading && (
            <div className="flex items-center justify-center gap-2 mt-8">
              <RefreshCw className="w-3.5 h-3.5 text-muted-foreground animate-spin" />
              <span className="text-xs text-muted-foreground">Loading exchange rates...</span>
            </div>
          )}

          {error && !isFutureDate && (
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

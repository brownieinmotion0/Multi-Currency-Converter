import { useState } from "react";
import type { CurrencyCode } from "@shared/schema";
import { CURRENCIES, getCurrencyInfo } from "@/lib/currencies";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { motion, AnimatePresence } from "framer-motion";

interface SplashScreenProps {
  onComplete: (main: CurrencyCode, secondaries: CurrencyCode[]) => void;
}

export default function SplashScreen({ onComplete }: SplashScreenProps) {
  const [mainCurrency, setMainCurrency] = useState<CurrencyCode | null>(null);
  const [selectedSecondaries, setSelectedSecondaries] = useState<CurrencyCode[]>([]);
  const [showError, setShowError] = useState(false);
  const [mainPopoverOpen, setMainPopoverOpen] = useState(false);

  const availableForSecondary = CURRENCIES.filter(
    (c) => c.code !== mainCurrency
  );

  const toggleSecondary = (code: CurrencyCode) => {
    setShowError(false);
    setSelectedSecondaries((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  const handleGetStarted = () => {
    if (!mainCurrency) return;
    if (selectedSecondaries.length === 0) {
      setShowError(true);
      setTimeout(() => setShowError(false), 800);
      return;
    }
    onComplete(mainCurrency, selectedSecondaries);
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-xl"
      >
        <div className="text-center mb-10">
          <h1 className="text-3xl font-semibold tracking-tight text-foreground mb-2" data-testid="text-title">
            Currency Converter
          </h1>
          <p className="text-muted-foreground text-sm">
            Select your primary currency and choose which currencies to compare
          </p>
        </div>

        <div className="mb-10">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-4 text-center">
            Primary Currency
          </p>
          <div className="flex justify-center">
            <Popover open={mainPopoverOpen} onOpenChange={setMainPopoverOpen}>
              <PopoverTrigger asChild>
                <button
                  data-testid="button-select-primary"
                  className={`w-20 h-20 rounded-full border-2 flex flex-col items-center justify-center transition-all duration-200 cursor-pointer ${
                    mainCurrency
                      ? "border-primary bg-background"
                      : "border-dashed border-muted-foreground/30 bg-muted/30"
                  }`}
                >
                  {mainCurrency ? (
                    <>
                      <span className="text-2xl leading-none mb-0.5">
                        {getCurrencyInfo(mainCurrency).flag}
                      </span>
                      <span className="text-[10px] font-semibold text-foreground tracking-wide">
                        {mainCurrency}
                      </span>
                    </>
                  ) : (
                    <span className="text-muted-foreground/50 text-xl">+</span>
                  )}
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-56 p-2" align="center">
                <div className="grid grid-cols-2 gap-1">
                  {CURRENCIES.map((currency) => (
                    <button
                      key={currency.code}
                      data-testid={`button-primary-${currency.code}`}
                      className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm transition-colors cursor-pointer ${
                        mainCurrency === currency.code
                          ? "bg-primary/10 text-primary font-medium"
                          : "text-foreground hover-elevate"
                      }`}
                      onClick={() => {
                        setMainCurrency(currency.code);
                        setSelectedSecondaries((prev) =>
                          prev.filter((c) => c !== currency.code)
                        );
                        setMainPopoverOpen(false);
                      }}
                    >
                      <span className="text-lg">{currency.flag}</span>
                      <span>{currency.code}</span>
                    </button>
                  ))}
                </div>
              </PopoverContent>
            </Popover>
          </div>
        </div>

        <AnimatePresence>
          {mainCurrency && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-4 text-center">
                Secondary Currencies
              </p>
              <div className="flex justify-center gap-3 mb-10 overflow-x-auto pb-2">
                {availableForSecondary.map((currency) => {
                  const isSelected = selectedSecondaries.includes(currency.code);
                  return (
                    <motion.button
                      key={currency.code}
                      data-testid={`button-secondary-${currency.code}`}
                      animate={
                        showError && !isSelected
                          ? {
                              x: [0, -4, 4, -4, 4, 0],
                              transition: { duration: 0.4 },
                            }
                          : {}
                      }
                      className={`w-16 h-16 flex-shrink-0 rounded-full border-2 flex flex-col items-center justify-center transition-all duration-200 cursor-pointer ${
                        isSelected
                          ? "border-primary bg-primary/5"
                          : showError
                            ? "border-destructive/50 bg-destructive/5"
                            : "border-border bg-background"
                      }`}
                      onClick={() => toggleSecondary(currency.code)}
                    >
                      <span className="text-xl leading-none mb-0.5">
                        {currency.flag}
                      </span>
                      <span className="text-[9px] font-semibold text-foreground tracking-wide">
                        {currency.code}
                      </span>
                    </motion.button>
                  );
                })}
              </div>

              <div className="flex justify-center">
                <Button
                  data-testid="button-get-started"
                  size="lg"
                  className="px-10"
                  onClick={handleGetStarted}
                  disabled={!mainCurrency}
                >
                  Get Started
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

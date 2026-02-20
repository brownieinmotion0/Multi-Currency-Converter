import type { CurrencyCode } from "@shared/schema";
import { CURRENCIES } from "@/lib/currencies";
import { motion } from "framer-motion";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/components/theme-provider";

interface SplashScreenProps {
  onComplete: (main: CurrencyCode, secondaries: CurrencyCode[]) => void;
}

export default function SplashScreen({ onComplete }: SplashScreenProps) {
  const { theme, toggleTheme } = useTheme();

  const handleSelect = (code: CurrencyCode) => {
    const secondaries = CURRENCIES
      .filter((c) => c.code !== code)
      .map((c) => c.code);
    onComplete(code, secondaries);
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 relative">
      <div className="absolute top-4 right-4">
        <Button
          size="icon"
          variant="ghost"
          onClick={toggleTheme}
          data-testid="button-theme-toggle-splash"
        >
          {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </Button>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-sm"
      >
        <div className="text-center mb-10">
          <h1 className="text-3xl font-semibold tracking-tight text-foreground mb-2" data-testid="text-title">
            Currency Converter
          </h1>
          <p className="text-muted-foreground text-sm">
            Select your primary currency
          </p>
        </div>

        <div className="grid grid-cols-4 gap-4 mx-auto">
          {CURRENCIES.map((currency) => (
            <motion.button
              key={currency.code}
              data-testid={`button-primary-${currency.code}`}
              whileTap={{ scale: 0.95 }}
              className="flex flex-col items-center justify-center cursor-pointer group"
              onClick={() => handleSelect(currency.code)}
            >
              <div className="w-20 h-20 rounded-full border-2 border-border bg-background flex flex-col items-center justify-center transition-all duration-200 hover-elevate active-elevate-2 group-hover:border-primary">
                <span className="text-2xl leading-none mb-1">{currency.flag}</span>
                <span className="text-[10px] font-bold text-foreground tracking-wider">
                  {currency.code}
                </span>
              </div>
              <span className="text-[10px] text-muted-foreground mt-1.5 font-medium">
                {currency.name}
              </span>
            </motion.button>
          ))}
        </div>
      </motion.div>
    </div>
  );
}

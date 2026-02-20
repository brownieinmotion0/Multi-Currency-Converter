import { useState, useEffect } from "react";
import type { CurrencyCode } from "@shared/schema";
import { CURRENCIES, getCurrencyInfo } from "@/lib/currencies";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { motion, AnimatePresence } from "framer-motion";
import { Star, X } from "lucide-react";

interface FavoriteCombo {
  id: string;
  main: CurrencyCode;
  secondaries: CurrencyCode[];
}

const FAVORITES_KEY = "currency-converter-favorites";

function loadFavorites(): FavoriteCombo[] {
  try {
    const stored = localStorage.getItem(FAVORITES_KEY);
    if (stored) return JSON.parse(stored);
  } catch {}
  return [];
}

function saveFavorites(favs: FavoriteCombo[]) {
  localStorage.setItem(FAVORITES_KEY, JSON.stringify(favs));
}

interface SplashScreenProps {
  onComplete: (main: CurrencyCode, secondaries: CurrencyCode[]) => void;
}

export default function SplashScreen({ onComplete }: SplashScreenProps) {
  const [mainCurrency, setMainCurrency] = useState<CurrencyCode | null>(null);
  const [selectedSecondaries, setSelectedSecondaries] = useState<CurrencyCode[]>([]);
  const [showError, setShowError] = useState(false);
  const [mainPopoverOpen, setMainPopoverOpen] = useState(false);
  const [favorites, setFavorites] = useState<FavoriteCombo[]>(loadFavorites);

  useEffect(() => {
    saveFavorites(favorites);
  }, [favorites]);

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

  const handleSaveFavorite = () => {
    if (!mainCurrency || selectedSecondaries.length === 0) return;
    if (favorites.length >= 5) return;

    const isDuplicate = favorites.some(
      (f) =>
        f.main === mainCurrency &&
        f.secondaries.length === selectedSecondaries.length &&
        f.secondaries.every((s) => selectedSecondaries.includes(s))
    );
    if (isDuplicate) return;

    const newFav: FavoriteCombo = {
      id: Date.now().toString(),
      main: mainCurrency,
      secondaries: [...selectedSecondaries],
    };
    setFavorites((prev) => [...prev, newFav]);
  };

  const handleDeleteFavorite = (id: string) => {
    setFavorites((prev) => prev.filter((f) => f.id !== id));
  };

  const handleLoadFavorite = (fav: FavoriteCombo) => {
    onComplete(fav.main, fav.secondaries);
  };

  const canSaveFavorite =
    mainCurrency &&
    selectedSecondaries.length > 0 &&
    favorites.length < 5 &&
    !favorites.some(
      (f) =>
        f.main === mainCurrency &&
        f.secondaries.length === selectedSecondaries.length &&
        f.secondaries.every((s) => selectedSecondaries.includes(s))
    );

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-2xl"
      >
        <div className="text-center mb-10">
          <h1 className="text-3xl font-semibold tracking-tight text-foreground mb-2" data-testid="text-title">
            Currency Converter
          </h1>
          <p className="text-muted-foreground text-sm">
            Select your primary currency and choose which currencies to compare
          </p>
        </div>

        {favorites.length > 0 && (
          <div className="mb-10">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-4 text-center">
              Favorites
            </p>
            <div className="flex flex-col gap-2 items-center">
              {favorites.map((fav) => (
                <div
                  key={fav.id}
                  className="flex items-center gap-3 px-4 py-2.5 rounded-md border border-border bg-background w-full max-w-md"
                >
                  <button
                    data-testid={`button-fav-load-${fav.id}`}
                    className="flex items-center gap-2 flex-1 cursor-pointer text-left"
                    onClick={() => handleLoadFavorite(fav)}
                  >
                    <span className="text-lg">{getCurrencyInfo(fav.main).flag}</span>
                    <span className="text-sm font-semibold text-foreground">{fav.main}</span>
                    <span className="text-muted-foreground text-xs mx-1">&rarr;</span>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {fav.secondaries.map((s) => (
                        <span key={s} className="flex items-center gap-0.5 text-xs text-muted-foreground">
                          <span className="text-sm">{getCurrencyInfo(s).flag}</span>
                          <span>{s}</span>
                        </span>
                      ))}
                    </div>
                  </button>
                  <button
                    data-testid={`button-fav-delete-${fav.id}`}
                    className="w-6 h-6 flex items-center justify-center rounded-full text-muted-foreground cursor-pointer transition-colors hover-elevate"
                    onClick={() => handleDeleteFavorite(fav.id)}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mb-10">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-4 text-center">
            Primary Currency
          </p>
          <div className="flex justify-center">
            <Popover open={mainPopoverOpen} onOpenChange={setMainPopoverOpen}>
              <PopoverTrigger asChild>
                <button
                  data-testid="button-select-primary"
                  className={`w-24 h-24 rounded-full border-2 flex flex-col items-center justify-center transition-all duration-200 cursor-pointer ${
                    mainCurrency
                      ? "border-primary bg-background"
                      : "border-dashed border-muted-foreground/30 bg-muted/30"
                  }`}
                >
                  {mainCurrency ? (
                    <>
                      <span className="text-3xl leading-none mb-1">
                        {getCurrencyInfo(mainCurrency).flag}
                      </span>
                      <span className="text-xs font-bold text-foreground tracking-wider">
                        {mainCurrency}
                      </span>
                    </>
                  ) : (
                    <span className="text-muted-foreground/50 text-2xl">+</span>
                  )}
                </button>
              </PopoverTrigger>
              <PopoverContent
                className="w-auto p-4 backdrop-blur-xl bg-background/70 border-border/50"
                align="center"
              >
                <div className="flex flex-wrap justify-center gap-3">
                  {CURRENCIES.map((currency) => (
                    <button
                      key={currency.code}
                      data-testid={`button-primary-${currency.code}`}
                      className={`w-16 h-16 rounded-full border-2 flex flex-col items-center justify-center transition-all duration-200 cursor-pointer ${
                        mainCurrency === currency.code
                          ? "border-primary bg-primary/10"
                          : "border-border/50 bg-background/50 hover-elevate"
                      }`}
                      onClick={() => {
                        setMainCurrency(currency.code);
                        setSelectedSecondaries((prev) =>
                          prev.filter((c) => c !== currency.code)
                        );
                        setMainPopoverOpen(false);
                      }}
                    >
                      <span className="text-xl leading-none mb-0.5">{currency.flag}</span>
                      <span className="text-[9px] font-semibold text-foreground tracking-wide">
                        {currency.code}
                      </span>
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
              <div className="flex justify-center gap-3 mb-8 overflow-x-auto pb-2">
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

              <div className="flex justify-center gap-3">
                <Button
                  data-testid="button-get-started"
                  size="lg"
                  className="px-10"
                  onClick={handleGetStarted}
                  disabled={!mainCurrency}
                >
                  Get Started
                </Button>
                {canSaveFavorite && (
                  <Button
                    data-testid="button-save-favorite"
                    size="lg"
                    variant="outline"
                    onClick={handleSaveFavorite}
                  >
                    <Star className="w-4 h-4 mr-1.5" />
                    Save Favorite
                  </Button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

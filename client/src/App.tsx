import { useState } from "react";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";
import SplashScreen from "@/pages/splash-screen";
import Converter from "@/pages/converter";
import type { CurrencyCode } from "@shared/schema";

function App() {
  const [setup, setSetup] = useState<{
    main: CurrencyCode;
    secondaries: CurrencyCode[];
  } | null>(null);

  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster />
          {setup ? (
            <Converter
              initialMain={setup.main}
              initialSecondaries={setup.secondaries}
              onReset={() => setSetup(null)}
            />
          ) : (
            <SplashScreen
              onComplete={(main, secondaries) =>
                setSetup({ main, secondaries })
              }
            />
          )}
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;

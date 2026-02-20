import { useState } from "react";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import SplashScreen from "@/pages/splash-screen";
import Converter from "@/pages/converter";
import type { CurrencyCode } from "@shared/schema";

function App() {
  const [setup, setSetup] = useState<{
    main: CurrencyCode;
    secondaries: CurrencyCode[];
  } | null>(null);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        {setup ? (
          <Converter
            initialMain={setup.main}
            initialSecondaries={setup.secondaries}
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
  );
}

export default App;

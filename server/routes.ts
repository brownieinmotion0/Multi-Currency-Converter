import type { Express } from "express";
import { createServer, type Server } from "http";

interface CachedRates {
  base: string;
  rates: Record<string, number>;
  lastUpdated: string;
  fetchedAt: number;
}

const ratesCache: Map<string, CachedRates> = new Map();

const SUPPORTED_CURRENCIES = ["USD", "GBP", "EUR", "JPY", "CAD", "AED", "SGD", "PKR"];

const refreshCounts: Map<string, number> = new Map();
const MAX_REFRESHES = 3;

async function fetchRatesFromAPI(base: string): Promise<CachedRates> {
  const apiKey = process.env.EXCHANGERATE_API_KEY;
  if (!apiKey) {
    throw new Error("EXCHANGERATE_API_KEY is not configured");
  }

  const response = await fetch(`https://v6.exchangerate-api.com/v6/${apiKey}/latest/${base}`);
  if (!response.ok) {
    throw new Error(`Failed to fetch exchange rates: ${response.statusText}`);
  }

  const data = await response.json();

  if (data.result !== "success") {
    throw new Error(`API error: ${data["error-type"] || "unknown"}`);
  }

  const filteredRates: Record<string, number> = {};
  for (const code of SUPPORTED_CURRENCIES) {
    if (data.conversion_rates[code] !== undefined) {
      filteredRates[code] = data.conversion_rates[code];
    }
  }

  const result: CachedRates = {
    base,
    rates: filteredRates,
    lastUpdated: new Date().toISOString(),
    fetchedAt: Date.now(),
  };

  ratesCache.set(base, result);
  return result;
}

async function fetchAllBaseRates(): Promise<void> {
  console.log(`[${new Date().toISOString()}] Auto-fetching rates for all base currencies...`);
  for (const base of SUPPORTED_CURRENCIES) {
    try {
      await fetchRatesFromAPI(base);
      console.log(`  Fetched rates for ${base}`);
    } catch (err: any) {
      console.error(`  Failed to fetch rates for ${base}: ${err.message}`);
    }
  }
  refreshCounts.clear();
  console.log(`[${new Date().toISOString()}] Auto-fetch complete. Refresh counts reset.`);
}

function scheduleMidnightGMT(): void {
  const now = new Date();
  const nextMidnight = new Date(Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() + 1,
    0, 0, 0, 0
  ));
  const msUntilMidnight = nextMidnight.getTime() - now.getTime();

  console.log(`Next auto-fetch scheduled at ${nextMidnight.toISOString()} (in ${Math.round(msUntilMidnight / 60000)} minutes)`);

  setTimeout(async () => {
    await fetchAllBaseRates();
    setInterval(fetchAllBaseRates, 24 * 60 * 60 * 1000);
  }, msUntilMidnight);
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  fetchAllBaseRates().catch((err) => console.error("Initial rate fetch failed:", err));
  scheduleMidnightGMT();

  app.get("/api/rates/:base", async (req, res) => {
    try {
      const base = req.params.base.toUpperCase();

      if (!SUPPORTED_CURRENCIES.includes(base)) {
        return res.status(400).json({ message: `Unsupported currency: ${base}` });
      }

      const forceRefresh = req.query.refresh === "true";

      if (forceRefresh) {
        const sessionId = req.query.sessionId as string || "default";
        const countKey = `${sessionId}:${base}`;
        const currentCount = refreshCounts.get(countKey) || 0;

        if (currentCount >= MAX_REFRESHES) {
          return res.status(429).json({
            message: "Refresh limit reached. Rates will auto-update at 12:00 AM GMT.",
            refreshesRemaining: 0,
          });
        }

        try {
          const rates = await fetchRatesFromAPI(base);
          refreshCounts.set(countKey, currentCount + 1);
          return res.json({
            ...rates,
            refreshesRemaining: MAX_REFRESHES - (currentCount + 1),
          });
        } catch (error: any) {
          const cached = ratesCache.get(base);
          if (cached) return res.json({ ...cached, refreshesRemaining: MAX_REFRESHES - currentCount });
          throw error;
        }
      }

      const cached = ratesCache.get(base);
      if (cached) {
        return res.json(cached);
      }

      try {
        const rates = await fetchRatesFromAPI(base);
        return res.json(rates);
      } catch (err: any) {
        return res.status(503).json({ message: "Rates are still loading. Please try again in a moment." });
      }
    } catch (error: any) {
      console.error("Error fetching rates:", error.message);
      return res.status(500).json({ message: "Failed to fetch exchange rates" });
    }
  });

  return httpServer;
}

import type { Express } from "express";
import { createServer, type Server } from "http";

interface CachedRates {
  base: string;
  rates: Record<string, number>;
  lastUpdated: string;
  fetchedAt: number;
}

const ratesCache: Map<string, CachedRates> = new Map();

const CACHE_TTL_MS = 5 * 60 * 1000;

function isCacheValid(cached: CachedRates | undefined): boolean {
  if (!cached) return false;
  return Date.now() - cached.fetchedAt < CACHE_TTL_MS;
}

const SUPPORTED_CURRENCIES = ["USD", "GBP", "EUR", "JPY", "CAD", "AED", "SGD", "PKR"];

async function fetchFromApyHub(base: string): Promise<Record<string, number> | null> {
  const apiKey = process.env.APYHUB_API_KEY;
  if (!apiKey) return null;

  const targets = SUPPORTED_CURRENCIES.filter((c) => c !== base).map((c) => c.toLowerCase());

  try {
    const response = await fetch("https://api.apyhub.com/data/convert/currency/multiple", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apy-token": apiKey,
      },
      body: JSON.stringify({
        source: base.toLowerCase(),
        targets,
      }),
    });

    if (!response.ok) {
      console.log(`ApyHub returned ${response.status}: ${response.statusText}`);
      return null;
    }

    const data = await response.json();
    const rates: Record<string, number> = {};
    rates[base] = 1;

    const prefix = base.toLowerCase() + "_";
    for (const [key, value] of Object.entries(data)) {
      if (key.startsWith(prefix) && typeof value === "number") {
        const targetCode = key.slice(prefix.length).toUpperCase();
        if (SUPPORTED_CURRENCIES.includes(targetCode)) {
          rates[targetCode] = value;
        }
      }
    }

    return rates;
  } catch (err: any) {
    console.log(`ApyHub error: ${err.message}`);
    return null;
  }
}

async function fetchFromFallback(base: string): Promise<Record<string, number> | null> {
  try {
    const response = await fetch(`https://open.er-api.com/v6/latest/${base}`);
    if (!response.ok) return null;

    const data = await response.json();
    const rates: Record<string, number> = {};
    for (const code of SUPPORTED_CURRENCIES) {
      if (data.rates[code] !== undefined) {
        rates[code] = data.rates[code];
      }
    }
    return rates;
  } catch (err: any) {
    console.log(`Fallback API error: ${err.message}`);
    return null;
  }
}

async function fetchLatestRates(base: string, forceRefresh: boolean = false): Promise<CachedRates> {
  const cacheKey = `latest:${base}`;
  const cached = ratesCache.get(cacheKey);
  if (cached && !forceRefresh && isCacheValid(cached)) {
    return cached;
  }

  let rates = await fetchFromApyHub(base);

  if (!rates) {
    rates = await fetchFromFallback(base);
  }

  if (!rates) {
    if (cached) return cached;
    throw new Error("All exchange rate APIs unavailable");
  }

  const result: CachedRates = {
    base,
    rates,
    lastUpdated: new Date().toISOString(),
    fetchedAt: Date.now(),
  };

  ratesCache.set(cacheKey, result);
  return result;
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  app.get("/api/rates/:base", async (req, res) => {
    try {
      const base = req.params.base.toUpperCase();

      if (!SUPPORTED_CURRENCIES.includes(base)) {
        return res.status(400).json({ message: `Unsupported currency: ${base}` });
      }

      const forceRefresh = req.query.refresh === "true";
      const rates = await fetchLatestRates(base, forceRefresh);
      return res.json(rates);
    } catch (error: any) {
      console.error("Error fetching rates:", error.message);
      return res.status(500).json({ message: "Failed to fetch exchange rates" });
    }
  });

  return httpServer;
}

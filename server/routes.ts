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

async function fetchLatestRates(base: string, forceRefresh: boolean = false): Promise<CachedRates> {
  const cacheKey = `latest:${base}`;
  const cached = ratesCache.get(cacheKey);
  if (cached && !forceRefresh && isCacheValid(cached)) {
    return cached;
  }

  const response = await fetch(`https://open.er-api.com/v6/latest/${base}`);
  if (!response.ok) {
    if (cached) return cached;
    throw new Error(`Failed to fetch exchange rates: ${response.statusText}`);
  }

  const data = await response.json();

  const supportedCurrencies = ["USD", "GBP", "EUR", "JPY", "CAD", "AED", "SGD", "PKR"];
  const filteredRates: Record<string, number> = {};
  for (const code of supportedCurrencies) {
    if (data.rates[code] !== undefined) {
      filteredRates[code] = data.rates[code];
    }
  }

  const result: CachedRates = {
    base,
    rates: filteredRates,
    lastUpdated: new Date().toISOString(),
    fetchedAt: Date.now(),
  };

  ratesCache.set(cacheKey, result);
  return result;
}

const FRANKFURTER_SUPPORTED = ["USD", "GBP", "EUR", "JPY", "CAD", "SGD"];

async function fetchHistoricalRates(base: string, date: string): Promise<CachedRates> {
  const cacheKey = `historical:${base}:${date}`;
  const cached = ratesCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const frankfurterBase = FRANKFURTER_SUPPORTED.includes(base) ? base : "USD";
  const url = `https://api.frankfurter.app/${date}?from=${frankfurterBase}`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch historical rates for ${date}: ${response.statusText}`);
  }

  const data = await response.json();

  const filteredRates: Record<string, number> = {};

  if (data.rates) {
    for (const code of FRANKFURTER_SUPPORTED) {
      if (data.rates[code] !== undefined) {
        filteredRates[code] = data.rates[code];
      }
    }
  }

  filteredRates[frankfurterBase] = 1;

  if (frankfurterBase !== base) {
    const result: CachedRates = {
      base,
      rates: {},
      lastUpdated: `${date}T00:00:00.000Z`,
      fetchedAt: Date.now(),
    };
    ratesCache.set(cacheKey, result);
    return result;
  }

  const result: CachedRates = {
    base,
    rates: filteredRates,
    lastUpdated: `${date}T00:00:00.000Z`,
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
      const supported = ["USD", "GBP", "EUR", "JPY", "CAD", "AED", "SGD", "PKR"];

      if (!supported.includes(base)) {
        return res.status(400).json({ message: `Unsupported currency: ${base}` });
      }

      const forceRefresh = req.query.refresh === "true";
      const date = req.query.date as string | undefined;

      if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
        const today = new Date().toISOString().split("T")[0];
        if (date === today) {
          const rates = await fetchLatestRates(base, true);
          return res.json(rates);
        }
        const rates = await fetchHistoricalRates(base, date);
        return res.json(rates);
      }

      const rates = await fetchLatestRates(base, forceRefresh);
      return res.json(rates);
    } catch (error: any) {
      console.error("Error fetching rates:", error.message);
      return res.status(500).json({ message: "Failed to fetch exchange rates" });
    }
  });

  return httpServer;
}

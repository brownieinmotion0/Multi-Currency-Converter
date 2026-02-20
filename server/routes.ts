import type { Express } from "express";
import { createServer, type Server } from "http";

interface CachedRates {
  base: string;
  rates: Record<string, number>;
  lastUpdated: string;
  fetchedAt: number;
}

const ratesCache: Map<string, CachedRates> = new Map();

function shouldRefreshCache(cached: CachedRates | undefined): boolean {
  if (!cached) return true;

  const now = new Date();
  const fetchedAt = new Date(cached.fetchedAt);

  const today1AM = new Date(now);
  today1AM.setHours(1, 0, 0, 0);

  if (now >= today1AM && fetchedAt < today1AM) {
    return true;
  }

  const hoursSinceFetch = (now.getTime() - cached.fetchedAt) / (1000 * 60 * 60);
  if (hoursSinceFetch > 24) {
    return true;
  }

  return false;
}

async function fetchRates(base: string, forceRefresh: boolean = false): Promise<CachedRates> {
  const cached = ratesCache.get(base);
  if (cached && !forceRefresh && !shouldRefreshCache(cached)) {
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
    lastUpdated: data.time_last_update_utc || new Date().toISOString(),
    fetchedAt: Date.now(),
  };

  ratesCache.set(base, result);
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
      const rates = await fetchRates(base, forceRefresh);
      return res.json(rates);
    } catch (error: any) {
      console.error("Error fetching rates:", error.message);
      return res.status(500).json({ message: "Failed to fetch exchange rates" });
    }
  });

  return httpServer;
}

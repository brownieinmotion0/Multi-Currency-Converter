# Currency Converter App

## Overview
A multi-currency converter app that allows users to compare exchange rates between 2-8 currencies simultaneously using a bubble-based UI. Supports both current and historical rates.

## Architecture
- **Frontend**: React + TypeScript with Vite, TanStack Query, Framer Motion
- **Backend**: Express.js proxying ExchangeRate-API (current) and Frankfurter API (historical) with caching
- **Styling**: Tailwind CSS + shadcn/ui components
- **Dark mode**: Class-based with ThemeProvider and localStorage persistence
- **No database** - this is a stateless converter tool

## Key Features
- Splash screen: Select primary currency from 8 options (2x4 grid, alphabetically sorted)
- Converter page: Main bubble with amount input, 7 secondary bubbles (always alphabetically sorted)
- Click secondary bubble to swap with main currency (amount auto-converts, alphabetical order maintained)
- Historical date picker: Day/Month/Year selects to view rates from any past date
- Auto-focused input with select-on-focus behavior (typing replaces default "1")
- Refresh button to manually fetch latest rates
- Dark mode toggle on both splash and converter pages
- 8 supported currencies: USD, GBP, EUR, JPY, CAD, AED, SGD, PKR

## Historical Rates
- Uses Frankfurter API for historical dates (supports: USD, GBP, EUR, JPY, CAD, SGD)
- AED and PKR show "N/A" for historical dates (not supported by Frankfurter)
- If AED or PKR is the base currency on a historical date, all secondaries show N/A
- Today's date always uses the primary ExchangeRate-API (supports all 8 currencies)

## Project Structure
```
client/src/
  App.tsx                    - Root app with splash/converter state, ThemeProvider
  components/
    theme-provider.tsx       - Dark mode ThemeProvider with localStorage
  pages/
    splash-screen.tsx        - Currency selection splash screen
    converter.tsx            - Main converter page with date picker
  lib/
    currencies.ts            - Currency data and formatting utilities
    queryClient.ts           - TanStack Query client

server/
  routes.ts                  - /api/rates/:base endpoint with caching + historical
  index.ts                   - Express server setup

shared/
  schema.ts                  - Currency types and schemas
```

## API
- `GET /api/rates/:base` - Returns latest exchange rates (5-min TTL cache)
- `GET /api/rates/:base?refresh=true` - Force-refresh latest rates
- `GET /api/rates/:base?date=YYYY-MM-DD` - Returns historical rates for a specific date

## Running
- `npm run dev` starts the dev server on port 5000

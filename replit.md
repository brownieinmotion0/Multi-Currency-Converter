# Currency Converter App

## Overview
A multi-currency converter app that allows users to compare exchange rates between 2-8 currencies simultaneously using a bubble-based UI.

## Architecture
- **Frontend**: React + TypeScript with Vite, TanStack Query, Framer Motion
- **Backend**: Express.js proxying ApyHub Currency API with 5-min TTL caching
- **Styling**: Tailwind CSS + shadcn/ui components
- **Dark mode**: Class-based with ThemeProvider and localStorage persistence
- **No database** - this is a stateless converter tool

## Key Features
- Splash screen: Select primary currency from 8 options (2x4 grid, alphabetically sorted)
- Converter page: Main bubble with amount input, 7 secondary bubbles (always alphabetically sorted)
- Click secondary bubble to swap with main currency (amount auto-converts, alphabetical order maintained)
- Always-active input with highlighted border, no cursor or text selection highlight visible
- Refresh button to manually fetch latest rates
- Dark mode toggle on both splash and converter pages
- 8 supported currencies: USD, GBP, EUR, JPY, CAD, AED, SGD, PKR

## Input Behavior
- Input starts with "1", auto-focused on mount (no text selection highlight, no cursor)
- Border is always highlighted (border-primary) to indicate active state
- Typing replaces or appends to the current value
- No blinking cursor or static cursor visible (caret-color: transparent)
- Text selection highlight hidden via CSS ::selection

## Project Structure
```
client/src/
  App.tsx                    - Root app with splash/converter state, ThemeProvider
  components/
    theme-provider.tsx       - Dark mode ThemeProvider with localStorage
  pages/
    splash-screen.tsx        - Currency selection splash screen
    converter.tsx            - Main converter page
  lib/
    currencies.ts            - Currency data and formatting utilities
    queryClient.ts           - TanStack Query client

server/
  routes.ts                  - /api/rates/:base endpoint (ApyHub POST API with caching)
  index.ts                   - Express server setup

shared/
  schema.ts                  - Currency types and schemas
```

## API
- `GET /api/rates/:base` - Returns latest exchange rates (5-min TTL cache)
- `GET /api/rates/:base?refresh=true` - Force-refresh latest rates
- Backend calls ApyHub `POST https://api.apyhub.com/data/convert/currency/multiple` with apy-token header
- Response format: `{source}_{target}: value` (e.g., `usd_eur: 0.85`)

## Running
- `npm run dev` starts the dev server on port 5000

# Currency Converter App

## Overview
A multi-currency converter app that allows users to compare exchange rates between 2-8 currencies simultaneously using a bubble-based UI.

## Architecture
- **Frontend**: React + TypeScript with Vite, TanStack Query, Framer Motion
- **Backend**: Express.js proxying ExchangeRate-API with daily caching
- **Styling**: Tailwind CSS + shadcn/ui components
- **No database** - this is a stateless converter tool

## Key Features
- Splash screen: Select primary + secondary currencies
- Converter page: Main bubble with amount input, secondary bubbles with converted amounts
- Click secondary bubble to swap with main currency (amount auto-converts)
- Add/remove secondary currencies dynamically
- 8 supported currencies: USD, GBP, EUR, JPY, CAD, AED, SGD, PKR

## Project Structure
```
client/src/
  App.tsx          - Root app with splash/converter state
  pages/
    splash-screen.tsx  - Currency selection splash screen
    converter.tsx      - Main converter page
  lib/
    currencies.ts      - Currency data and formatting utilities
    queryClient.ts     - TanStack Query client

server/
  routes.ts        - /api/rates/:base endpoint with caching
  index.ts         - Express server setup

shared/
  schema.ts        - Currency types and schemas
```

## API
- `GET /api/rates/:base` - Returns exchange rates for base currency (cached daily, refreshes at 1 AM)

## Running
- `npm run dev` starts the dev server on port 5000

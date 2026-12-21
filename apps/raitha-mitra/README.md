# Raitha Mitra · ರೈತ ಮಿತ್ರ

A mobile-first, Kannada–English agricultural calculator and mandi decision toolkit for farmers in Karnataka. This standalone browser application complements KrishiSathi AI; it does not need the Python RAG backend, an account, a paid API key or an Android APK.

## Start the application

From the repository root:

```bash
cd apps/raitha-mitra
python -m http.server 8080
```

Open **http://localhost:8080** in your browser. A static HTTPS host can also serve this directory directly. No package installation, build step or database is required to use the app.

## Features

| Area | What is implemented |
| --- | --- |
| Unified farmer calculator | Large high-contrast keypad, arithmetic, percent, clear, live conversion preview and six reversible quick keys: quintal/kg, tonne/quintal, kg/gram, acre/guntha, acre/hectare, square feet/guntha. |
| Mandi earnings | Enter quantity in kg and a mandi rate in ₹/quintal; the calculation handles division by 100. Send a selected quote from the market screen into the calculator. |
| Market watchlist | Maize, arecanut, cotton, paddy and onion; modal rate, observed day-over-day change and sparkline. Missing previous-day observations are explicitly marked unavailable. |
| Price chart | Interactive line chart, 1D/1W/1M/6M/1Y/ALL timeframes, min/modal/max range marker and same-variety/grade nearby APMC comparisons. History is limited to actual available observations. |
| Mandi discovery | Search crops, browse reported mandi prices, filter and compare APMC quotes; manual quote inputs and transport-aware net proceeds. |
| Farm math | Net bag weight, yield per acre, seed requirement/cost, sale profit/commission and labour cost. |
| Farm dashboard | Crop target, field observations and a browser-side logbook, optional crop photos and guidance. |
| Support tools | Soil pH interpretation, learning material, weather lookup, machine hire cost sharing and guided assistance. |
| Loan education | Illustrative loan calculations and guided review; manual or voice entry, local document/photo preview and cash comparison. This is a practice/education tool, not a lender, loan application or approval service. |
| Language and interaction | Kannada and English interface, larger touch targets, optional voice navigation, spoken assistance and numeric dictation where supported. |

### Example: calculate earnings

1. In Market, choose your crop and APMC quote.
2. Select **Calculate Earnings**.
3. Enter 2,500 kg at ₹2,400 per quintal.
4. The estimated gross proceeds are ₹60,000. Deduct cultivation expenses and transport separately to estimate profit.

### Market data and honest display

The included fallback contains 604 dated quote rows and 131 bilingual crop labels. The stored quotes span **1 August–15 December 2026**. These are not current prices. The application tries to request newer observations from the community Mandi API; it retains dated fallback observations when a request fails. It does not fabricate daily changes or history. Check date, market, variety, grade and unit before selling.

- Original data: [AGMARKNET](https://enam.gov.in/dashboard/agmarknet) / [data.gov.in](https://data.gov.in/).
- Community interface: [Mandi API](https://mandi-api.vercel.app/docs), by Shrinivas Nemagoudar; the API endpoint used by this application is `https://mandi-api.onrender.com/v1/`.
- The existing market snapshot credits the data/API under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). Keep that attribution with the snapshot; verify upstream terms independently before commercial redistribution.
- Optional external services: [Open-Meteo](https://open-meteo.com/) for weather and the public [OSRM](https://project-osrm.org/) route service for estimated road distances.

Live requests depend on third-party availability, browser networking/CORS and coverage. This repository does not operate any of these APIs.

## Project structure

```text
apps/raitha-mitra/
  index.html            App shell and responsive layout entry
  assets/
    styles.css          Mobile-first interface styles
    market-data.js      Bilingual crop dictionary and dated fallback observations
    app.js              UI, calculator, market intelligence and farm tools
  tests/
    logic.test.cjs      Node.js tests of production calculation/rendering functions
  package.json          Test script (no third-party dependencies)
  README.md
```

## Development and verification

Provide Node.js 20+ and run:

```bash
cd apps/raitha-mitra
npm test
```

The suite checks both conversion directions for all six pairs, arithmetic precedence, division-by-zero handling, earnings math, the unified layout, historical change, chart rendering, the watchlist and market-to-calculator transfer, plus sale profit. It runs the actual production JavaScript using a mocked browser DOM; it is not an end-to-end device test.

### Manual browser checklist

- [ ] Open in a narrow Android/mobile browser and switch between Kannada and English.
- [ ] Verify all conversions, arithmetic, and the Rate × Qty preview.
- [ ] Select a crop; inspect quote date, sparkline, timeframes and min/modal/max range.
- [ ] Check unavailable-history handling and the quote-to-calculator flow.
- [ ] Confirm newer prices can load when the third-party service is reachable; test fallback when offline.
- [ ] Check optional microphone, camera, speech playback and GPS permissions on a secure origin.
- [ ] Confirm field records can be added and deleted during a browser session.

## Privacy and limits

Field notes and optional captured crop photos are stored in the current browser's local storage; they are not synced to a backend. Clearing site storage deletes them. Document previews and typed/voiced loan practice values are not submitted to a lender. Browser speech recognition may use a browser-provider service; GPS and routing/weather requests may share coordinates with those services. Use optional permissions only if comfortable. Voice, GPS and camera support vary across devices and normally need HTTPS or localhost.

No authentication, server-backed records, bank transactions, guarantee of price freshness, or production-grade security audit is included. The app does not replace professional agronomic, borrowing, or selling advice. The calculator and dated market data run locally from the served files, but offline installation/caching and live integrations are not guaranteed.

## Contributing

Report incorrect units, translation issues, stale quotes or device bugs with steps to reproduce and expected/actual behavior. For changes to conversion or price logic, add a corresponding test and run `npm test`. Keep secrets, personal documents, browser recordings, signing keys and generated APKs out of Git.

# Nirkh website: design rules and what is left

Rewritten 2026-12-26 with the redesign. Light and dark, phone to wide desktop.

## Rules

1. **Logos and price moves are the only colour.** The interface is ink on paper, or paper on ink.
   Green is up, red is down, and every move also carries its sign.
2. **Glass is for things that float**: the bar, the dock, menus and sheets. Never for content.
   Chromium refracts through `lib/liquid.js`; other browsers get the frosted version.
3. **Lists, not cards.** Rows on hairlines. No sidebars, KPI tiles or decorative icons.
4. **A zero that means "not published" renders as a dash.** A zero that is a quantity stays `0.00%`.
5. **Fund returns are never ranked across bases.** Total return and yearly rate are separate lists.
6. **Visitors never see a scraper error.** `Freshness.jsx` says which day the prices are from.
7. Text is 16 px, 13 px at the least outside the map. Controls are 40 px or taller.

## Where things are

| Path in `frontend/src` | What |
|---|---|
| `App.jsx` | Glass bar, phone dock, theme, search, footer |
| `lib/router.js` | Hash routes; an open sheet is in the address (`#/stocks?stock=OGDC`), so Back closes it |
| `components/MarketMap.jsx`, `lib/treemap.js` | The market wall, sized by market value |
| `components/Details.jsx`, `Sheet.jsx` | Stock, fund and index sheets |
| `components/Select.jsx` | Filter menu: type to find, counts, full keyboard support |
| `components/Logo.jsx`, `data/logos.json` | Real logos, initials when there is none |
| `fonts/nirkh-figures.woff2` | Digits cut from Mona Sans with an unslashed tabular zero (OFL) |

`node scripts/sync-logos.mjs` refreshes the logos from `../fintraxa-app`.

## Left

- [ ] 335 of 760 symbols and 6 fund companies have no logo and show initials.
- [ ] Price history is not published, so no page draws a chart over time.

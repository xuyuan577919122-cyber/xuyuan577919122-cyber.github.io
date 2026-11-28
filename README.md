# Bingo Card Pack — bingo card generator (one-page static site)

Target domain: **bingocardpack.com** (registration in progress; site is built and ready to deploy as-is).
Pure static front-end: **no backend, no paid APIs, no external paid dependencies.** Three files do everything.

## Files

| File | Purpose |
|---|---|
| `index.html` | Page: tool UI (first screen), how-it-works, Event Pack contents, price comparison, FAQ, footer Privacy/Terms |
| `styles.css` | Screen styles + `@media print` print layouts (1/2/4 cards per page, Letter & A4 friendly) |
| `app.js` | Card generation core (pure functions, Node-testable) + browser UI + soft-unlock logic |
| `preview-desktop.png` | Screenshot of the local self-test run (evidence) |

## Product behaviour

- **Specs:** 3×3 / 4×4 / 5×5 cards, optional FREE center space (odd sizes). Numbers mode: any range (default classic 1–75; a 5×5 with range 1–75 uses true B/I/N/G/O column ranges). Words mode: 7 built-in themes (Classroom Words, Animals, Christmas, Baby Shower, Birthday Party, Food & Drink, Halloween — 40 words each) or a user-pasted custom list.
- **Uniqueness:** every card in a set is signature-checked; duplicates are rejected and redrawn.
- **Free tier:** up to 4 cards, watermarked preview/print, no caller sheet.
- **Event Pack ($4.90 one-time):** up to 100 unique cards, no watermark, print layouts (1/2/4 per page, Letter + A4), caller sheet (full pool in random draw order) appended to the print output.
- **PDF:** via the browser's Print → "Save as PDF". No PDF library is used.

## ⚠️ Paid unlock = v1 front-end soft unlock (placeholder)

Unlocking is intentionally simple for v1 and **can be bypassed by a technical user**:

- The Creem checkout's success/return URL must point to `https://bingocardpack.com/?paid=1`.
- When the page loads with `?paid=1`, it sets `localStorage.bcp_unlocked = 1` and unlocks the full set (100 cards, no watermark, caller sheet). The flag persists across refreshes on that device/browser.
- **Before scaling traffic/ads, replace this with server-side verification** (e.g. Creem webhook + signed return token). The logic is isolated at the top of `app.js` (search `Soft unlock`).

## Launch checklist (TODO)

1. **Creem product link:** create the $4.90 one-time product in Creem, set its success/return URL to `https://bingocardpack.com/?paid=1`, then replace **all 3 occurrences** of `CREEM_CHECKOUT_URL` (2 in `index.html`, plus references in comments) with the real checkout URL. Verify with `grep -rn CREEM_CHECKOUT_URL .` → should return nothing in live copy (comments in `app.js` may still mention the token name; the two `href`s in `index.html` are the functional ones, plus the buy button is duplicated in the pricing section).
2. **Domain & DNS:** point bingocardpack.com (A/AAAA or CNAME) at the static host.
3. **Deploy:** upload `index.html`, `styles.css`, `app.js` to any static host / server directory (nginx, Cloudflare Pages, Netlify, GitHub Pages…). No build step. Canonical/OG URLs in `index.html` already use `https://bingocardpack.com/`.
4. **Post-deploy smoke test:** open the live page → generate 4 free cards (watermark visible) → run a real $4.90 Creem checkout → confirm return to `?paid=1` unlocks 100 cards + caller sheet → print-preview once on Letter and once on A4.

## Self-test results (2026-11-28, local)

Environment: `python3 -m http.server` on the VM + Node logic tests + Playwright (local Chromium) UI tests. **All checks passed (25/25 logic, 18/18 UI).**

Core logic (Node, `app.js` exported functions):
- All 7 themes contain ≥30 words (40 each) ✔
- 3×3, 4×4, 5×5: generate 100 cards, all unique, no duplicate cells inside a card ✔
- FREE center present on odd sizes, absent on 4×4 ✔
- 5×5 classic mode respects B(1–15)/I(16–30)/N(31–45)/G(46–60)/O(61–75) column ranges ✔
- Custom word list: 50 unique word cards generated; too-small pool correctly errors ✔
- Caller list: numbers = all 75 values exactly once; words = full theme exactly once ✔

Browser UI (Playwright):
- First paint: 4 free 5×5 cards, watermark on all 4, FREE center present ✔
- Size switch to 3×3 renders 9-cell cards ✔
- Free cap enforced: requesting 100 cards on free tier yields 4 ✔
- Custom words take effect in generated cards ✔
- Print area (free): 4 cards, **no** caller sheet ✔
- `?paid=1`: unlocked note shown, 100 cards generated, all 100 unique in DOM, zero watermarks ✔
- Print area (paid): caller sheet included with all 75 entries ✔
- Mobile 375px viewport: cards render, no horizontal overflow ✔
- Zero JS page errors across all flows ✔

## Copy rules honoured

English, US-facing. No internal information anywhere on the page (no mention of how/why the site was built, no third-party project names). Positioning throughout: **one-time $4.90 vs. the $19.95/month subscription trap.**

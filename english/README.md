# Awda, English edition

An installable web app (PWA): daily prayers, making up missed prayers, making up fasts, the Islamic will, and a guide for the time of dying. Works offline. No accounts.

This is a fresh build. The Arabic app (`oggiteamz-dot/awda-app`) is separate and untouched.

## Where things are
| | |
|---|---|
| `src/core/plans.js` | The qada engine: targets, finish dates, Slow and Steady's weekly review, the estimate. Pure functions |
| `src/core/scenes.js` | The short animation for each of the 8 plans |
| `src/core/will-text.js` | Every will question and its default wording |
| `src/core/pdf.js` | Builds the will PDF on the phone |
| `src/core/share.js`, `worker/index.js` | The locked will link: AES-GCM on the phone, key after the `#`, server holds ciphertext for 90 days |
| `src/screens/` | One file per area |
| `public/` | Fonts, icons, manifest (made by `scripts/assets.py` and `scripts/icons.mjs`) |

## Rules this build keeps
- Dhuhr before Asr and Maghrib before Isha within one missed day. Snowball's order respects it.
- If unsure of a count, the smaller number is used.
- No streaks, no points, no red, nothing resets after a missed day.
- The English religious wording is **not yet reviewed by a scholar**. The About page says so.

## Commands
`npm i` · `npm test` (engine) · `npm run build` · `node test/walk.mjs` (128 checks in a phone-size browser, against the real Worker code; needs Playwright) · `npx wrangler deploy`

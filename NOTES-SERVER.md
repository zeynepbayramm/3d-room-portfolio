# The note board and meeting requests online

On your own computer (`npm run dev`, `npm run build`) notes stay in the visitor's own browser, and a meeting request from the laptop's calendar opens as an email that the visitor sends themselves. On the internet both go to a small server.

Flow: a note is saved (waiting) → Zeynep gets a mail → logs in at `/review` with a password → **Approve** or **Delete** → an approved note appears on the board. The link in the mail only opens the page; it approves nothing by itself.

Meetings: a visitor picks a day and time in the calendar → the request is saved (waiting) → Zeynep gets a mail → **Accept** or **Decline** at `/review` → **Write the answer** opens a prepared mail in Zeynep's own mail program. The server never mails visitors. An accepted time is no longer offered. Requests are deleted 30 days after their date.

The offered days and hours are in `MEETINGS` in `src/lib/meetingRules.ts`.

## Where it runs
- **Vercel** builds the site from this repository and serves it at `https://zeynepbayram-portfolio.vercel.app`. Every push to `main` updates it.
- **Cloudflare** runs the server and keeps the data (Pages project `portfolio-zey`). Its own address, `portfolio-zey.pages.dev`, does not open on some networks in Turkey, so it only redirects, and the site passes `/api/` on to it (`src/app/api/[...path]/route.ts`).

## Parts
- `server/notesApi.ts`: the server side, with its limits in `MAX`
- `server/meetingsApi.ts`: the same for meeting requests; `server/common.ts` holds what both use
- `functions/api/[[path]].ts`: entry point for Cloudflare Pages
- `hosting/cloudflare/`: what the Cloudflare address shows, only the redirect
- `migrations/`: database tables (Cloudflare D1)
- `src/app/review/`: the approval page
- `src/lib/noteRules.ts`: the rules for a note, shared by browser and server; `src/lib/meetingRules.ts` the same for meetings

## Settings
| Name | What | Where |
| --- | --- | --- |
| `SITE_URL` | address of the site, `https://…` | `wrangler.jsonc` |
| `TURNSTILE_KEY` | public key of the robot check | `src/config/site.ts` |
| `RELAY_KEY` | one random secret, the same at both hosts; it lets the server believe the site about who the visitor is, for the limits per visitor | Vercel and Cloudflare, secret |
| `TURNSTILE_SECRET` | secret key of the robot check | Cloudflare, secret |
| `RESEND_KEY` | Resend key (mail) | Cloudflare, secret |
| `MAIL_TO` | address that receives the notices; without an own domain Resend can only write to the address of its account | Cloudflare, secret |
| `ADMIN_PASSWORD` | password of the approval page, at least 12 characters | Cloudflare, secret |
| `MAIL_FROM` | optional, a sender on an own domain | Cloudflare |

Secret values are never written in the code or in this file. `node scripts/secrets.mjs` asks for `RESEND_KEY`, `MAIL_TO` and `ADMIN_PASSWORD` without showing them. If a needed one is missing, the server accepts no notes or requests. Changing the password ends all open sessions.

## Changing the server
Put the id of the database into `wrangler.jsonc`, then run `npx wrangler pages deploy --branch main`. New secret values also count only after this. New tables: `npx wrangler d1 migrations apply zeynep-notes --remote`.

If the address of the site changes, change `SITE_URL`, both files in `hosting/cloudflare/` and the domain of the Turnstile widget.

## Trying it locally
Trial values for the secrets go into `.dev.vars` (not shared), with `SITE_URL=http://localhost:3000`. Start the server with `npx wrangler d1 migrations apply zeynep-notes --local` and `npx wrangler pages dev`, then the site with `NEXT_PUBLIC_NOTES=online` and `RELAY_TO=http://localhost:8788`. `MAIL_API` and `TURNSTILE_API` can point to test servers in place of the two services.

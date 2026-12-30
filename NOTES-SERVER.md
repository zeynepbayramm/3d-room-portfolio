# Taking the note board and meeting requests online

In a normal build (`npm run build`) notes stay in the visitor's own browser, and a meeting request from the laptop's calendar opens as an email that the visitor sends themselves. What follows is needed only when the site goes online with shared notes and requests that arrive by themselves.

Flow: a note is saved (waiting) → Zeynep gets a mail → logs in at `/review` with a password → **Approve** or **Delete** → an approved note appears on the board. The link in the mail only opens the page; it approves nothing by itself.

Meetings: a visitor picks a day and time in the calendar → the request is saved (waiting) → Zeynep gets a mail → **Accept** or **Decline** at `/review` → **Write the answer** opens a prepared mail in Zeynep's own mail program. The server never mails visitors. An accepted time is no longer offered. Requests are deleted 30 days after their date.

The offered days and hours are in `MEETINGS` in `src/lib/meetingRules.ts`.

## Parts
- `server/notesApi.ts`: the server side, with its limits in `MAX`
- `server/meetingsApi.ts`: the same for meeting requests; `server/common.ts` holds what both use
- `functions/api/[[path]].ts`: entry point for Cloudflare Pages
- `migrations/`: database tables (Cloudflare D1)
- `src/app/review/`: the approval page
- `src/lib/noteRules.ts`: the rules for a note, shared by browser and server; `src/lib/meetingRules.ts` the same for meetings

## Setup
1. A Pages project in a Cloudflare account: build command `npm run build`, output folder `out`.
2. A D1 database named `zeynep-notes`; its id goes into `wrangler.jsonc`. Tables: `wrangler d1 migrations apply zeynep-notes --remote`.
3. Turnstile (robot check): one widget for the site's address.
4. A Resend account (mail). Without an own domain it can send only to the address of the Resend account, so open the account with the address that should receive the notices.
5. Values for the Pages settings:

| Name | What | Type |
| --- | --- | --- |
| `NEXT_PUBLIC_NOTES` | `online` | plain, at build time |
| `NEXT_PUBLIC_TURNSTILE_KEY` | Turnstile site key | plain, at build time |
| `SITE_URL` | address of the site, `https://…` | plain |
| `ADMIN_PASSWORD` | password of the approval page, at least 12 characters | secret |
| `TURNSTILE_SECRET` | Turnstile secret key | secret |
| `RESEND_KEY` | Resend key | secret |
| `MAIL_TO` | address that receives the notices | secret |
| `MAIL_FROM` | optional, a sender on an own domain | plain |

Secret values are never written in the code or in this file. If one is missing, the server accepts no notes or requests. Changing the password ends all open sessions.

## Trying it locally
Trial values for the secrets go into `.dev.vars` (not shared). Build with `NEXT_PUBLIC_NOTES=online`, then run `npx wrangler d1 migrations apply zeynep-notes --local` and `npx wrangler pages dev`. `MAIL_API` and `TURNSTILE_API` can point to test servers in place of the two services.

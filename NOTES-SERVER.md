# Taking the note board online

In a normal build (`npm run build`) notes stay in the visitor's own browser. What follows is needed only when the site goes online with shared notes.

Flow: a note is saved (waiting) → Zeynep gets a mail → logs in at `/review` with a password → **Approve** or **Delete** → an approved note appears on the board. The link in the mail only opens the page; it approves nothing by itself.

## Parts
- `server/notesApi.ts`: the server side, with its limits in `MAX`
- `functions/api/[[path]].ts`: entry point for Cloudflare Pages
- `migrations/`: database tables (Cloudflare D1)
- `src/app/review/`: the approval page
- `src/lib/noteRules.ts`: the rules for a note, shared by browser and server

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

Secret values are never written in the code or in this file. If one is missing, the server accepts no notes. Changing the password ends all open sessions.

## Trying it locally
Trial values for the secrets go into `.dev.vars` (not shared). Build with `NEXT_PUBLIC_NOTES=online`, then run `npx wrangler d1 migrations apply zeynep-notes --local` and `npx wrangler pages dev`. `MAIL_API` and `TURNSTILE_API` can point to test servers in place of the two services.

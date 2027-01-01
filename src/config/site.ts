/**
 * Address of the site on the internet; share previews, the sitemap and search engines need it.
 * Vercel fills in the real one while building. SITE_URL in wrangler.jsonc must be the same address.
 */
const onVercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const SITE_URL = onVercel ? `https://${onVercel}` : "https://zeynepbayram-portfolio.vercel.app";

export const SITE_TITLE = "Zeynep Bayram | 3D portfolio room";
export const SITE_DESCRIPTION = "Zeynep Bayram’s portfolio as a 3D room: walk up to the laptop, the boards and the phone to see projects, internships and contact details.";

/** Public half of the robot check (Cloudflare Turnstile); it works on this site's address only. The secret half is set at Cloudflare. */
export const TURNSTILE_KEY = "0x4AAAAAAHMzRGU6LmAbKiub";

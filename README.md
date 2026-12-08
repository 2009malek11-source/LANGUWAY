# LANGUWAY MAIN (preview build v0.1)

Static site for GitHub Pages (flat folder, no build step needed to host it). Nothing here has been published.

## Files
- `index.html learn.html translate.html tools.html help.html about.html privacy.html terms.html` — public pages
- `auth.html account.html admin.html` — LANGUWAY ID pages (not indexed)
- `lw.css` design system, `lw-ui.js` UI/i18n/consent, `lw-id.js` sign-in client, `lw-pages.js` auth+account, `lw-admin.js` dashboard, `lw-ai.js` LANGUWAY Guide, `lw-i18n.js` texts (generated), `lw-config.js` settings
- `LICENSES.md` sources register

## Current state (honest)
- `lw-config.js` has `enabled:false`: **no connection to any server**. Sign-in/sign-up are visibly switched off and the admin dashboard shows no data.
- To connect: create the central Supabase project, apply `central-schema.proposed.sql` (after review), then put the **public** URL and anon key in `lw-config.js` and set `enabled:true`. Add `https://<your-domain>/auth.html` to Supabase Auth redirect URLs. Never put a `service_role` key in any file.
- Tighten CSP `connect-src` from `https://*.supabase.co` to your exact project URL once known.
- Make yourself admin once, in the Supabase SQL editor (see the last lines of the SQL file).

## v0.2 additions
- Home redesigned from the approved mobile reference (header, welcome card, language tiles, feature tiles, real progress card, discover banner, glass bottom bar, side drawer). Light is the default; dark is one tap away.
- `settings.html`: mode, site colour, button colour, corners, glass blur, animation level + individual effects, text size, interface language, **Install app** (native prompt when the browser offers it, otherwise step-by-step guides per device/browser), **Share** (copy link, system share, WhatsApp/Telegram/X/Facebook/email/SMS links) and a **QR code** (rounded/dots/square, site-colour gradient, logo in the centre, PNG/SVG download).
- PWA: `manifest.webmanifest`, `sw.js` (same-origin files only), icons. Service workers need https (GitHub Pages is https) or localhost.
- Settings are stored only in the visitor's browser; they are not yet saved to the LANGUWAY ID account.

## Tests run (local, headless Chrome)
All 12 pages: no console/CSP errors, no horizontal overflow on desktop (1280px) or phone (390px). Language switch incl. RTL, theme persistence, Guide, consent-before-statistics, sign-up/sign-in/profile/export/delete-guard/admin flows were exercised against a **local mock** server, not a real Supabase project.

## Not done yet / known limits
Legal texts need a lawyer and your details; ar/de/es need native review; official logo pending; the four learning sites are untouched (read-only); LANGUWAY ID migration, per-site teachers, adaptive immersion and recommendations belong to later phases.

# Fred Raistrick portfolio: rulebook

Portfolio site for Fred Raistrick, creative producer (ads). It replaces fredtheproducer.co.uk (Framer).
Stack: Next.js (App Router, TypeScript) on Vercel. Content lives in `content/` files, not hard-coded in components.
Design reference: SLAPS (slapscreative.com) first, then Outsider (outsider.tv) and Ned Champain (nedchampain.com).

## How we work
- One section or one route per change. Small commits. Never push to `main`: use a branch and a pull request. Fred merges. Merging to `main` is what puts the site live.
- Before calling anything done, run `npm run check`. Paste the real output. Never say "it works" without it.
- Each review shows side-by-side screenshots of ours next to SLAPS, Outsider and Ned at 1440px and 390px, plus the measured numbers below.
- If the same bug fails twice, stop. Revert, write down a hypothesis, then try again. Don't stack patches.
- Never fix a problem by weakening a check, skipping a test or silencing a warning. Flag it to Fred.
- Don't claim a capability or fact that hasn't been verified. Mark unconfirmed things UNCONFIRMED.
- Read `docs/LESSONS.md` and `docs/DONT-PROPOSE.md` at the start of every session.
- Only one Claude session works in this repo at a time.

## Design rules (measured from the inspo sites, Dec 2026)
- Corner radius: 0 everywhere. No pills, no rounded buttons, no cards.
- Background is dark. Text is off-white. One accent: deep burgundy `--accent` used sparingly (hover and active states, one or two marks), never as a fill.
- Type: system Helvetica stack (`"Helvetica Neue", Helvetica, Arial, sans-serif`) for body and UI. League Gothic (free, self-hosted) for big titles in caps. Optional IBM Plex Mono for small labels. No other fonts.
- Display titles in caps with tight tracking, -0.02em to -0.085em, line-height 0.8 to 1.0. Labels 10 to 13px.
- Work grid: 16:9 tiles, 3 columns on desktop, gap 4 to 13px, page margin 12 to 26px.
- Motion: opacity and transform only, 0.3 to 0.5s ease-out. No bounce or spring easing. Respect `prefers-reduced-motion`.
- Moving grain background is kept from the old site, but subtle and cheap (CSS or a small canvas, no video).

## Never do (enforced by `scripts/check-design.mjs` where possible)
- No Inter, Roboto, Geist or Poppins. No gradients, box-shadows, glassmorphism or backdrop blur.
- No new npm packages without Fred's OK. List the package and its reason in the PR.
- No GIFs. Hover clips are MP4 (720p, about 2.5 Mbps, under 2 MB). Stills are under 300 KB.
- No secrets in code or chat. `.env*` files are never committed or read.
- No project detail pages. Clicking a work tile opens the Vimeo player in an overlay.
- No uniform "card grid with icon + heading + blurb" sections. No centring everything.

## Structure (planned)
- Loader: a fun intro (dot portrait or a 3D gothic "F"), skippable, under 3s, shown once per visit.
- Home: 5 to 7 featured films, full-screen MP4, title / client / director, progress counter "01 / 07".
- Menu: big WORK / ABOUT / CONTACT overlay.
- Work: a wall of hover clips. Click opens Vimeo.
- About: Ned-style bio panel, plus clients, testimonials and an archive table.

## Commands
- `npm run dev`: local site
- `npm run check`: lint + typecheck + design rules + build (must pass before every PR)

## Budgets
- Homepage first load under 1.5 MB before video starts (the old site was 53 MB). LCP under 2.5s on mobile.
- Every image has alt text. Every control can be reached by keyboard. Text contrast is AA or better.

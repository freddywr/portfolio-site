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
- Corner radius: 0 everywhere. No pills, no rounded buttons, no cards. Two rounded things only. First, the light/dark switch, a pill with a round moon/sun knob and no words beside it (Fred, 22 Dec). Second exception: the messages over Fred's headshot on About are liquid glass text bubbles, 18px corners (Fred, 22 Dec). Other exception: the About page copies the old site's About cards almost exactly (Fred, 21 Dec): same 3 columns, card order, sizes and contents, 1px borders, square corners. 2 columns at tablet, 1 on phones.
- Background is black by default. A light mode toggle sits left of the menu button (Fred, 21 Dec): off-white #f2f1ee page, near-black text, red #B8323A; films and work tiles stay dark. The choice is remembered per device.
- Dark mode: Text is off-white, plus two greys. One accent: red `#DA4A50` (Fred, 21 Dec: brightened from #C0353F so 13px text passes AA), only on the pulsing dot, director names and the current role in About > Experience (Fred, 21 Dec). Titles and the progress bar stay off-white.
- Type: two fonts. System Helvetica stack (`"Helvetica Neue", Helvetica, Arial, sans-serif`) for body, UI and labels. League Gothic (free, self-hosted) for big titles in caps. No gothic/blackletter (Fred dropped it, 21 Dec). No mono, no other fonts.
- Display titles in caps with tight tracking, -0.02em to -0.085em, line-height 0.8 to 1.0. Labels 10 to 13px.
- Work tiles follow the SLAPS hierarchy: brand name big, film title small (75% white) above it, both bottom-left over the thumbnail on a bottom-up scrim. Nothing under the tile. Full-width tiles on phones.
- Home slides too: client name biggest, film title smaller below it, then "Director <name>" as a label.
- Missing pictures (Fred, 22 Dec): never borrow a still from another project. If a film has no picture yet, show "Image missing".
- Film pictures and clips go in only once Fred has loaded the right files (Fred, 22 Dec). In so far: Autotrader, Focusrite and Amazon (23 Dec), Vote Wales, Jake Isaac, Rebura, Urban Outfitters, Harringtons, Westcon Comstor, both Oak Furnitureland films, Wellesley and HMG (26 Dec). The repo is public and its history keeps everything.
- Stills Fred grabs on his Mac come out lighter than the film (macOS lifts video). Correct them back to the film's own values, or the picture jumps when the clip fades in.
- Header and the bottom line on the films (details and arrow): white text with `mix-blend-mode: difference`, as SLAPS does (Fred, 22 Dec).
- Menu icon (Fred, 22 Dec): three fine lines, 2px / 1px / 2px, the middle one thinnest.
- Tab icon (Fred, 26 Dec): an F in red dots, two dots thick, both bars the same length, on a rounded black square. The same one everywhere: tab and iPhone.
- Award and licence logos (Fred, 22 Dec): one colour, white on transparent, flipped to black in light mode. No coloured ones. Logos stacked in a column share a centre line; the widest one sits on the left edge.
- Testimonials (Fred, 22 Dec): job title and organisation in small caps labels; the person's name stays in normal case. Every line, name and job title sits level, however long the quote is.
- Copy: only Fred's own words, taken from his current site or his messages. Never invent taglines or CTAs.
- Spacing snaps to 8 / 16 / 24 / 48 / 96 / 160px.
- Alignment (Fred, 21 Dec): every left text edge sits on the page margin or a work-grid column line. Items in one row share one top line. Nothing floats on its own.
- Check alignment by measuring, not by eye: in each review, measure where the letters actually start (top and left) at 1440, 1000 and 390px. Anything more than 2px off its line is a bug.
- Work grid: 16:9 tiles, 3 columns on desktop, gap 6px, page margin 12 to 26px. The About cards use the same columns and 6px gap, so their edges sit on the Work grid lines (Fred, 21 Dec).
- Motion: opacity and transform only, 0.3 to 0.5s ease-out. Exception: clips fade in over their still in 0.4s ease-in, as SLAPS does, on the home films and the Work tiles; the still can be any frame (Fred, 23 Dec). Exception: the old site's scramble-in text on labels (Fred, 21 Dec). Every scramble plays each time it comes into view, scrolling down or back up, and so do the messages over the headshot: three dots, then the message (Fred, 22 Dec). No bounce or spring easing. Respect `prefers-reduced-motion`.
- Moving grain on the black background, matching the old site: black/white noise, 3 frames at 150ms, tiled at 240px, opacity 0.06 (Fred, 21 Dec: 0.1 looked like flashing), blend lighten, behind content. Drawn in code (no GIF).

## Never do (enforced by `scripts/check-design.mjs` where possible)
- No Inter, Roboto, Geist or Poppins. No box-shadows, glassmorphism or backdrop blur, except the message bubbles over the headshot (Fred, 22 Dec).
- No gradients, except black-to-transparent readability scrims behind titles on video and thumbnails (Fred, 21 Dec).
- No new npm packages without Fred's OK. List the package and its reason in the PR.
- No GIFs. Hover clips are MP4 (720p, about 2.5 Mbps, under 2 MB). Shorten one if loading needs it, but always end it before the cut to another scene (Fred, 26 Dec). Every clip also gets a smaller HEVC copy beside it, `name.hevc.mp4`, at the same quality (compare SSIM); browsers that can't play it take the plain one. A home film's Work tile plays its home loop, not a clip of its own, so it only downloads once (Fred, 26 Dec). Stills are under 300 KB.
- No secrets in code or chat. `.env*` files are never committed or read.
- No project detail pages. Clicking a work tile opens the Vimeo player in an overlay.
- No uniform "card grid with icon + heading + blurb" sections. No centring everything.

## Structure (planned)
- Loader: on hold (Fred, 21 Dec). If it comes back: skippable, under 3s, once per visit.
- Home (Fred, 22 Dec): 3 featured films in this order: Autotrader, Focusrite, Amazon. Full-screen MP4 loops (muted, only the film on screen plays) with the dark shading always on top, client / title / director, no visible numbering. Films are sticky screens: the next one pushes up over the last. After 6s (7s on Autotrader, so its loop reaches the police) the page glides to the next film; it stops at the last, then scroll carries on to Work. Any scroll on a film moves exactly one film (no landing halfway). A click or tap anywhere on a film opens the whole film in our player, the same one as the Work wall; the page waits, and the film gets its full time again when it closes (Fred, 26 Dec). Each film keeps its own shape (3:2, 4:3) at full width instead of being cropped to the screen: it starts at its top, and the rest of the picture scrolls through behind the fixed titles before the next film arrives. Phones and upright tablets fill the screen (Fred, 23 Dec). The Work wall stays 16:9. Phones get their own portrait stills (01 to 03) and a darker overlay. On phones the right side carries one soft gradient, full height, 55% black at the edge easing to nothing by the middle (Fred, 26 Dec; it replaced a box behind the name). The dark glow on the director's letters is there because that shade alone is too light for the red. The name still falls below AA over bright shots: Fred knows. Amazon's phone film is a different one, so phones credit Josh Bennett and desktop Mac Nixon (Fred, 24 Dec).
- Home progress bar (Fred, 22 Dec): short and vertical on the left margin, 160px, centred between the bottom of Fred's name and the top of the title. The director name on the right edge shares its centre line.
- Home details: one line of small caps, bottom right (Fred, 22 Dec), flush with the right margin and on the film title's baseline: "UK · 23:54 · 4°C" then the red dot and "Making Cool Sh*t at Storm + Shelter" (no GMT, no labels); two lines on tablet, none on phones. Down arrow, in the middle; on phones it sits on the right margin, clear of the titles. Name and title are not scrambled (Fred, 21 Dec). The director name slides in from the right edge (Fred, 22 Dec).
- Menu: big WORK / ABOUT / CONTACT overlay. Playground is hidden for now (Fred, 22 Dec).
- Work: a wall of hover clips. Click opens the film in our own player over the page: Vimeo streams it with its controls off, and ours are the usual play, sound and full screen icons in square 2px lines, plus one thin progress line (Fred, 26 Dec: no Vimeo logo, designed to fit our UI). The still covers Vimeo until the film moves and again at the end. The three home films come first, in the home page's order (23 Dec).
- About: a copy of the old site's About cards (square corners), minus the 2011 IT certificates and the Tools card (Fred, 21 Dec), and the "Let's Work Together" button under the roles (Fred, 22 Dec), plus clients and testimonials. Roles light up under the mouse like the awards. Where the company has a site, the title and location go and the row reads only years, company, "Visit site" (Fred, 22 Dec).

## Commands
- `npm run dev`: local site
- `npm run check`: lint + typecheck + design rules + build (must pass before every PR)
- `npm run test:e2e`: browser tests at 1440px and 390px, including accessibility (run `check` first, it tests the built site)

## Budgets
- Homepage first load under 1.5 MB before video starts (the old site was 53 MB). LCP under 2.5s on mobile.
- Clips start fast (26 Dec): the opening film is in the page's own HTML, Work clips fetch their opening as their row comes near, and browsers keep every clip for a year because its address carries a fingerprint (`next.config.ts`). Time it before each hand-over.
- Every image has alt text. Every control can be reached by keyboard. Text contrast is AA or better.

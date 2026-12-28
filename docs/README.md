# Kept for reference

Nothing in these folders is part of the live site.

## drawings: the scripts that drew the F

Run them from an empty folder after `npm ci`, for example `node <repo>/docs/drawings/tab-icon-f.mjs`. The clips also need ffmpeg.

| Script | Draws | Used on the site |
|---|---|---|
| `tab-icon-f.mjs` | the dotted F on a rounded black square | `app/icon.svg`, `app/apple-icon.png` |
| `share-picture-f.mjs` | the share picture; the site has the larger dots | `app/opengraph-image.png` |
| `share-clip-f.mjs` | the share clip; `FROM=top node share-clip-f.mjs out.mp4` for the site's version | `public/share/f.mp4` |
| `share-clip-f-no-bounce.mjs` | an earlier clip, dots dropping straight down | no, Fred picked the one above |

The clip ends on the share picture, so change them together.

## shelved: ideas that were built, then dropped

- `tilting-footer.patch`: the footer's lozenges tumble when a phone is tilted or shaken. Fred dropped it on 27 Dec 2026, so don't build it in unless Fred asks. It is a list of changes to commit `8156b6f`. To see it: `git switch -c tilting-footer 8156b6f`, then `git apply` the patch.

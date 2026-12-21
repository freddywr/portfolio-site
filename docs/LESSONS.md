# Lessons

Only mistakes that happened more than once go here. Each entry gives the rule, why it exists, when it applies and the date.
Prune once a month: delete entries that no longer apply.

<!-- Template
## <short rule>
- Why: <the reason, so it can be generalised>
- When: <where it applies>
- Date: YYYY-MM-DD
-->

(none yet)
- 21 Dec: canvas `measureText().actualBoundingBoxLeft` returned 0 for League Gothic "V" although the ink starts 3px in at 180px, so big titles sat off the margin. Fix: draw the first letter off-screen at the real font size and scan the pixels for where the ink starts, then pull the title left by that much. Re-run on resize.
- 21 Dec: "aligned" means ink edges, not boxes. Measure with the background hidden at 1440 / 1000 / 390: left ink of every title on the margin, rows share a top line and a baseline, right-edge items end on the same column.

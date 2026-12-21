# Lessons

Only mistakes that happened more than once go here. Each entry gives the rule, why it exists, when it applies and the date.
Prune once a month: delete entries that no longer apply.

<!-- Template
## <short rule>
- Why: <the reason, so it can be generalised>
- When: <where it applies>
- Date: YYYY-MM-DD
-->

## Align by measured ink, not by element boxes
- Why: Fred flagged hero alignment three times on 21 Dec. Boxes lined up but letters didn't: League Gothic "V" starts 3px inside its box at 180px, and `measureText().actualBoundingBoxLeft` reported 0, so it can't be trusted.
- When: any big title, header row or edge-aligned label. Pull titles left by the ink offset found by drawing the first letter off-screen and scanning pixels; re-run on resize. In reviews, hide the background and measure ink at 1440 / 1000 / 390: titles' left ink on the margin, rows share a top line and a baseline, right-edge items end on one column. More than 1px off is a bug.
- Date: 2026-12-21

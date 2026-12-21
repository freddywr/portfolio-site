#!/usr/bin/env node
// Design-rule gate. Runs in `npm run check` and in CI, so it doesn't rely on anyone remembering.
// Rules come from CLAUDE.md. To change a rule, change it here AND in CLAUDE.md, with Fred's OK.
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join, extname, relative } from "node:path";

const ROOT = process.cwd();
const SKIP = new Set(["node_modules", ".next", ".git", "out", ".vercel", "coverage", "scripts", "docs"]);
const CODE = new Set([".css", ".scss", ".ts", ".tsx", ".js", ".jsx", ".mjs", ".html", ".mdx"]);
const MB = 1024 * 1024, KB = 1024;

const RULES = [
  { name: "non-zero corner radius (rule: radius 0, no pills)",
    re: /border(?:-[a-z]+)*-radius\s*:\s*(?!0(?:px|rem|em|%)?\s*[;!}]|0\s*$)|borderRadius\s*:\s*(?!0\b|["']0(?:px)?["'])|\brounded(?!-none\b)(?:-[a-z0-9[\]]+)?(?![\w-])/gi },
  { name: "banned font (Inter/Roboto/Geist/Poppins)", re: /\b(Inter|Roboto|Geist|Poppins)\b/g },
  { name: "gradient", re: /\b(?:repeating-)?(?:linear|radial|conic)-gradient\s*\(|\bbg-gradient-/g },
  { name: "shadow", re: /\bbox-shadow\s*:\s*(?!none)|\bboxShadow\s*:|\bshadow-(?!none)[a-z0-9]/gi },
  { name: "glass / backdrop blur", re: /backdrop-filter\s*:\s*(?!none)|backdropFilter|\bbackdrop-blur/gi },
  { name: "bounce/spring easing", re: /\b(?:bounce|elastic|spring)\b|cubic-bezier\([^)]*(?:-\d|\b1\.\d)/gi },
];

const errors = [], warnings = [];
function walk(dir) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const p = join(dir, name), s = statSync(p);
    if (s.isDirectory()) { walk(p); continue; }
    const ext = extname(name).toLowerCase(), rel = relative(ROOT, p);
    if (ext === ".gif") errors.push(`${rel}: GIF file (use MP4 hover clips)`);
    if (ext === ".mp4" && s.size > 2 * MB) errors.push(`${rel}: video ${(s.size / MB).toFixed(1)} MB > 2 MB`);
    if ([".jpg", ".jpeg", ".png", ".webp", ".avif"].includes(ext)) {
      if (s.size > 800 * KB) errors.push(`${rel}: image ${Math.round(s.size / KB)} KB > 800 KB`);
      else if (s.size > 300 * KB) warnings.push(`${rel}: image ${Math.round(s.size / KB)} KB > 300 KB (ok only for full-screen stills)`);
    }
    if (!CODE.has(ext)) continue;
    const lines = readFileSync(p, "utf8").split("\n");
    lines.forEach((line, i) => {
      for (const r of RULES) { r.re.lastIndex = 0; if (r.re.test(line)) errors.push(`${rel}:${i + 1}: ${r.name}\n    ${line.trim().slice(0, 120)}`); }
    });
  }
}
walk(ROOT);

// No new packages without Fred's OK: every dependency must be on the approved list.
if (existsSync("package.json")) {
  const pkg = JSON.parse(readFileSync("package.json", "utf8"));
  const approved = new Set(JSON.parse(readFileSync("scripts/approved-packages.json", "utf8")).packages);
  for (const d of Object.keys({ ...pkg.dependencies, ...pkg.devDependencies }))
    if (!approved.has(d)) errors.push(`package.json: "${d}" is not on scripts/approved-packages.json (ask Fred first)`);
}

for (const w of warnings) console.warn("warn  " + w);
for (const e of errors) console.error("FAIL  " + e);
console.log(errors.length ? `\nDesign check failed: ${errors.length} problem(s).` : `Design check passed (${warnings.length} warning(s)).`);
process.exit(errors.length ? 1 : 0);

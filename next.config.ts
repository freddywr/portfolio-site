import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import type { NextConfig } from "next";

/** A short fingerprint of every film file, worked out while the site is built. content/versioned.ts adds it to the address. */
const fingerprints = Object.fromEntries(
  ["films", "work"].flatMap((folder) =>
    readdirSync(`public/${folder}`)
      .filter((file) => file.endsWith(".mp4"))
      .map((file) => [`/${folder}/${file}`, createHash("sha256").update(readFileSync(`public/${folder}/${file}`)).digest("hex").slice(0, 8)]),
  ),
);

// The old Framer site's film pages. Links to them, from Google or from old emails, land on the Work wall.
const oldFilmPages = [
  "hmg",
  "younglivesvscancer",
  "everyyouth",
  "huwjones",
  "relondon",
  "jakeisaac",
  "oakfurniturelandsofa",
  "oakfurniturelandrebrand",
  "vote.wales",
  "harringtons",
];

// Sent with every page and file. In order: browsers trust the file type we state, other sites only learn our
// address and not the exact page, and nobody else can show this site inside a frame on theirs.
const safetyHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  env: { FILM_FINGERPRINTS: JSON.stringify(fingerprints) },
  redirects: async () => [
    ...oldFilmPages.map((page) => ({ source: `/${page}`, destination: "/#work", permanent: true })),
    { source: "/photography", destination: "/", permanent: false }, // temporary: Playground may come back
  ],
  headers: async () => [
    { source: "/:path*", headers: safetyHeaders },
    // Without this, Vercel tells browsers to check back for every film on every visit.
    // Safe for a year, because a replaced film gets a new address.
    {
      source: "/:folder(films|work)/:file(.*\\.mp4)",
      has: [{ type: "query", key: "v" }],
      headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
    },
  ],
};

export default nextConfig;

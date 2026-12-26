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

const nextConfig: NextConfig = {
  poweredByHeader: false,
  env: { FILM_FINGERPRINTS: JSON.stringify(fingerprints) },
  // Without this, Vercel tells browsers to check back for every film on every visit.
  // Safe for a year, because a replaced film gets a new address.
  headers: async () => [
    {
      source: "/:folder(films|work)/:file(.*\\.mp4)",
      has: [{ type: "query", key: "v" }],
      headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
    },
  ],
};

export default nextConfig;

/** Every film file in public/, with its fingerprint. Worked out by next.config.ts while the site is built. */
export const fingerprints: Record<string, string> = JSON.parse(process.env.FILM_FINGERPRINTS ?? "{}");

/**
 * Adds a film file's fingerprint to its address: /films/amazon.mp4?v=1a2b3c4d.
 * Browsers may then keep films for a year (next.config.ts), and a replaced film still shows up at once.
 */
export function versioned(path: string): string {
  const fingerprint = fingerprints[path];
  return fingerprint ? `${path}?v=${fingerprint}` : path;
}

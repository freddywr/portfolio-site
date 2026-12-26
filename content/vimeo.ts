/**
 * Turns a pasted Vimeo link into the address of its player.
 * Unlisted films have a private code after the number (vimeo.com/123/abc or ?h=abc). The player needs it too.
 */
export function vimeoPlayer(link: string): string {
  const url = new URL(link);
  const [, id, code] = url.pathname.match(/\/(\d+)(?:\/([0-9a-z]+))?\/?$/i) ?? [];
  if (!/(^|\.)vimeo\.com$/.test(url.hostname) || !id) throw new Error(`Not a Vimeo film link: ${link}`);
  const player = new URL(`https://player.vimeo.com/video/${id}`);
  const hash = code ?? url.searchParams.get("h");
  if (hash) player.searchParams.set("h", hash);
  // Our own controls are on top, so Vimeo's are off. This needs the film to be on a paid Vimeo plan (Creator or up).
  for (const part of ["controls", "unmute_button", "keyboard", "title", "byline", "portrait"]) player.searchParams.set(part, "0");
  player.searchParams.set("playsinline", "1"); // iPhones: play in the page, not in the phone's own player
  player.searchParams.set("dnt", "1"); // asks Vimeo not to track visitors
  return player.href;
}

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
  player.searchParams.set("autoplay", "1");
  player.searchParams.set("dnt", "1"); // asks Vimeo not to track visitors
  return player.href;
}

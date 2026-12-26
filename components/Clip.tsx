import { fingerprints, versioned } from "@/content/versioned";

/** What each file is, so a browser can pick one without downloading it. */
const HEVC = 'video/mp4; codecs="hvc1.1.6.L150.B0"';
const H264 = "video/mp4";

/**
 * The files for one clip. The .hevc.mp4 version is about half the size at the same quality. Browsers that can't play it
 * take the plain .mp4 instead. With `waiting`, nothing is fetched until `loadClip` is called.
 */
export function ClipSources({ src, media, waiting }: { src: string; media?: string; waiting?: boolean }) {
  const small = src.replace(/\.mp4$/, ".hevc.mp4");
  const files = [...(small in fingerprints ? [{ file: small, type: HEVC }] : []), { file: src, type: H264 }];
  return files.map(({ file, type }) => (
    <source key={file} media={media} type={type} {...{ [waiting ? "data-src" : "src"]: versioned(file) }} />
  ));
}

/** Starts fetching a clip that was left waiting. Does nothing the second time. */
export function loadClip(video: HTMLVideoElement | null | undefined) {
  const waiting = video?.querySelectorAll<HTMLSourceElement>("source[data-src]");
  if (!video || !waiting?.length) return;
  for (const source of waiting) {
    source.src = source.dataset.src ?? "";
    delete source.dataset.src;
  }
  video.preload = "auto";
  video.muted = true;
  video.load();
}

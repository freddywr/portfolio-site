import { useCallback, useEffect, useRef, useState } from "react";

const VIMEO = "https://player.vimeo.com";
const EVENTS = ["play", "playing", "pause", "ended", "timeupdate", "seeked", "volumechange", "bufferstart", "bufferend"];
/** With no word from Vimeo after this long, the film is taken as blocked or missing. */
const GIVE_UP = 12_000;

type Message = {
  event?: string;
  method?: string;
  value?: unknown;
  data?: { seconds?: number; duration?: number; volume?: number; muted?: boolean; method?: string };
};

/** Someone who turns the sound off means the next film too. */
let quiet = false;

const start = { ready: false, playing: false, waiting: false, started: false, failed: false, muted: false, seconds: 0, duration: 0 };

/**
 * Drives a Vimeo film from our own buttons. It speaks the same messages as Vimeo's player SDK (@vimeo/player 2.30),
 * which would be another package and 24 KB for the few we need. The buttons follow what Vimeo reports, not what was
 * asked for, so if a browser refuses to start a film by itself the button still says Play.
 *
 * The film may be loaded before it's wanted. It starts when `open` is true and Vimeo is ready, whichever comes last.
 */
export function useVimeo(open: boolean) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [film, setFilm] = useState(start);
  const seek = useRef({ timer: 0, until: 0 });

  const send = useCallback((method: string, value?: unknown) => {
    frame.current?.contentWindow?.postMessage(value === undefined ? { method } : { method, value }, VIMEO);
  }, []);

  useEffect(() => {
    const seeking = seek.current;
    const update = (change: Partial<typeof start>) => setFilm((now) => ({ ...now, ...change }));
    const giveUp = window.setTimeout(() => setFilm((now) => (now.ready ? now : { ...now, failed: true })), GIVE_UP);

    const onMessage = ({ origin, source, data }: MessageEvent) => {
      if (origin !== VIMEO || source !== frame.current?.contentWindow) return;
      const message = read(data);
      const { seconds = 0, duration = 0, volume, muted } = message.data ?? {};
      switch (message.event ?? message.method) {
        case "ready":
          for (const event of EVENTS) send("addEventListener", event);
          for (const question of ["getDuration", "getMuted"]) send(question);
          if (quiet) send("setMuted", true);
          return update({ ready: true, failed: false });
        case "getDuration":
          return typeof message.value === "number" && update({ duration: message.value });
        case "getMuted":
          return update({ muted: message.value === true });
        case "play":
          return update({ playing: true });
        case "playing":
          return update({ playing: true, started: true, waiting: false });
        case "pause":
          return update({ playing: false, waiting: false });
        case "ended":
          return update({ playing: false, waiting: false, started: false });
        case "bufferstart":
          return update({ waiting: true });
        case "bufferend":
          return update({ waiting: false });
        case "seeked":
          seeking.until = 0;
          return;
        case "timeupdate":
          if (performance.now() < seeking.until) return; // an old time, from before the jump
          return setFilm((now) => ({ ...now, seconds, duration: duration || now.duration, started: now.started || (now.playing && seconds > 0) }));
        case "volumechange":
          return update({ muted: muted ?? volume === 0 });
        case "error":
          return message.data?.method === "ready" && update({ failed: true });
      }
    };
    addEventListener("message", onMessage);
    return () => {
      clearTimeout(giveUp);
      clearTimeout(seeking.timer);
      removeEventListener("message", onMessage);
    };
  }, [send]);

  useEffect(() => {
    if (open && film.ready) send("play");
  }, [open, film.ready, send]);

  return {
    frame,
    film,
    send,
    toggle: () => film.ready && send(film.playing ? "pause" : "play"),
    mute: () => {
      quiet = !film.muted;
      send("setMuted", quiet);
      setFilm({ ...film, muted: quiet });
    },
    /** The line moves at once. Vimeo is told when the hand rests, so a drag doesn't ask for a hundred places. */
    seekTo: (to: number) => {
      const seconds = Math.min(Math.max(to, 0), film.duration);
      setFilm({ ...film, seconds });
      clearTimeout(seek.current.timer);
      seek.current = { until: performance.now() + 1000, timer: window.setTimeout(() => send("setCurrentTime", seconds), 80) };
    },
  };
}

/** Vimeo sends objects or JSON text, depending on the browser. */
function read(data: unknown): Message {
  if (typeof data !== "string") return (data as Message | null) ?? {};
  try {
    return (JSON.parse(data) as Message | null) ?? {};
  } catch {
    return {};
  }
}

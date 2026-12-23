// The films on the home page, in the order they play (Fred, 22 Dec 2026).
// Files live in public/films/. Leave a file out if we don't have it: the page then says "Image missing"
// instead of borrowing a picture from another project. Fred supplies every file: none are in yet (22 Dec 2026).

export type Film = {
  slug: string;
  client: string;
  title: string;
  director: string;
  /** 16:9 picture. Any frame will do: `loop` fades in over it (Fred, 23 Dec 2026). */
  still?: string;
  /** Silent 1080p MP4 loop, 6 to 7 seconds. */
  loop?: string;
  /** Portrait versions for phones. Without them, phones crop the 16:9 ones. */
  phoneStill?: string;
  phoneLoop?: string;
};

export const homeFilms: Film[] = [
  {
    slug: "autotrader",
    client: "Autotrader",
    title: "Maybe It's Time",
    director: "GoshDamn",
  },
  {
    slug: "focusrite",
    client: "Focusrite",
    title: "Believe in What's Next",
    director: "Mathew Sterling",
  },
  {
    slug: "amazon",
    client: "Amazon",
    title: "Delivered With Care",
    director: "Mac Nixon",
  },
];

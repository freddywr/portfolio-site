// The films on the home page, in the order they play (Fred, 22 Dec 2026).
// Files live in public/films/. Leave a file out if we don't have it: the page then says "Image missing"
// instead of borrowing a picture from another project. Fred supplies every file: none are in yet (22 Dec 2026).

export type Film = {
  slug: string;
  client: string;
  title: string;
  director: string;
  /** The film's own shape, width divided by height. The home page shows it uncropped, full width (Fred, 23 Dec 2026). */
  ratio: number;
  /** Picture in the film's own shape. Any frame will do: `loop` fades in over it (Fred, 23 Dec 2026). */
  still?: string;
  /** Silent MP4 loop in the film's own shape, 1920 wide, 6 to 7 seconds. */
  loop?: string;
  /** Portrait versions for phones. Without them, phones crop the wide ones. */
  phoneStill?: string;
  phoneLoop?: string;
};

export const homeFilms: Film[] = [
  {
    slug: "autotrader",
    client: "Autotrader",
    title: "Maybe It's Time",
    director: "GoshDamn",
    ratio: 4448 / 3096,
  },
  {
    slug: "focusrite",
    client: "Focusrite",
    title: "Believe in What's Next",
    director: "Mathew Sterling",
    ratio: 3 / 2, // UNCONFIRMED: Fred says 3:2 or 4:3. Set it from the file when it arrives.
  },
  {
    slug: "amazon",
    client: "Amazon",
    title: "Delivered With Care",
    director: "Mac Nixon",
    ratio: 3 / 2,
  },
];

// The films on the home page, in the order they play (Fred, 22 Dec 2026).
// Files live in public/films/. Leave a file out if we don't have it: the page then says "Image missing"
// instead of borrowing a picture from another project. All three are cut from the masters and stills Fred supplied (23 Dec 2026).

export type Film = {
  slug: string;
  client: string;
  title: string;
  director: string;
  /** The film's own shape, width divided by height. The home page shows it uncropped, full width (Fred, 23 Dec 2026). */
  ratio: number;
  /** Picture in the film's own shape. Any frame will do: `loop` fades in over it (Fred, 23 Dec 2026). */
  still?: string;
  /** Silent MP4 loop in the film's own shape, 1920 wide, 6 to 7 seconds. Put a half-size HEVC copy next to it as name.hevc.mp4. */
  loop?: string;
  /** Seconds before the page moves on by itself. 6 unless the loop has an ending worth waiting for. */
  hold?: number;
  /** Portrait versions for phones. Without them, phones crop the wide ones. */
  phoneStill?: string;
  phoneLoop?: string;
  /** Only when phones show a different film, by someone else. */
  phoneDirector?: string;
};

export const homeFilms: Film[] = [
  {
    slug: "autotrader",
    client: "Autotrader",
    title: "Maybe It's Time",
    director: "GoshDamn",
    ratio: 4448 / 3096,
    still: "/films/autotrader.webp",
    loop: "/films/autotrader.mp4",
    hold: 7, // the loop runs 6.8 seconds, from the wide shot to the police (Fred, 26 Dec 2026)
    phoneStill: "/films/autotrader-phone.webp",
    phoneLoop: "/films/autotrader-phone.mp4",
  },
  {
    slug: "focusrite",
    client: "Focusrite",
    title: "Believe in What's Next",
    director: "Mathew Sterling",
    ratio: 3 / 2,
    still: "/films/focusrite.webp",
    loop: "/films/focusrite.mp4",
    phoneStill: "/films/focusrite-phone.webp",
    phoneLoop: "/films/focusrite-phone.mp4",
  },
  {
    slug: "amazon",
    client: "Amazon",
    title: "Community First",
    director: "Mac Nixon",
    ratio: 3 / 2,
    still: "/films/amazon.webp",
    loop: "/films/amazon.mp4",
    phoneStill: "/films/amazon-phone.webp",
    phoneLoop: "/films/amazon-phone.mp4",
    phoneDirector: "Josh Bennett", // phones show the Atlanta school film from the same campaign (Fred, 24 Dec 2026)
  },
];

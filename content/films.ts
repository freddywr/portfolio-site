// The films on the home page, in the order they play (Fred, 22 Dec 2026).
// Files live in public/films/. Leave a file out if we don't have it: the page then says "Image missing"
// instead of borrowing a picture from another project.

export type Film = {
  slug: string;
  client: string;
  title: string;
  director: string;
  /** 16:9 picture. It must match the first frame of `loop`. */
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
    // Nothing yet.
  },
  {
    slug: "focusrite",
    client: "Focusrite",
    title: "Believe in What's Next",
    director: "Mathew Sterling",
    // Test clip from Fred's GIF TESTS folder. Swap for the final cut.
    still: "/films/focusrite.jpg",
    loop: "/films/focusrite.mp4",
  },
  {
    slug: "amazon",
    client: "Amazon",
    title: "Delivered With Care",
    director: "Mac Nixon",
    // Test clip from Fred's GIF TESTS folder. Swap for the final cut.
    still: "/films/amazon.jpg",
    loop: "/films/amazon.mp4",
  },
];

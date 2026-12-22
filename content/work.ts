// The Work wall, in the order it shows. Files live in public/work/.
// Leave a file out if we don't have it: the tile then says "Image missing". Fred supplies every file: none are in yet (22 Dec 2026).

export type Project = {
  slug: string;
  client: string;
  title: string;
  /** 16:9 picture, 1600x900. */
  still?: string;
  /** Silent 720p MP4 that plays when a mouse is over the tile. */
  clip?: string;
  /** The film's Vimeo link, pasted as it is. Without one, the tile can't be clicked. */
  vimeo?: string;
};

export const work: Project[] = [
  { slug: "autotrader", client: "Autotrader", title: "Maybe It's Time" },
  { slug: "focusrite", client: "Focusrite", title: "Believe in What's Next" },
  { slug: "visit-wales", client: "Visit Wales", title: "A Welcome Distraction" },
  { slug: "amazon", client: "Amazon", title: "Delivered With Care" },
  { slug: "urban-outfitters", client: "Urban Outfitters", title: "EveryYouth" },
  { slug: "fender", client: "Fender", title: "The One For London" },
  { slug: "vote-wales", client: "Vote Wales", title: "Voting With Confidence" },
  { slug: "toast", client: "Toast", title: "ReLondon x Toast" },
  { slug: "hmg", client: "HMG", title: "Skills Case Study" },
];

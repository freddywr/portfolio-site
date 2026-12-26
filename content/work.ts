// The Work wall, in the order it shows. Files live in public/work/.
// Leave a file out if we don't have it: the tile then says "Image missing". Fred supplies every file: three are in (23 Dec 2026).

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
  { slug: "autotrader", client: "Autotrader", title: "Maybe It's Time", still: "/work/autotrader.webp", clip: "/work/autotrader.mp4", vimeo: "https://vimeo.com/1258049589" },
  { slug: "focusrite", client: "Focusrite", title: "Believe in What's Next", still: "/work/focusrite.webp", clip: "/work/focusrite.mp4" },
  { slug: "amazon", client: "Amazon", title: "Community First", still: "/work/amazon.webp", clip: "/work/amazon.mp4" },
  { slug: "visit-wales", client: "Visit Wales", title: "A Welcome Distraction" },
  { slug: "urban-outfitters", client: "Urban Outfitters", title: "EveryYouth" },
  { slug: "fender", client: "Fender", title: "The One For London" },
  { slug: "vote-wales", client: "Vote Wales", title: "Voting With Confidence" },
  { slug: "toast", client: "Toast", title: "ReLondon x Toast" },
  { slug: "hmg", client: "HMG", title: "Skills Case Study" },
];

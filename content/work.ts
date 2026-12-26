// The Work wall, in the order it shows. Files live in public/work/, except the clips shared with the home page.
// Leave a file out if we don't have it: the tile then says "Image missing". Fred supplies every file: fourteen are in (26 Dec 2026).

export type Project = {
  slug: string;
  client: string;
  /** Leave it out until Fred gives us the film's name: the tile then shows the client alone. */
  title?: string;
  /** 16:9 picture, 1600x900. */
  still?: string;
  /** Silent MP4 that plays when a mouse is over the tile. A home film uses its home loop, so it only downloads once (Fred, 26 Dec 2026). */
  clip?: string;
  /** The film's Vimeo link, pasted as it is. Without one, the tile can't be clicked. */
  vimeo?: string;
  /** The film's width divided by its height. Only for films squarer than 3:2: upright phones then give them a taller space. */
  shape?: number;
};

export const work: Project[] = [
  { slug: "autotrader", client: "Autotrader", title: "Maybe It's Time", still: "/work/autotrader.webp", clip: "/films/autotrader.mp4", vimeo: "https://vimeo.com/1258049589" },
  { slug: "focusrite", client: "Focusrite", title: "Believe in What's Next", still: "/work/focusrite.webp", clip: "/films/focusrite.mp4", vimeo: "https://vimeo.com/1258053870" },
  { slug: "amazon", client: "Amazon", title: "Community First", still: "/work/amazon.webp", clip: "/films/amazon.mp4", vimeo: "https://vimeo.com/1258054760" },
  { slug: "vote-wales", client: "Vote Wales", title: "Voting With Confidence", still: "/work/vote-wales.webp", clip: "/work/vote-wales.mp4", vimeo: "https://vimeo.com/1258054167" },
  { slug: "jake-isaac", client: "Jake Isaac", title: "I'm A Man", still: "/work/jake-isaac.webp", clip: "/work/jake-isaac.mp4", vimeo: "https://vimeo.com/1258061531", shape: 1 },
  { slug: "rebura", client: "Rebura", title: "A Platform That Can Keep Up", still: "/work/rebura.webp", clip: "/work/rebura.mp4", vimeo: "https://vimeo.com/1258057991" },
  { slug: "urban-outfitters", client: "Urban Outfitters", title: "EveryYouth", still: "/work/urban-outfitters.webp", clip: "/work/urban-outfitters.mp4", vimeo: "https://vimeo.com/1258058287" },
  { slug: "harringtons", client: "Harringtons", title: "No Compromise", still: "/work/harringtons.webp", clip: "/work/harringtons.mp4", vimeo: "https://vimeo.com/1258064055" },
  { slug: "westcom", client: "Westcon Comstor", title: "Delivering Your Potential", still: "/work/westcom.webp", clip: "/work/westcom.mp4", vimeo: "https://vimeo.com/1258072710" },
  { slug: "oak-furnitureland-i-win", client: "Oak Furnitureland", title: "I Win", still: "/work/oak-furnitureland-i-win.webp", clip: "/work/oak-furnitureland-i-win.mp4", vimeo: "https://vimeo.com/1258072104" },
  { slug: "oak-furnitureland-the-real-difference", client: "Oak Furnitureland", title: "The Real Difference", still: "/work/oak-furnitureland-the-real-difference.webp", clip: "/work/oak-furnitureland-the-real-difference.mp4", vimeo: "https://vimeo.com/1258072142" },
  { slug: "wellesley", client: "Wellesley", title: "Interesting Street", still: "/work/wellesley.webp", clip: "/work/wellesley.mp4", vimeo: "https://vimeo.com/1258084467" },
  { slug: "hmg", client: "HMG", title: "Can't Make A Promise", still: "/work/hmg.webp", clip: "/work/hmg.mp4", vimeo: "https://vimeo.com/1258085600" },
  { slug: "huw-jones", client: "Huw Jones", title: "What Do You See?", still: "/work/huw-jones.webp", clip: "/work/huw-jones.mp4", vimeo: "https://vimeo.com/1258087227" },
  { slug: "visit-wales", client: "Visit Wales", title: "A Welcome Distraction" },
  { slug: "fender", client: "Fender", title: "The One For London" },
  { slug: "toast", client: "Toast", title: "ReLondon x Toast" },
];

/** "Maybe It's Time, Autotrader", or the client alone while we don't have the film's name. */
export const filmName = ({ title, client }: Project) => [title, client].filter(Boolean).join(", ");

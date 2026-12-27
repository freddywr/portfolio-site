// Words and links used across the site. Only Fred's own words: nothing invented.

export const site = {
  url: "https://fredtheproducer.co.uk", // the main address: no www, same as the old site
  name: "Fred Raistrick",
  role: "Creative Producer",
  title: "Fred Raistrick – Award-Winning Creative Producer",
  description:
    "Award-winning Creative Producer. Delivering cutting-edge branded content for globally recognised brands since 2016.",
  email: "hello@fredtheproducer.co.uk",
  footerLine: "Gimme A Shout!",
  /** The words under the map, the Storm + Shelter mark and the clock. */
  strip: { place: "Cardiff, UK", making: "Making cool sh*t", time: "Local time" },
  /** The page for addresses that don't exist (app/not-found.tsx). */
  lost: { line: "Right place, wrong page", home: "Home" },
  storm: "https://stormandshelter.com",
  links: {
    linkedin: "https://www.linkedin.com/in/freddy-raistrick-89b632158/",
    instagram: "https://www.instagram.com/freddyraistrick/",
  },
};

export const menu = [
  { label: "Work", href: "#work" },
  { label: "Index", href: "#index" }, // opens over the page: components/Index.tsx
  { label: "About", href: "#about" },
  { label: "Contact", href: "#contact" },
];

/** The logos that drift past above Work, in this order (the first four are Fred's pick, 27 Dec). `size` is the logo's height against the tallest one, so they all look the same weight. Without a file, the name shows. */
export const brands: { name: string; logo?: { src: string; width: number; height: number }; size?: number }[] = [
  { name: "Autotrader", logo: { src: "/logos/autotrader.svg", width: 156, height: 20 }, size: 0.5 },
  { name: "Fender", logo: { src: "/logos/fender.svg", width: 295, height: 108 }, size: 0.8 },
  { name: "Amazon", logo: { src: "/logos/amazon.svg", width: 603, height: 182 }, size: 0.62 },
  { name: "Urban Outfitters", logo: { src: "/logos/urban-outfitters.svg", width: 2420, height: 264 }, size: 0.36 },
  { name: "Visit Wales", logo: { src: "/logos/visit-wales-dragon.webp", width: 708, height: 188 }, size: 0.8 },
  { name: "Bart", logo: { src: "/logos/bart.webp", width: 725, height: 388 }, size: 1 },
  { name: "Lily O'Brien's", logo: { src: "/logos/lily-obriens.svg", width: 540, height: 163 }, size: 0.9 },
  { name: "Oak Furnitureland", logo: { src: "/logos/oak-furnitureland.webp", width: 216, height: 140 }, size: 0.92 },
];

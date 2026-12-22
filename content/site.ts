// Words and links used across the site. Only Fred's own words: nothing invented.

export const site = {
  name: "Fred Raistrick",
  role: "Creative Producer",
  title: "Fred Raistrick – Award-Winning Creative Producer",
  description:
    "Award-winning Creative Producer. Delivering cutting-edge branded content for globally recognised brands since 2016.",
  email: "hello@fredtheproducer.co.uk",
  footerLine: "Let's Work Together",
  now: { text: "Making Cool Sh*t at Storm + Shelter", href: "https://stormandshelter.com" },
  links: {
    linkedin: "https://www.linkedin.com/in/fred-raistrick-89b632158",
    instagram: "https://www.instagram.com/freddyraistrick/",
    // Hosted by Framer: move the file into this site before the Framer plan is cancelled.
    cv: "https://framerusercontent.com/assets/QzeBTe9WVCa2taoNtOxe4VC5Pks.pdf",
  },
};

/** An item with no `href` is a page that hasn't been built yet. */
export const menu: { label: string; href?: string }[] = [
  { label: "Work", href: "#work" },
  { label: "About", href: "#about" },
  { label: "Playground" },
  { label: "Contact", href: "#contact" },
];

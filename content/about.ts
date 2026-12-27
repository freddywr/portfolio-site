// Everything on the About section, in Fred's own words from his current site.
// Pictures live in public/about/. Leave a file out if we don't have it: a photo then says "Image missing" and a logo shows as its name.

export const about = {
  intro:
    "Award-winning Creative Producer with 7+ years’ experience leading 360° end-to-end production across Social, TVCs, Radio, DOOH, OOH, and Print for globally recognised brands and high-profile talent.",
  /** At least 960px wide. */
  portrait: "/about/portrait.jpg" as string | undefined,
  chat: ["Hey what's up!", "Great to have you here", "Drop me an email if you'd like to chat!"],
  chatButton: "Send me an email",
  /** Words between *stars* are brighter. */
  background: [
    "I studied *documentary filmmaking* in Newport, South Wales on the *UK’s only specialist course*, graduating with *First Class Honours* and receiving a *Royal Television Society Award* for a film about Welsh artists and the landscapes that shaped them. While my foundation lies in documentary, I’ve spent the past seven years producing content for *globally recognised brands*, scripting campaigns, managing *multi-million-pound budgets*, and leading productions from ideation to final delivery.",
    "Today, I combine strategic oversight with hands-on production experience to deliver branded content that is *bold, culturally attuned and simply unignorable.*",
  ],
};

/** `site` adds "Visit site" to a role. Freelance has none, and Wildflame closed in 2024, so its old address could be anyone's now. */
export type Row = { years: string; title: string; place: string; tag: string; now?: boolean; site?: string };

export const experience: Row[] = [
  { years: "2026–Now", title: "Head of Production", place: "STORM+SHELTER", tag: "United Kingdom", now: true, site: "https://stormandshelter.com" },
  { years: "2025–2026", title: "Production Manager", place: "STORM+SHELTER", tag: "United Kingdom", site: "https://stormandshelter.com" },
  { years: "2021–Now", title: "Creative Producer / Post Producer", place: "Freelance", tag: "United Kingdom" },
  { years: "2019–2021", title: "Production Manager", place: "Wordley Creative", tag: "Cardiff, UK", site: "https://www.wordleycreative.com" },
  { years: "2018–2019", title: "Production Coordinator", place: "Wordley Creative", tag: "Cardiff, UK", site: "https://www.wordleycreative.com" },
  { years: "2017–2018", title: "Junior Production Coordinator", place: "PinPoint Media", tag: "Cheltenham, UK", site: "https://pinpoint-media.global" },
  { years: "2016–2017", title: "Junior Researcher", place: "Wildflame Productions", tag: "Cardiff, UK" },
];

export const education: Row[] = [
  { years: "2013–2016", title: "BA (Hons) Documentary Film & Television", place: "Newport Film School", tag: "First Class Honours" },
  { years: "2011–2013", title: "Extended Diploma in Media, Film, Video & Journalism", place: "Gloucester Film College", tag: "Distinction" },
];

export const licences: { title: string; issued: string; logo?: string }[] = [
  { title: "Clearcast Advanced Training Certificate", issued: "Issued May 2021", logo: "/about/badges/clearcast.webp" },
  { title: "Clearcast Basic Training Certificate", issued: "Issued March 2021", logo: "/about/badges/clearcast.webp" },
  { title: "APLH Level 2 Personal License Award", issued: "Issued February 2017", logo: "/about/badges/aplh.webp" },
];

export const awards: { year: string; name: string; role: string; logo?: string }[] = [
  { year: "2026", name: "Shorty Impact Award", role: "Production Manager", logo: "/about/badges/shorty.svg" },
  { year: "2020", name: "No.1 Regional Agency", role: "Production Manager", logo: "/about/badges/campaign-c.webp" },
  { year: "2019", name: "No.1 Regional Agency", role: "Production Manager", logo: "/about/badges/campaign-c.webp" },
  { year: "2019", name: "Most Memorable Brand on TV", role: "Production Manager", logo: "/about/badges/memorable.svg" },
  { year: "2018", name: "No.1 Regional Agency", role: "Production Manager", logo: "/about/badges/campaign-c.webp" },
  { year: "2017", name: "Royal Television Society Award", role: "Producer", logo: "/about/badges/rts.webp" },
];

/** Logo sizes are the file's own; it shows at half that or less, so it stays sharp. */
export type Brand = { name: string; logo?: { src: string; width: number; height: number } };

export const agencies: Brand[] = [
  { name: "Wordley", logo: { src: "/about/agencies/wordley.webp", width: 170, height: 44 } },
  { name: "Earth Minutes", logo: { src: "/about/agencies/earth-minutes.webp", width: 182, height: 71 } },
  { name: "Pinpoint Media", logo: { src: "/about/agencies/pinpoint-media.webp", width: 212, height: 55 } },
  { name: "dentsu", logo: { src: "/about/agencies/dentsu.webp", width: 170, height: 37 } },
  { name: "Carat", logo: { src: "/about/agencies/carat.webp", width: 181, height: 50 } },
  { name: "Bearhouse Media", logo: { src: "/about/agencies/bearhouse-media.webp", width: 246, height: 60 } },
  { name: "282", logo: { src: "/about/agencies/282.webp", width: 57, height: 56 } },
];

/** Every logo from the home page's strip is in here too (Fred, 27 Dec). */
export const clients: Brand[] = [
  { name: "Amazon", logo: { src: "/logos/amazon.svg", width: 603, height: 182 } },
  { name: "Fender", logo: { src: "/logos/fender.svg", width: 295, height: 108 } },
  { name: "Butcombe Brewing Co.", logo: { src: "/about/clients/butcombe-brewing-co.webp", width: 274, height: 140 } },
  { name: "Jake Isaac", logo: { src: "/about/clients/jake-isaac.webp", width: 280, height: 140 } },
  { name: "Visit Wales", logo: { src: "/logos/visit-wales-dragon.webp", width: 708, height: 188 } },
  { name: "Oldham Athletic", logo: { src: "/about/clients/oldham-athletic.svg", width: 58, height: 140 } },
  { name: "Lo Bros", logo: { src: "/about/clients/lo-bros.webp", width: 215, height: 140 } },
  { name: "Flybe", logo: { src: "/about/clients/flybe.webp", width: 280, height: 116 } },
  { name: "Toast Brewing", logo: { src: "/about/clients/toast-brewing.svg", width: 234, height: 140 } },
  { name: "Autotrader", logo: { src: "/logos/autotrader.svg", width: 312, height: 40 } },
  { name: "Pinkster Gin", logo: { src: "/about/clients/pinkster-gin.webp", width: 280, height: 88 } },
  { name: "EveryYouth", logo: { src: "/about/clients/everyyouth.webp", width: 280, height: 40 } },
  { name: "Godfathers Rugby", logo: { src: "/about/clients/godfathers-rugby.webp", width: 151, height: 140 } },
  { name: "Bart", logo: { src: "/logos/bart.webp", width: 725, height: 388 } },
  { name: "Young Lives vs Cancer", logo: { src: "/about/clients/young-lives-vs-cancer.webp", width: 266, height: 140 } },
  { name: "Theta", logo: { src: "/about/clients/theta.webp", width: 280, height: 102 } },
  { name: "Birmingham Airport", logo: { src: "/about/clients/birmingham-airport.svg", width: 280, height: 86 } },
  { name: "NoFit State Circus", logo: { src: "/about/clients/nofit-state-circus.webp", width: 280, height: 105 } },
  { name: "Lily O'Brien's", logo: { src: "/logos/lily-obriens.svg", width: 540, height: 163 } },
  { name: "Oak Furnitureland", logo: { src: "/about/clients/oak-furnitureland.webp", width: 216, height: 140 } },
  { name: "Burlesque", logo: { src: "/about/clients/burlesque.webp", width: 280, height: 36 } },
  { name: "Most Wanted", logo: { src: "/about/clients/most-wanted.webp", width: 119, height: 140 } },
  { name: "C4 Energy", logo: { src: "/about/clients/c4-energy.webp", width: 263, height: 140 } },
  { name: "Urban Outfitters", logo: { src: "/about/clients/urban-outfitters.webp", width: 280, height: 31 } },
  { name: "Breakbulk Europe", logo: { src: "/about/clients/breakbulk-europe.webp", width: 280, height: 119 } },
  { name: "VX3", logo: { src: "/about/clients/vx3.webp", width: 198, height: 140 } },
  { name: "Hyve", logo: { src: "/about/clients/hyve.svg", width: 140, height: 140 } },
  { name: "Neek Supplements", logo: { src: "/about/clients/neek-supplements.webp", width: 245, height: 140 } },
];

/** Word for word, as they were sent. */
export const testimonials: { quote: string; name: string; job: string }[] = [
  {
    quote:
      "The ease of working with Fred the quality and originality of the assets produced have exceeded expectations and as result we have now become the ‘gold standard’ in our field on this regard. This has also been reflected in the rapid growth and following on social media channels and the resultant interest and investment in the team. I would highly recommend Fred for the high quality of work and the professionalism, empathy and originality that he has brought. Overall our experience of working with Fred was excellent in all aspects.",
    name: "Garth Hannaford",
    job: "Director of Godfathers Rugby",
  },
  {
    quote:
      "Fred is undoubtedly one of the most talented individuals I’ve had the good fortune of working with. He has that rare blend of creativity and logistical nous that makes him the ideal collaborator when working on complex production projects. Fred just makes stuff happen. He is a genuine team player - conscientious, supportive and just a real pleasure to be around. I couldn’t recommend him highly enough.",
    name: "Max Evans",
    job: "Senior Creative Producer, Multiple Agency",
  },
  {
    quote:
      "I had the pleasure of working with Fred across numerous TV Ad campaigns across five years. His meticulous precision in both pre and post production is genuinely impressive. Fred is consistent, deliberate, and thrives under the pressure of tight delivery deadlines. I've seen him adapt seamlessly to ever-evolving roles, each requiring a broad and varied skillset. No matter the challenge, he throws himself in wholeheartedly and delivers a polished result that fits the clients needs.",
    name: "Elliot Riella",
    job: "Head of Online, Harbor Picture Company",
  },
  {
    quote:
      "Whether it was a practical task or a more intellectual assignment, Freddy impressed the team with his creativity and his clear enthusiasm for everything that he did. He consistently demonstrated strong editorial judgement, a willingness to take initiative, and an ability to contribute meaningfully to long-form factual content.",
    name: "Paul Islwyn Thomas",
    job: "EX Head of Arts, BBC",
  },
  {
    quote:
      "His dedication to his craft, meticulous attention to detail, and unwavering ability to oversee projects from development through to delivery are second to none. Fred empowers the team around him, builds excellent relationships with clients, talent, and vendors alike, and always ensures projects are delivered to the highest standard.",
    name: "Bradley Davis",
    job: "Production Coordinator, Expectation TV",
  },
  {
    quote:
      "I was always super impressed by his ability to juggle the often-changing demands of the client as well as our company directors. He is a highly considerate, positive leader and was able to work get the best out of his team and other colleagues. It really was a true pleasure to work with Fred and I couldn't recommend him enough!",
    name: "Davie Morgan",
    job: "Digital Media & Marketing Officer, PDR International",
  },
  {
    quote:
      "What immediately stands out about Fred is his ability to translate complex creative briefs into clear, actionable production plans. His foresight, structure, and sharp creative instincts consistently elevate every project he's involved in. If you’re looking for someone with rock-solid production instincts, creative vision, and the kind of personality that brings out the best in a team, Fred is that person.",
    name: "Ethan Rusell",
    job: "Director of Photography",
  },
  {
    quote:
      "Fred showed a deep understanding of our brand and worked with us creatively to produce content we are proud to use. Fred's work ethic and communication throughout the project made him a real pleasure to work with",
    name: "Nick Connolly",
    job: "CEO of EveryYouth",
  },
  {
    quote:
      "He consistently delivered high-quality work and creative solutions that improved our presence on social media and got us to reach our goals. If you want a reliable, innovative professional dedicated to client success, I wholeheartedly recommend Fred!",
    name: "Loretta White",
    job: "Customer Service, Legal and General",
  },
];

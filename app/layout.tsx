import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Footer } from "@/components/Footer";
import { Grain } from "@/components/Grain";
import { Header } from "@/components/Header";
import { Index } from "@/components/Index";
import { InkAlign } from "@/components/InkAlign";
import { PlayerProvider } from "@/components/Player";
import { site } from "@/content/site";
import "./globals.css";

const leagueGothic = localFont({
  src: "./fonts/LeagueGothic-400.woff2",
  weight: "400",
  display: "swap",
  variable: "--league-gothic",
});

export const metadata: Metadata = {
  title: site.title,
  description: site.description,
  metadataBase: new URL(site.url),
  alternates: { canonical: "./" }, // each page names its own address, so Google never lists the vercel.app copy
  openGraph: {
    type: "website",
    siteName: site.name,
    locale: "en_GB",
    url: "./",
    // Apple Messages plays this in the link's preview: the share picture's F, built by falling dots. WhatsApp shows the picture (opengraph-image.png).
    videos: [{ url: `${site.url}/share/f.mp4`, type: "video/mp4", width: 1200, height: 630 }],
  },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

// Rebuilt once a day, so the year in the footer is never out of date.
export const revalidate = 86400;

// Runs before the first paint, so a visitor who chose light mode never sees a black flash.
const restoreTheme = `try{if(localStorage.getItem("theme")==="light")document.documentElement.dataset.theme="light"}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" className={leagueGothic.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: restoreTheme }} />
      </head>
      <body>
        <Grain />
        <PlayerProvider>
          <Header />
          {children}
          <Footer />
          <Index />
        </PlayerProvider>
        <InkAlign />
      </body>
    </html>
  );
}

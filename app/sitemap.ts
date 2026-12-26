import type { MetadataRoute } from "next";
import { site } from "@/content/site";

/** Every page Google should list. Add a line here when the site gains a page. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: site.url }];
}

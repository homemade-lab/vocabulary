import type { MetadataRoute } from "next";
import { SITE_URL } from "./site";
import { paths } from "./words";

export default function sitemap(): MetadataRoute.Sitemap {
  return paths.map((path) => ({ url: new URL(path, SITE_URL).href }));
}

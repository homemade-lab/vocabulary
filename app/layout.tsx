import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import "@fontsource-variable/fredoka";
import "./style.css";
import Splash from "./splash";
import Pwa from "./pwa";
import {
  openGraph,
  PAPER,
  SITE_DESCRIPTION,
  SITE_KEYWORDS,
  SITE_NAME,
  SITE_TITLE,
  SITE_URL,
} from "./site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_TITLE, template: `%s | ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  keywords: SITE_KEYWORDS,
  applicationName: SITE_NAME,
  appleWebApp: { capable: true, title: SITE_NAME, statusBarStyle: "default" },
  openGraph: openGraph(SITE_TITLE, SITE_DESCRIPTION),
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: PAPER };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>
        <Splash />
        {children}
        <Pwa />
        <Analytics />
      </body>
    </html>
  );
}

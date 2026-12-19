import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import "@fontsource-variable/fredoka";
import "./style.css";

export const metadata: Metadata = {
  title: "WordYou · 单词悠",
  description: "看图跟读，适用于零基础孩子探索英语单词。",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}

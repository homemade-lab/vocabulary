import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Home from "../home";
import { openGraph, SITE_KEYWORDS } from "../site";
import { describe, parsePath, paths } from "../words";

// Every page is generated at build time; any other path is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return paths.map((path) => ({ path: path.split("/").filter(Boolean) }));
}

type Props = { params: Promise<{ path?: string[] }> };

const pathnameOf = (path?: string[]) => "/" + (path ?? []).join("/");

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const pathname = pathnameOf((await params).path);
  const view = parsePath(pathname);
  if (!view) return {};
  const { title, fullTitle, description, keywords } = describe(view);
  return {
    // The home page uses the layout's default title as is.
    ...(title && { title }),
    description,
    keywords: [...keywords, ...SITE_KEYWORDS],
    alternates: { canonical: pathname },
    openGraph: openGraph(fullTitle, description, pathname),
  };
}

export default async function Page({ params }: Props) {
  if (!parsePath(pathnameOf((await params).path))) notFound();
  return <Home />;
}

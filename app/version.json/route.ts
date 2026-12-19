export const dynamic = "force-static";

/** This build's stamp (see next.config.mjs), for 检查更新 in app/menu.tsx. */
export function GET() {
  return Response.json({ version: process.env.WORDYOU_VERSION });
}

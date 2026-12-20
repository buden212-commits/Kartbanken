import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

/** MapLibre's worker URL breaks under the Next bundler, so serve the bundled worker ourselves. */
export async function GET() {
  const filePath = path.join(
    process.cwd(),
    "node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs",
  );
  const body = await readFile(filePath);
  return new NextResponse(body, {
    headers: {
      "Content-Type": "text/javascript; charset=utf-8",
      "Cache-Control": "public, max-age=86400",
    },
  });
}

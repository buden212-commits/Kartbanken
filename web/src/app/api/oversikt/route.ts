import { NextResponse } from "next/server";
import { requireSession } from "@/lib/auth/api";
import { canAdmin } from "@/lib/auth/permissions";
import { AreaType } from "@/lib/maps/area-types";
import { mapListWhereForRole, versionVisibilityFilter } from "@/lib/maps/version-query";
import { isGeoreferencedCrs } from "@/lib/ocad/crs";
import { readTileManifest, upgradeTileManifest } from "@/lib/ocad/tile-status";
import {
  coerceRootTransform,
  mapGroundSize,
  svgBoundsToImageCorners,
  type OverviewPlacedMap,
  type OverviewSkippedMap,
} from "@/lib/overview/placement";
import { prisma } from "@/lib/prisma";
import { fileExists } from "@/lib/storage";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET() {
  try {
    const session = await requireSession();
    if (session instanceof NextResponse) return session;

    const maps = await prisma.mapFile.findMany({
      where: {
        ...mapListWhereForRole(session.user.role, canAdmin(session.user.role)),
        areaType: AreaType.ORIENTEERING,
      },
      orderBy: { title: "asc" },
      select: {
        slug: true,
        title: true,
        versions: {
          where: versionVisibilityFilter(session.user.role),
          orderBy: { versionNumber: "desc" },
          take: 1,
          select: {
            id: true,
            versionNumber: true,
            tileStatus: true,
            tileManifestPath: true,
            previewSvgPath: true,
          },
        },
      },
    });

    const placed: OverviewPlacedMap[] = [];
    const skipped: OverviewSkippedMap[] = [];

    await Promise.all(
      maps.map(async (map) => {
        const version = map.versions[0];
        if (!version) {
          skipped.push({ slug: map.slug, title: map.title, reason: "Ingen kartversion" });
          return;
        }
        if (version.tileStatus !== "READY" || !version.tileManifestPath) {
          skipped.push({
            slug: map.slug,
            title: map.title,
            reason:
              version.tileStatus === "ERROR"
                ? "Kartbilden kunde inte läsas"
                : "Kartbilden är inte klar ännu",
          });
          return;
        }

        try {
          if (!(await fileExists(version.tileManifestPath))) {
            skipped.push({
              slug: map.slug,
              title: map.title,
              reason: "Kartbilden är inte klar ännu",
            });
            return;
          }
          const manifest = await upgradeTileManifest(
            await readTileManifest(version.tileManifestPath),
            version.tileManifestPath,
            version.previewSvgPath,
          );
          const crs = manifest.crs;
          if (!isGeoreferencedCrs(crs)) {
            skipped.push({
              slug: map.slug,
              title: map.title,
              reason: "Kartan saknar georeferering",
            });
            return;
          }
          const rootTransform = coerceRootTransform(manifest.rootTransform, manifest.yFlip);
          const corners = svgBoundsToImageCorners(manifest.bounds, rootTransform, crs);
          const { widthM, areaM2 } = mapGroundSize(manifest.bounds, crs.scale);
          if (!corners || !(areaM2 > 0) || !Number.isFinite(widthM)) {
            skipped.push({
              slug: map.slug,
              title: map.title,
              reason: "Kartan saknar georeferering",
            });
            return;
          }
          placed.push({
            slug: map.slug,
            title: map.title,
            versionId: version.id,
            versionNumber: version.versionNumber,
            corners,
            bounds: manifest.bounds,
            rootTransform,
            crs,
            maxZPregen: Number.isFinite(manifest.maxZPregen) ? manifest.maxZPregen : 0,
            areaM2,
            widthM,
          });
        } catch (err) {
          console.warn("Overview manifest failed:", map.slug, err);
          skipped.push({
            slug: map.slug,
            title: map.title,
            reason: "Kartbilden kunde inte läsas",
          });
        }
      }),
    );

    placed.sort((a, b) => b.areaM2 - a.areaM2 || a.title.localeCompare(b.title, "sv"));
    skipped.sort((a, b) => a.title.localeCompare(b.title, "sv"));

    return NextResponse.json({ placed, skipped });
  } catch (err) {
    console.error("Overview failed:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Kunde inte hämta översikten" },
      { status: 500 },
    );
  }
}

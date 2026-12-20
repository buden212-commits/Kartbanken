import {
  isGeoreferencedCrs,
  mapCoordToWgs84,
  mapUnitsToMeters,
  type OcadCrsInfo,
} from "@/lib/ocad/crs";
import {
  IDENTITY_SVG_TRANSFORM,
  svgUserToGeoPoint,
  type SvgRootTransform,
} from "@/lib/ocad/svg-coords";
import type { SvgBounds } from "@/lib/ocad/svg-utils";

export type LngLat = [number, number];

/** Image corners: top-left, top-right, bottom-right, bottom-left. */
export type ImageCorners = [LngLat, LngLat, LngLat, LngLat];

export type OverviewPlacedMap = {
  slug: string;
  title: string;
  versionId: string;
  versionNumber: number;
  corners: ImageCorners;
  bounds: SvgBounds;
  rootTransform: SvgRootTransform;
  crs: OcadCrsInfo;
  maxZPregen: number;
  areaM2: number;
  widthM: number;
};

export type OverviewSkippedMap = {
  slug: string;
  title: string;
  reason: string;
};

export type OverviewResponse = {
  placed: OverviewPlacedMap[];
  skipped: OverviewSkippedMap[];
};

export type OverviewTile = {
  key: string;
  slug: string;
  url: string;
  coordinates: ImageCorners;
  areaM2: number;
};

export type LngLatBbox = {
  west: number;
  south: number;
  east: number;
  north: number;
};

const METERS_PER_PIXEL_AT_ZOOM_0 = 156543.03392;

export function coerceRootTransform(
  transform: Partial<SvgRootTransform> | null | undefined,
  yFlip: number | null | undefined,
): SvgRootTransform {
  if (
    transform &&
    typeof transform.tx === "number" &&
    typeof transform.ty === "number" &&
    typeof transform.flipY === "boolean" &&
    Number.isFinite(transform.tx) &&
    Number.isFinite(transform.ty)
  ) {
    return { tx: transform.tx, ty: transform.ty, flipY: transform.flipY };
  }
  if (typeof yFlip === "number" && Number.isFinite(yFlip)) {
    return { tx: 0, ty: yFlip, flipY: true };
  }
  return IDENTITY_SVG_TRANSFORM;
}

/** SVG viewBox corners → WGS84 image corners (top-left, top-right, bottom-right, bottom-left). */
export function svgBoundsToImageCorners(
  bounds: SvgBounds,
  transform: SvgRootTransform,
  crs: OcadCrsInfo,
): ImageCorners | null {
  if (!isGeoreferencedCrs(crs)) return null;
  const width = bounds.maxX - bounds.minX;
  const height = bounds.maxY - bounds.minY;
  if (!(width > 0) || !(height > 0)) return null;

  const points: [number, number][] = [
    [bounds.minX, bounds.minY],
    [bounds.maxX, bounds.minY],
    [bounds.maxX, bounds.maxY],
    [bounds.minX, bounds.maxY],
  ];
  const corners: LngLat[] = [];
  for (const [svgX, svgY] of points) {
    const [mapX, mapY] = svgUserToGeoPoint([svgX, svgY], transform);
    const wgs = mapCoordToWgs84(mapX, mapY, crs);
    if (!wgs) return null;
    if (Math.abs(wgs[0]) > 180 || Math.abs(wgs[1]) > 85) return null;
    corners.push(wgs);
  }
  return corners as ImageCorners;
}

export function mapGroundSize(
  bounds: SvgBounds,
  scale: number,
): { widthM: number; heightM: number; areaM2: number } {
  const widthM = mapUnitsToMeters(bounds.maxX - bounds.minX, scale);
  const heightM = mapUnitsToMeters(bounds.maxY - bounds.minY, scale);
  return { widthM, heightM, areaM2: widthM * heightM };
}

export function tileSvgBounds(bounds: SvgBounds, z: number, x: number, y: number): SvgBounds {
  const n = 2 ** z;
  const tileW = (bounds.maxX - bounds.minX) / n;
  const tileH = (bounds.maxY - bounds.minY) / n;
  const minX = bounds.minX + x * tileW;
  const minY = bounds.minY + y * tileH;
  return { minX, minY, maxX: minX + tileW, maxY: minY + tileH };
}

export function quadBbox(corners: readonly LngLat[]): LngLatBbox {
  let west = Infinity;
  let east = -Infinity;
  let south = Infinity;
  let north = -Infinity;
  for (const [lon, lat] of corners) {
    west = Math.min(west, lon);
    east = Math.max(east, lon);
    south = Math.min(south, lat);
    north = Math.max(north, lat);
  }
  return { west, south, east, north };
}

export function bboxesOverlap(a: LngLatBbox, b: LngLatBbox): boolean {
  return a.west <= b.east && a.east >= b.west && a.south <= b.north && a.north >= b.south;
}

function pointInRing(lon: number, lat: number, ring: readonly LngLat[]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i]![0];
    const yi = ring[i]![1];
    const xj = ring[j]![0];
    const yj = ring[j]![1];
    const crosses = yi > lat !== yj > lat;
    if (crosses && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

/** Smallest map under the point wins, matching draw order (larger maps sit underneath). */
export function hitTestPlaced(
  placed: readonly OverviewPlacedMap[],
  lon: number,
  lat: number,
): OverviewPlacedMap | null {
  let best: OverviewPlacedMap | null = null;
  for (const area of placed) {
    if (!pointInRing(lon, lat, area.corners)) continue;
    if (!best || area.areaM2 < best.areaM2) best = area;
  }
  return best;
}

export function tilesForViewport(
  placed: readonly OverviewPlacedMap[],
  view: LngLatBbox,
  zoom: number,
  centerLat: number,
  pixelRatio = 1,
): OverviewTile[] {
  const metersPerPixel =
    (METERS_PER_PIXEL_AT_ZOOM_0 * Math.cos((centerLat * Math.PI) / 180)) / 2 ** zoom;
  const tiles: OverviewTile[] = [];
  const sorted = [...placed].sort((a, b) => b.areaM2 - a.areaM2);
  const ratio = Math.min(3, Math.max(1, pixelRatio));

  for (const area of sorted) {
    if (!bboxesOverlap(quadBbox(area.corners), view)) continue;
    // Only tiles that already exist. Higher levels are generated on demand with a
    // white background, which would paint paper back over the basemap.
    const cap = Math.max(0, area.maxZPregen);
    const heightM = area.widthM > 0 ? area.areaM2 / area.widthM : 0;
    const spanM = Math.max(area.widthM, heightM);
    const screenPx = metersPerPixel > 0 ? (spanM / metersPerPixel) * ratio : 0;
    const z = screenPx > 512 ? Math.min(cap, Math.ceil(Math.log2(screenPx / 512))) : 0;
    const n = 2 ** z;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const svg = z === 0 ? area.bounds : tileSvgBounds(area.bounds, z, x, y);
        const coordinates = svgBoundsToImageCorners(svg, area.rootTransform, area.crs);
        if (!coordinates) continue;
        if (z > 0 && !bboxesOverlap(quadBbox(coordinates), view)) continue;
        tiles.push({
          key: `${area.slug}:${area.versionId}:${z}:${x}:${y}`,
          slug: area.slug,
          url: `/api/maps/${area.slug}/versions/${area.versionId}/tiles/${z}/${x}/${y}`,
          coordinates,
          areaM2: area.areaM2,
        });
      }
    }
  }

  return tiles;
}

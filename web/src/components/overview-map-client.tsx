"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Map, NavigationControl, setWorkerUrl, type Map as MapLibreMap } from "maplibre-gl";
import {
  createOverviewMosaicLayer,
  OVERVIEW_MOSAIC_LAYER_ID,
  type OverviewMosaicLayer,
} from "@/components/overview-mosaic-layer";
import {
  hitTestPlaced,
  quadBbox,
  tilesForViewport,
  type OverviewResponse,
} from "@/lib/overview/placement";

const STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";
const MORA_CENTER: [number, number] = [14.54, 61.0];

if (typeof window !== "undefined") {
  setWorkerUrl(new URL("/maplibre-worker", window.location.href).href);
}

const BASEMAP_OPACITY = 0.5;

const OPACITY_PROPS: Record<string, readonly string[]> = {
  background: ["background-opacity"],
  fill: ["fill-opacity"],
  line: ["line-opacity"],
  symbol: ["icon-opacity", "text-opacity"],
  raster: ["raster-opacity"],
  circle: ["circle-opacity"],
  "fill-extrusion": ["fill-extrusion-opacity"],
  hillshade: ["hillshade-opacity"],
};

const basemapOpacity = new WeakMap<MapLibreMap, number>();

/** True when every sample of the view sits inside some orienteering sheet. */
function viewCoveredByMaps(
  placed: OverviewResponse["placed"],
  west: number,
  south: number,
  east: number,
  north: number,
): boolean {
  if (placed.length === 0) return false;
  const steps = 4;
  for (let row = 0; row <= steps; row++) {
    const lat = south + ((north - south) * row) / steps;
    for (let col = 0; col <= steps; col++) {
      const lon = west + ((east - west) * col) / steps;
      if (!hitTestPlaced(placed, lon, lat)) return false;
    }
  }
  return true;
}

function setBasemapOpacity(map: MapLibreMap, opacity: number): void {
  if (basemapOpacity.get(map) === opacity) return;
  basemapOpacity.set(map, opacity);
  for (const layer of map.getStyle()?.layers ?? []) {
    if (layer.id === OVERVIEW_MOSAIC_LAYER_ID) continue;
    for (const prop of OPACITY_PROPS[layer.type] ?? []) {
      try {
        map.setPaintProperty(layer.id, prop as "fill-opacity", opacity);
      } catch {
        // Lagret saknar den här opacity-egenskapen.
      }
    }
  }
}

function labelBeforeId(map: MapLibreMap): string | undefined {
  return map
    .getStyle()
    ?.layers?.find((layer) => layer.type === "symbol" && layer.id.startsWith("label_"))?.id;
}

function syncOverlays(
  map: MapLibreMap,
  layer: OverviewMosaicLayer,
  placed: OverviewResponse["placed"],
): void {
  if (!map.isStyleLoaded()) return;
  const bounds = map.getBounds();
  setBasemapOpacity(
    map,
    viewCoveredByMaps(placed, bounds.getWest(), bounds.getSouth(), bounds.getEast(), bounds.getNorth())
      ? 0
      : BASEMAP_OPACITY,
  );
  const center = map.getCenter();
  const tiles = tilesForViewport(
    placed,
    {
      west: bounds.getWest(),
      south: bounds.getSouth(),
      east: bounds.getEast(),
      north: bounds.getNorth(),
    },
    map.getZoom(),
    center.lat,
    map.getCanvas().width / Math.max(1, map.getCanvas().clientWidth),
  );
  if (!map.getLayer(OVERVIEW_MOSAIC_LAYER_ID)) {
    map.addLayer(layer, labelBeforeId(map));
  }
  layer.setTiles(tiles);
}

export function OverviewMapClient() {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const dataRef = useRef<OverviewResponse | null>(null);
  const mosaicRef = useRef<OverviewMosaicLayer | null>(null);
  const fitted = useRef(false);
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hoverTitle, setHoverTitle] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/oversikt")
      .then(async (response) => {
        if (!response.ok) {
          const body = (await response.json().catch(() => null)) as { error?: string } | null;
          throw new Error(body?.error ?? "Kunde inte hämta översikten");
        }
        return response.json() as Promise<OverviewResponse>;
      })
      .then((body) => {
        if (!cancelled) setData(body);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Kunde inte hämta översikten");
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let removed = false;
    let map: MapLibreMap | null = null;

    const mosaic = createOverviewMosaicLayer();
    mosaicRef.current = mosaic;

    const refresh = () => {
      if (!map || removed) return;
      syncOverlays(map, mosaic, dataRef.current?.placed ?? []);
    };

    const fitOnce = () => {
      if (!map || fitted.current) return;
      const placed = dataRef.current?.placed ?? [];
      if (placed.length === 0) {
        if (dataRef.current) fitted.current = true;
        return;
      }
      const box = quadBbox(placed.flatMap((area) => area.corners));
      map.fitBounds(
        [
          [box.west, box.south],
          [box.east, box.north],
        ],
        { padding: 48, maxZoom: 13, duration: 0 },
      );
      fitted.current = true;
      refresh();
    };

    setWorkerUrl(new URL("/maplibre-worker", window.location.href).href);
    map = new Map({
      container,
      style: STYLE_URL,
      center: MORA_CENTER,
      zoom: 8,
    });
    map.addControl(new NavigationControl({ showCompass: false }), "top-right");
    mapRef.current = map;

    const resize = () => {
      map?.resize();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(container);

    map.on("load", () => {
      resize();
      fitOnce();
      refresh();
    });
    map.on("move", () => {
      if (!map || removed) return;
      if (!map.isStyleLoaded()) return;
      const bounds = map.getBounds();
      const placed = dataRef.current?.placed ?? [];
      setBasemapOpacity(
        map,
        viewCoveredByMaps(placed, bounds.getWest(), bounds.getSouth(), bounds.getEast(), bounds.getNorth())
          ? 0
          : BASEMAP_OPACITY,
      );
    });
    map.on("moveend", refresh);
    map.on("click", (event) => {
      const hit = hitTestPlaced(
        dataRef.current?.placed ?? [],
        event.lngLat.lng,
        event.lngLat.lat,
      );
      if (hit) router.push(`/maps/${hit.slug}`);
    });
    map.on("mousemove", (event) => {
      const hit = hitTestPlaced(
        dataRef.current?.placed ?? [],
        event.lngLat.lng,
        event.lngLat.lat,
      );
      const canvas = map?.getCanvas();
      if (canvas) canvas.style.cursor = hit ? "pointer" : "";
      setHoverTitle(hit?.title ?? null);
    });
    map.on("mouseout", () => {
      const canvas = map?.getCanvas();
      if (canvas) canvas.style.cursor = "";
      setHoverTitle(null);
    });

    return () => {
      removed = true;
      observer.disconnect();
      map?.remove();
      mapRef.current = null;
      mosaicRef.current = null;
    };
  }, [router]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !data) return;
    const run = () => {
      if (!fitted.current && data.placed.length > 0) {
        const box = quadBbox(data.placed.flatMap((area) => area.corners));
        map.fitBounds(
          [
            [box.west, box.south],
            [box.east, box.north],
          ],
          { padding: 48, maxZoom: 13, duration: 0 },
        );
        fitted.current = true;
      }
      const mosaic = mosaicRef.current;
      if (mosaic) syncOverlays(map, mosaic, data.placed);
    };
    if (map.isStyleLoaded()) run();
    else map.once("load", run);
  }, [data]);

  const placed = [...(data?.placed ?? [])].sort((a, b) =>
    a.title.localeCompare(b.title, "sv"),
  );
  const skipped = data?.skipped ?? [];

  return (
    <div className="mt-6 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="relative h-[70vh] min-h-[28rem] overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div ref={containerRef} className="h-full w-full" />
        {hoverTitle && (
          <div className="pointer-events-none absolute left-3 top-3 z-10 rounded-md bg-white/95 px-2.5 py-1 text-sm font-medium text-slate-800 shadow">
            {hoverTitle}
          </div>
        )}
        {!data && !error && (
          <p className="pointer-events-none absolute inset-x-0 top-3 text-center text-sm text-slate-500">
            Laddar kartor…
          </p>
        )}
        {error && (
          <p className="absolute inset-x-4 top-4 rounded-lg border border-red-200 bg-white px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}
      </div>

      <aside className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="text-sm font-semibold text-slate-900">Orienteringskartor</h2>
        {data && placed.length === 0 && skipped.length === 0 && (
          <p className="mt-3 text-sm text-slate-500">Inga orienteringsområden.</p>
        )}
        {placed.length > 0 && (
          <ul className="mt-3 max-h-[40vh] space-y-1.5 overflow-y-auto text-sm lg:max-h-[50vh]">
            {placed.map((area) => (
              <li key={area.slug}>
                <Link href={`/maps/${area.slug}`} className="link-primary">
                  {area.title}
                </Link>
              </li>
            ))}
          </ul>
        )}
        {skipped.length > 0 && (
          <div className={placed.length > 0 ? "mt-5" : "mt-3"}>
            <h3 className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Visas inte på kartan
            </h3>
            <ul className="mt-2 space-y-2 text-sm">
              {skipped.map((area) => (
                <li key={area.slug}>
                  <Link href={`/maps/${area.slug}`} className="link-primary">
                    {area.title}
                  </Link>
                  <p className="text-xs text-slate-500">{area.reason}</p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </aside>
    </div>
  );
}

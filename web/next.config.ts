import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(self), microphone=(self), geolocation=(self)",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  // Report-only först — full CSP bryter OCAD-SVG/inline scripts utan mer arbete.
  {
    key: "Content-Security-Policy-Report-Only",
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https://*.blob.vercel-storage.com https://tiles.openfreemap.org",
      "font-src 'self' data:",
      "connect-src 'self' https://*.blob.vercel-storage.com https://tiles.openfreemap.org",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  serverExternalPackages: ["ocad2geojson", "@resvg/resvg-js"],
  outputFileTracingIncludes: {
    "/hjalp/sjalvstudier": ["./src/lib/help/course-material.md"],
    "/api/maps/[slug]/versions/[id]/tiles/**": [
      "./node_modules/@img/sharp-linux-x64/**",
      "./node_modules/@img/sharp-libvips-linux-x64/**",
      "./node_modules/sharp/**",
    ],
    "/api/maps/[slug]/versions/[id]/export-geotiff": [
      "./node_modules/@img/sharp-linux-x64/**",
      "./node_modules/@img/sharp-libvips-linux-x64/**",
      "./node_modules/sharp/**",
    ],
    "/api/maps/[slug]/courses/[id]/export/pdf": [
      "./node_modules/@resvg/resvg-js/**",
      "./node_modules/@resvg/resvg-js-linux-x64-gnu/**",
      "./src/lib/ocad/fonts/**",
    ],
    "/maplibre-worker": ["./node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs"],
    "/api/maps/[slug]/versions/[id]/export-raster": [
      "./node_modules/@resvg/resvg-js/**",
      "./node_modules/@resvg/resvg-js-linux-x64-gnu/**",
      "./src/lib/ocad/fonts/**",
    ],
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "100mb",
    },
    // OCAD-filer kan vara 20+ MB — default 10 MB räcker inte
    proxyClientMaxBodySize: "100mb",
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // AVIF first (smaller than WebP for the map pictures), WebP for browsers without it.
  images: { formats: ["image/avif", "image/webp"] },
  poweredByHeader: false,
  // The blog PDFs live outside public/ and are streamed by the download route handler, so tell
  // the file tracer to ship them with it. Keys are picomatch route globs: brackets are escaped.
  outputFileTracingIncludes: {
    "/blog/\\[slug\\]/download": ["./content/blog/pdfs/**"],
  },
  // Company pages that were indexed under a slug we no longer use, sent to the company that took
  // the business over (railways keyAliases), so old search results and links still land.
  async redirects() {
    return [
      { source: "/company/stoneindia/:rest*", destination: "/company/jwl", permanent: true },
      // Renamed or re-listed: LTIMindtree is LTM, Tata Motors' cars are TMPV after the demerger,
      // Barbeque-Nation is United Foodbrands (UFBL), and Orkla India trades as ORKLAINDIA.
      { source: "/company/ltim/:rest*", destination: "/company/ltm", permanent: true },
      { source: "/company/tatamotors/:rest*", destination: "/company/tmpv", permanent: true },
      { source: "/company/barbeque/:rest*", destination: "/company/ufbl", permanent: true },
      { source: "/company/orkla/:rest*", destination: "/company/orklaindia", permanent: true },
    ];
  },
};

export default nextConfig;

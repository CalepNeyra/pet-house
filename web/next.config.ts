import type { NextConfig } from "next";

const apiOrigin = new URL(process.env.API_ORIGIN || "http://127.0.0.1:4000");
if (!["http:", "https:"].includes(apiOrigin.protocol) || apiOrigin.origin !== apiOrigin.href.slice(0, -1)) {
  throw new Error("API_ORIGIN debe ser un origen HTTP o HTTPS sin ruta.");
}

const config: NextConfig = {
  poweredByHeader: false,
  async rewrites() {
    return [{ source: "/api/:path*", destination: apiOrigin.origin + "/:path*" }];
  },
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "X-Frame-Options", value: "DENY" },
      ],
    }];
  },
};
export default config;

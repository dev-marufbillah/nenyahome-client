/** @type {import('next').NextConfig} */
const apiUrl = process.env.NEXT_PUBLIC_API_URL;
const nextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "images.pexels.com" },
    ],
  },
  // Local/preview: proxy /api/* to the Express server on localhost:4000 so the
  // browser only ever talks to the same origin. In production set
  // NEXT_PUBLIC_API_URL to the deployed server URL and this rewrite is skipped.
  async rewrites() {
    if (apiUrl) return [];
    // Better Auth routes (/api/auth/*) must stay in this Next app — never proxy them.
    return [{ source: "/api/:path((?!auth(?:/|$)).*)", destination: "http://localhost:4000/api/:path*" }];
  },
};
export default nextConfig;

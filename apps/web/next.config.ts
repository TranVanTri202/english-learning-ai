import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  transpilePackages: [
    "@english-learning/shared",
    "@english-learning/contracts",
    "@english-learning/api-client",
  ],
};

export default nextConfig;

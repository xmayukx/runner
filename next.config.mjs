/** @type {import('next').NextConfig} */
const nextConfig = {
  // a page seen in the last 30 seconds reopens without asking the server.
  // Anything that changes data must call revalidatePath, which clears this.
  experimental: { staleTimes: { dynamic: 30 } },
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "img.clerk.com",
        port: "",
      },
    ],
  },
};

export default nextConfig;

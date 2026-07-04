/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // sharp is a native dependency, so keep it external in server bundles.
  experimental: {
    serverComponentsExternalPackages: ['sharp'],
  },
};

export default nextConfig;

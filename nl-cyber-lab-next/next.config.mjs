/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Output statis agar bisa di-deploy ke GitHub Pages (Tahap 12).
  output: "export",
  images: { unoptimized: true },
};
export default nextConfig;

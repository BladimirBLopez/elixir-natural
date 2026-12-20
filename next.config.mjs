/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return [{ source: "/cuestionarios", destination: "/cuestionarios.html" }];
  },
};
export default nextConfig;

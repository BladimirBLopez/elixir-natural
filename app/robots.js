const BASE = process.env.NEXT_PUBLIC_SITE_URL || "https://elixirnatural.shop";

export default function robots() {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/checkout", "/pedido"] }],
    sitemap: BASE + "/sitemap.xml",
  };
}

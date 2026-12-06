import { getProducts } from "../lib/catalog";

export const dynamic = "force-dynamic";
const BASE = process.env.NEXT_PUBLIC_SITE_URL || "https://elixirnatural.shop";

export default async function sitemap() {
  const fijas = ["", "/tienda", "/nosotros", "/contacto"].map((r) => ({ url: BASE + r, changeFrequency: "weekly", priority: r === "" ? 1 : 0.7 }));
  let prods = [];
  try {
    const todos = await getProducts();
    prods = todos.map((p) => ({ url: BASE + "/producto/" + p.slug, changeFrequency: "weekly", priority: 0.8 }));
  } catch (e) {
    prods = [];
  }
  return [...fijas, ...prods];
}

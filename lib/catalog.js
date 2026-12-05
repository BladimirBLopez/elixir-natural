// Única puerta de datos de la tienda.
// Al conectar Neon solo se cambia este archivo; las páginas no se tocan.
import { categories, products } from "../data/provisional";

export const WHATSAPP = process.env.NEXT_PUBLIC_WHATSAPP || "59171312890";

export async function getCategories() {
  return categories;
}

export async function getProducts({ category } = {}) {
  return category ? products.filter((p) => p.categorySlug === category) : products;
}

export async function getFeatured() {
  return products.filter((p) => p.featured);
}

export async function getProduct(slug) {
  return products.find((p) => p.slug === slug) || null;
}

export function minPrice(p) {
  return Math.min(...p.variants.map((v) => v.price));
}

export function fmt(n) {
  return "Bs " + Number(n).toFixed(2).replace(/\.00$/, "");
}

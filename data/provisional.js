// PROVISIONAL: datos temporales hasta conectar Neon.
// Los precios deben venir de la base de datos, no de este archivo.
export const categories = [
  { id: 1, name: "Probióticos", slug: "probioticos" },
  { id: 2, name: "Miel y derivados", slug: "miel-y-derivados" },
  { id: 3, name: "Café", slug: "cafe" },
];

export const products = [
  {
    id: 1, categorySlug: "probioticos", name: "Kéfir de leche", slug: "kefir-de-leche",
    description: "Kéfir de leche natural, fermentado artesanalmente. Rico en probióticos. Se conserva en refrigeración.",
    image: null, coldChain: true, featured: true,
    variants: [{ id: 1, label: "1 litro", sku: "KEF-1L", price: 50 }],
  },
  {
    id: 2, categorySlug: "miel-y-derivados", name: "Miel natural", slug: "miel-natural",
    description: "Miel pura de abeja, sin aditivos ni azúcares añadidos.",
    image: null, coldChain: false, featured: true,
    variants: [
      { id: 2, label: "500 g", sku: "MIE-500", price: 35 },
      { id: 3, label: "1 kg", sku: "MIE-1K", price: 70 },
    ],
  },
  {
    id: 3, categorySlug: "miel-y-derivados", name: "Propóleo en spray", slug: "propoleo-en-spray",
    description: "Propóleo natural en spray, práctico para el cuidado de la garganta.",
    image: null, coldChain: false, featured: true,
    variants: [{ id: 4, label: "Unidad", sku: "PRO-SPR", price: 25 }],
  },
  {
    id: 4, categorySlug: "cafe", name: "Café", slug: "cafe",
    description: "Café de calidad en presentación de 250 gramos, en grano o molido.",
    image: null, coldChain: false, featured: false,
    variants: [
      { id: 5, label: "Grano 250 g", sku: "CAF-G250", price: 50 },
      { id: 6, label: "Molido 250 g", sku: "CAF-M250", price: 50 },
    ],
  },
  {
    id: 5, categorySlug: "miel-y-derivados", name: "Crema de miel", slug: "crema-de-miel",
    description: "Crema de miel suave y untable, de 200 gramos.",
    image: null, coldChain: false, featured: false,
    variants: [{ id: 7, label: "200 g", sku: "CRM-200", price: 30 }],
  },
];

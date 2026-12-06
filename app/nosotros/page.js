import Link from "next/link";
import { ogImagen } from "../../lib/og";

export async function generateMetadata() {
  const img = await ogImagen();
  const d = "Elixir Natural ofrece kéfir de leche, miel, propóleo, café y crema de miel: productos naturales y artesanales en Bolivia.";
  return {
    title: "Nosotros | Elixir Natural",
    description: d,
    alternates: { canonical: "/nosotros" },
    openGraph: { title: "Nosotros | Elixir Natural", description: d, ...(img ? { images: [img] } : {}) },
  };
}

const valores = [
  { t: "Natural", d: "Productos sin aditivos innecesarios, elaborados con ingredientes simples." },
  { t: "Artesanal", d: "Hechos con cuidado y en pequeñas cantidades para cuidar la calidad." },
  { t: "De confianza", d: "Atención directa por WhatsApp, con trato cercano y honesto." },
];

export default function Nosotros() {
  return (
    <section className="mx-auto max-w-4xl px-4 py-12">
      <p className="text-sm font-semibold uppercase tracking-widest text-honey-dark">Nosotros</p>
      <h1 className="mt-2 font-serif text-4xl font-bold text-forest">Elixir Natural</h1>
      <p className="mt-5 text-lg text-coffee/80">
        Hace tiempo ofrecemos productos naturales: kéfir de leche, miel, propóleo, café y crema de miel.
        Nuestra idea es simple: que tengas en casa alimentos buenos, frescos y de origen confiable.
      </p>
      <div className="mt-10 grid gap-4 sm:grid-cols-3">
        {valores.map((v) => (
          <div key={v.t} className="rounded-2xl border border-beige-dark bg-beige p-5">
            <h2 className="font-serif text-xl font-bold text-forest">{v.t}</h2>
            <p className="mt-2 text-sm text-coffee/80">{v.d}</p>
          </div>
        ))}
      </div>
      <Link href="/tienda" className="mt-10 inline-block rounded-full bg-forest px-6 py-3 font-semibold text-beige transition hover:bg-forest-light">
        Ver productos
      </Link>
    </section>
  );
}

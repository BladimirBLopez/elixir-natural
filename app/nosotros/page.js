import Link from "next/link";
import { Leaf, Heart, Users, ShieldCheck, ArrowRight } from "lucide-react";
import ScrollReveal from "../../components/ScrollReveal";
import { ogImagen } from "../../lib/og";
import { TIENDA_DESC } from "../../lib/textos-tienda";

export async function generateMetadata() {
  const img = await ogImagen();
  const d = "Elixir Natural: " + TIENDA_DESC;
  return {
    title: "Nosotros | Elixir Natural",
    description: d,
    alternates: { canonical: "/nosotros" },
    openGraph: { title: "Nosotros | Elixir Natural", description: d, ...(img ? { images: [img] } : {}) },
  };
}

const valores = [
  {
    icono: Leaf,
    t: "Natural",
    d: "Productos sin aditivos innecesarios. Ingredientes simples, procesos honestos.",
  },
  {
    icono: Heart,
    t: "Artesanal",
    d: "Elaborados en pequeñas cantidades, con tiempo y cuidado por la calidad.",
  },
  {
    icono: Users,
    t: "De confianza",
    d: "Atención directa por WhatsApp, con trato cercano y transparente.",
  },
  {
    icono: ShieldCheck,
    t: "Responsable",
    d: "Cadena de frío controlada. Cada producto llega fresco y en condiciones.",
  },
];

export default function Nosotros() {
  return (
    <>
      <section className="bg-gradient-to-br from-forest-dark via-forest to-forest-light text-beige">
        <div className="mx-auto max-w-4xl px-4 pb-16 pt-10">
          <p className="text-xs font-semibold uppercase tracking-widest text-honey">Nosotros</p>
          <h1 className="mt-1 font-serif text-3xl font-bold text-white md:text-4xl">
            Elixir Natural
          </h1>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-beige/80">
            Desde Samaipata y Santa Cruz, productos naturales hechos con cuidado y dedicación.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-4 py-12">
        <ScrollReveal>
          <div className="-mt-10 rounded-2xl border border-beige-dark/60 bg-white p-6 shadow-lg shadow-forest/5 md:p-8">
            <h2 className="font-serif text-2xl font-bold text-forest">Nuestra historia</h2>
            <div className="mt-4 space-y-4 text-[15px] leading-relaxed text-coffee/80">
              <p>
                Elixir Natural nació de una idea simple: que tengas en casa alimentos buenos,
                frescos y de origen confiable. Ofrecemos plantas, pan a pedido, kéfir de leche,
                miel, propóleo, café y crema de miel.
              </p>
              <p>
                Trabajamos con productores locales de Samaipata y Santa Cruz de la Sierra,
                cuidando cada paso del proceso para que recibas algo que vale la pena.
              </p>
            </div>
          </div>
        </ScrollReveal>
      </section>

      <section className="bg-beige/50 py-12">
        <div className="mx-auto max-w-4xl px-4">
          <ScrollReveal>
            <p className="text-xs font-semibold uppercase tracking-widest text-honey-dark">Lo que nos define</p>
            <h2 className="mt-1 font-serif text-2xl font-bold text-forest">Nuestros valores</h2>
          </ScrollReveal>

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {valores.map((v, i) => (
              <ScrollReveal key={v.t} delay={i % 2 === 0 ? 1 : 2}>
                <div className="rounded-2xl border border-beige-dark/40 bg-white p-5 transition hover:shadow-md">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-forest/10">
                    <v.icono size={22} className="text-forest" />
                  </div>
                  <h3 className="mt-3 font-serif text-lg font-bold text-forest">{v.t}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-coffee/70">{v.d}</p>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-4 py-12">
        <ScrollReveal>
          <p className="text-xs font-semibold uppercase tracking-widest text-honey-dark">Nuestros productores</p>
          <h2 className="mt-1 font-serif text-2xl font-bold text-forest">Marcas aliadas</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {[
              { n: "Calei", o: "Aguarrica, Samaipata", d: "Pan al horno a leña, café, miel, propóleo y plantas." },
              { n: "La Familia", o: "Santa Cruz de la Sierra", d: "Postres, bolos y empanadas integrales." },
              { n: "De la casa", o: "Santa Cruz de la Sierra", d: "Kéfir de leche y crema de miel." },
            ].map((m) => (
              <div key={m.n} className="rounded-2xl border border-beige-dark/40 bg-beige/30 p-5">
                <p className="font-serif text-lg font-bold text-forest">{m.n}</p>
                <p className="mt-0.5 text-xs font-medium text-honey-dark">{m.o}</p>
                <p className="mt-2 text-sm text-coffee/70">{m.d}</p>
              </div>
            ))}
          </div>
        </ScrollReveal>
      </section>

      <section className="bg-beige/50 py-12">
        <div className="mx-auto max-w-4xl px-4 text-center">
          <ScrollReveal>
            <h2 className="font-serif text-2xl font-bold text-forest">¿Listo para probar?</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-coffee/70">
              Mirá nuestro catálogo y hacé tu pedido. Entregamos a domicilio en Santa Cruz de la Sierra.
            </p>
            <Link
              href="/tienda"
              className="btn-primary mt-5 inline-flex items-center gap-2"
            >
              Ver productos <ArrowRight size={16} />
            </Link>
          </ScrollReveal>
        </div>
      </section>
    </>
  );
}

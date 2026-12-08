import Link from "next/link";
import { ArrowRight, Droplets, Coffee, Leaf, Milk, ShoppingBag, Snowflake, Sparkles } from "lucide-react";
import WhatsAppIcon from "../components/WhatsAppIcon";
import ProductCard from "../components/ProductCard";
import { WHATSAPP, getCategories, getProducts } from "../lib/catalog";
import { getAjustes } from "../lib/settings";
import { HERO_TITULO, HERO_TEXTO, HERO_BOTON } from "../lib/textos-inicio";

const iconos = [Milk, Droplets, Coffee, Sparkles, Leaf, Snowflake];
const DESC_CAT = {
  probioticos: "Kéfir de leche, preparado con cuidado.",
  "miel-y-derivados": "Miel, propóleo y crema de miel.",
  cafe: "Café agroecológico, molido y en grano.",
  "panaderia-y-reposteria": "Pan artesanal, postres y delicias.",
  plantas: "Plantas ornamentales de nuestro catálogo.",
  helados: "Helados artesanales.",
};

const beneficios = [
  { Icon: Leaf, t: "Productos naturales", d: "Hechos con ingredientes simples." },
  { Icon: Snowflake, t: "Kéfir refrigerado", d: "Cuidamos la cadena de frío." },
  { Icon: WhatsAppIcon, t: "Pedidos por WhatsApp", d: "Atención directa y cercana." },
];

const pasos = [
  { n: "1", t: "Elige tus productos", d: "Mira la tienda y agrega al carrito lo que quieras." },
  { n: "2", t: "Finaliza tu pedido", d: "Completa tus datos o pide directo por WhatsApp." },
  { n: "3", t: "Coordinamos la entrega", d: "Escríbenos por WhatsApp para acordar los detalles." },
];

export const metadata = { alternates: { canonical: "/" } };

export default async function Home() {
  const [cats, todos, aj] = await Promise.all([getCategories(), getProducts(), getAjustes()]);
  const featured = todos.filter((p) => p.featured);
  const fotos = featured.filter((p) => p.image).slice(0, 3);
  const wa = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent("Hola Elixir Natural, quisiera más información.")}`;
  return (
    <>
      <section className="relative overflow-hidden bg-gradient-to-br from-forest-dark via-forest to-forest-light text-beige">
        {aj.portada_url ? (
          <>
            <img src={aj.portada_url} alt="" className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 bg-forest-dark/70" />
          </>
        ) : null}
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-9 md:grid-cols-2 md:py-20">
          <div className="fade-up">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-honey">
              <Leaf size={16} /> Naturaleza en cada producto
            </p>
            <h1 className="mt-4 font-serif text-4xl font-bold leading-tight md:text-5xl">
              {aj.hero_titulo || HERO_TITULO}
            </h1>
            <p className="mt-4 max-w-md text-beige-dark">
              {aj.hero_texto || HERO_TEXTO}
            </p>
            <div className="mt-6 flex flex-wrap gap-3 md:mt-8">
              <Link href="/tienda" className="inline-flex items-center gap-2 rounded-full bg-honey px-6 py-3 text-sm font-semibold text-forest-dark transition hover:bg-honey-light active:scale-95">
                <ShoppingBag size={18} /> {aj.hero_boton || HERO_BOTON} <ArrowRight size={16} />
              </Link>
              <Link href="/nosotros" className="inline-flex items-center gap-2 rounded-full border border-beige-dark/50 px-6 py-3 text-sm font-semibold transition hover:bg-forest-light active:scale-95">
                Conoce Elixir Natural
              </Link>
            </div>
          </div>
          {fotos.length >= 3 ? (
            <div className="fade-up hidden grid-cols-3 gap-3 md:grid">
              {fotos.map((p, i) => (
                <Link key={p.id} href={`/producto/${p.slug}`} className={"block overflow-hidden rounded-2xl border border-beige/20 bg-beige shadow-xl " + (i === 1 ? "mt-6" : "")}>
                  <img src={p.image} alt={p.name} className="aspect-[3/4] w-full object-cover" />
                </Link>
              ))}
            </div>
          ) : aj.portada_url ? null : (
            <div className="fade-up relative hidden h-72 items-center justify-center md:flex">
              <div className="absolute h-64 w-64 rounded-full bg-honey/20" />
              <div className="absolute right-6 top-2 h-24 w-24 rounded-full bg-honey/30" />
              <Leaf size={140} className="relative text-honey/70" />
            </div>
          )}
        </div>
      </section>

      <section className="border-b border-beige-dark bg-beige">
        <div className="mx-auto grid max-w-6xl gap-4 px-4 py-6 sm:grid-cols-3">
          {beneficios.map(({ Icon, t, d }) => (
            <div key={t} className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-forest text-honey"><Icon size={20} /></span>
              <div>
                <p className="text-sm font-semibold text-forest">{t}</p>
                <p className="text-xs text-coffee/70">{d}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {cats.length > 0 ? (
        <section className="mx-auto max-w-6xl px-4 pt-12">
          <h2 className="font-serif text-2xl font-bold text-forest">Categorías</h2>
          <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3">
            {cats.map((c, i) => {
              const Icon = iconos[i % iconos.length];
              const desc = DESC_CAT[c.slug] || "Descubre esta categoría.";
              return (
                <Link key={c.id} href={`/tienda?categoria=${c.slug}`} className="group flex flex-col items-center gap-2 rounded-2xl border border-beige-dark bg-white p-5 text-center shadow-sm transition hover:-translate-y-1 hover:border-honey hover:shadow-md">
                  <span className="flex h-14 w-14 items-center justify-center rounded-full bg-forest text-honey transition group-hover:scale-110"><Icon size={26} /></span>
                  <span className="font-serif text-lg font-bold leading-tight text-forest">{c.name}</span>
                  <span className="text-xs text-coffee/70">{desc}</span>
                </Link>
              );
            })}
          </div>
        </section>
      ) : null}

      {featured.length > 0 ? (
        <section className="mx-auto max-w-6xl px-4 pt-12">
          <div className="flex items-end justify-between">
            <h2 className="font-serif text-2xl font-bold text-forest">Productos destacados</h2>
            <Link href="/tienda" className="flex items-center gap-1 text-sm font-semibold text-forest transition hover:text-honey-dark">
              Ver todo <ArrowRight size={16} />
            </Link>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-3">
            {featured.map((p) => <ProductCard key={p.id} p={p} ocultarDestacado />)}
          </div>
        </section>
      ) : null}

      <section className="mx-auto max-w-6xl px-4 pt-14">
        <h2 className="text-center font-serif text-2xl font-bold text-forest">Hecho con tiempo</h2>
        <p className="mx-auto mt-2 max-w-xl text-center text-sm text-coffee/80">Lo bueno no se apura. Así trabajamos cada producto.</p>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {[
            { Icon: Leaf, t: "Pan fresco", d: "Lo preparamos con ingredientes simples y se vende por unidad." },
            { Icon: Droplets, t: "Kéfir por encargo", d: "Si no hay en stock, lo preparamos: hasta 48 horas." },
            { Icon: Snowflake, t: "Entrega refrigerada", d: "El kéfir llega en frío para que conserve todo." },
          ].map(({ Icon, t, d }) => (
            <div key={t} className="rounded-2xl border border-beige-dark bg-beige p-6 text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-forest text-honey"><Icon size={22} /></span>
              <h3 className="mt-3 font-serif text-lg font-bold text-forest">{t}</h3>
              <p className="mt-1 text-sm text-coffee/80">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-14">
        <h2 className="text-center font-serif text-2xl font-bold text-forest">Cómo comprar</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {pasos.map((s) => (
            <div key={s.n} className="rounded-2xl border border-beige-dark bg-white p-6 text-center">
              <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-honey font-serif text-lg font-bold text-forest-dark">{s.n}</span>
              <h3 className="mt-3 font-serif text-lg font-bold text-forest">{s.t}</h3>
              <p className="mt-1 text-sm text-coffee/80">{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 pt-14">
        <h2 className="text-center font-serif text-2xl font-bold text-forest">Preguntas frecuentes</h2>
        <div className="mt-6 space-y-3">
          {[
            { q: "¿Cómo hago un pedido?", a: "Agrega lo que quieras al carrito y finaliza tu pedido, o escríbenos por WhatsApp." },
            { q: "¿Cuánto tarda el kéfir?", a: "Si hay en stock, se entrega normal. Si no, se prepara por encargo en hasta 48 horas." },
            { q: "¿Cómo se coordina la entrega?", a: "Después de tu pedido te escribimos por WhatsApp para acordar los detalles." },
          ].map((f) => (
            <details key={f.q} className="group rounded-2xl border border-beige-dark bg-white p-4 shadow-sm">
              <summary className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 font-semibold text-forest">{f.q}<span className="text-honey-dark transition group-open:rotate-45">+</span></summary>
              <p className="mt-2 text-sm text-coffee/80">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-14">
        <div className="flex flex-col items-center gap-4 rounded-3xl bg-forest px-6 py-10 text-center text-beige md:flex-row md:justify-between md:text-left">
          <div>
            <h2 className="font-serif text-2xl font-bold">¿Tienes dudas sobre un producto?</h2>
            <p className="mt-1 text-sm text-beige-dark">Escríbenos por WhatsApp y te ayudamos con tu pedido.</p>
          </div>
          <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-6 py-3 text-sm font-semibold text-white transition hover:opacity-90 active:scale-95">
            <WhatsAppIcon size={20} /> Escribir por WhatsApp
          </a>
        </div>
      </section>
    </>
  );
}

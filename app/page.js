import Link from "next/link";
import ProductCard from "../components/ProductCard";
import ScrollReveal from "../components/ScrollReveal";
import { ArrowRight, Droplets, Leaf, ShoppingBag, Snowflake, MessageCircle, Truck, ChevronDown } from "lucide-react";
import WhatsAppIcon from "../components/WhatsAppIcon";
import { WHATSAPP, getHomeSections, getProducts, getFeatured } from "../lib/catalog";
import { getAjustes } from "../lib/settings";
import { HERO_TITULO, HERO_TEXTO, HERO_BOTON } from "../lib/textos-inicio";

const beneficios = [
  { Icon: Leaf, t: "100% Natural", d: "Ingredientes simples y reales" },
  { Icon: Snowflake, t: "Cadena de frío", d: "Kéfir siempre refrigerado" },
  { Icon: Truck, t: "Delivery", d: "Coordinamos tu entrega" },
  { Icon: MessageCircle, t: "WhatsApp", d: "Atención directa y cercana" },
];

const pasos = [
  { n: "01", icon: ShoppingBag, t: "Elegí tus productos", d: "Explorá la tienda y sumá al carrito." },
  { n: "02", icon: MessageCircle, t: "Hacé tu pedido", d: "Completá tus datos o pedí por WhatsApp." },
  { n: "03", icon: Truck, t: "Recibí en casa", d: "Coordinamos la entrega por WhatsApp." },
];

function ColeccionProductos({ eyebrow, titulo, descripcion, href, productos, limite = 4, fondo = false }) {
  const visibles = productos.slice(0, limite);
  if (!visibles.length) return null;

  return (
    <section className={fondo ? "bg-beige/50" : ""}>
      <div className="mx-auto max-w-6xl px-4 py-14 sm:py-20">
        <ScrollReveal>
          <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-honey-dark sm:text-xs">{eyebrow}</p>
              <h2 className="mt-2 font-serif text-2xl font-bold leading-tight text-forest sm:text-3xl lg:text-4xl">{titulo}</h2>
              {descripcion && <p className="mt-2 max-w-xl text-sm leading-relaxed text-coffee/70">{descripcion}</p>}
            </div>
            <Link href={href} className="group inline-flex w-fit shrink-0 items-center gap-2 text-sm font-semibold text-forest transition hover:text-honey-dark">
              Ver colección
              <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
          </div>
        </ScrollReveal>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-5">
          {visibles.map((p, i) => (
            <ScrollReveal key={p.id} delay={Math.min(i + 1, 3)}>
              <ProductCard p={p} />
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function BannerPromocional({ eyebrow, titulo, descripcion, href, cta, image, alt }) {
  return (
    <article className="group relative overflow-hidden rounded-2xl bg-forest-dark shadow-md transition duration-500 hover:shadow-xl sm:rounded-3xl">
      <div className="relative aspect-[4/3] overflow-hidden sm:aspect-[16/9] md:aspect-[2/1]">
        {image ? (
          <>
            <img src={image} alt={alt} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-t from-forest-dark/90 via-forest-dark/40 to-transparent" />
          </>
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-forest-dark via-forest to-forest-light">
            <div className="absolute inset-0 flex items-center justify-center opacity-20">
              <Leaf size={120} className="text-honey" />
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-forest-dark/80 to-transparent" />
          </div>
        )}
        <div className="absolute inset-0 flex flex-col justify-end p-5 sm:p-7">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-honey sm:text-xs">{eyebrow}</p>
          <h3 className="mt-1.5 font-serif text-xl font-bold leading-tight text-white sm:text-2xl md:text-3xl">{titulo}</h3>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-beige-dark/90">{descripcion}</p>
          <Link href={href} className="mt-4 inline-flex w-fit items-center gap-2 rounded-full bg-honey px-5 py-2.5 text-sm font-semibold text-forest-dark transition hover:bg-honey-light active:scale-95">
            {cta} <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    </article>
  );
}

export const metadata = { alternates: { canonical: "/" } };

export default async function Home() {
  const [cats, productos, aj] = await Promise.all([
    getHomeSections(),
    getProducts(),
    getAjustes(),
  ]);

  const destacados = productos.filter((p) => p.featured).slice(0, 6);
  const slugsDestacados = new Set(destacados.map((p) => p.slug));
  const sinDestacados = (lista) => lista.filter((p) => !slugsDestacados.has(p.slug));
  const ordenarConFoto = (lista) =>
    [...lista].sort((a, b) => Number(Boolean(b.image)) - Number(Boolean(a.image)));

  const imagenBanner = (catSlug) => {
    const prod = productos.find((p) => p.categorySlug === catSlug && p.image);
    return prod ? prod.image : null;
  };

  const wa = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent("Hola Elixir Natural, quisiera más información.")}`;

  return (
    <>
      {/* Hero — SIN CAMBIOS */}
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
          {aj.portada_url ? null : (
            <div className="fade-up relative hidden h-72 items-center justify-center md:flex">
              <div className="absolute h-64 w-64 rounded-full bg-honey/20" />
              <div className="absolute right-6 top-2 h-24 w-24 rounded-full bg-honey/30" />
              <Leaf size={140} className="relative text-honey/70" />
            </div>
          )}
        </div>
      </section>

      {/* Beneficios — fondo beige */}
      <section className="bg-beige">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-3 px-4 py-6 sm:py-8 lg:grid-cols-4 lg:gap-4">
          {beneficios.map(({ Icon, t, d }) => (
            <div key={t} className="flex items-center gap-3 rounded-xl bg-white/70 px-3 py-3.5 sm:px-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-forest text-honey">
                <Icon size={18} />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold text-forest sm:text-sm">{t}</p>
                <p className="text-[10px] text-coffee/60 sm:text-xs">{d}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Destacados — fondo blanco */}
      {destacados.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-14 sm:py-20">
          <ScrollReveal>
            <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-honey-dark sm:text-xs">Selección de la casa</p>
                <h2 className="mt-2 font-serif text-2xl font-bold text-forest sm:text-3xl lg:text-4xl">Productos destacados</h2>
              </div>
              <Link href="/tienda" className="group inline-flex items-center gap-2 text-sm font-semibold text-forest transition hover:text-honey-dark">
                Ver toda la tienda <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
          </ScrollReveal>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:gap-5">
            {destacados.map((p, i) => (
              <ScrollReveal key={p.id} delay={Math.min(i + 1, 3)}>
                <ProductCard p={p} ocultarDestacado />
              </ScrollReveal>
            ))}
          </div>
        </section>
      )}

      {/* Banners especialidades — fondo beige */}
      <section className="bg-beige/60">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:py-20">
          <ScrollReveal>
            <div className="mb-8 text-center">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-honey-dark sm:text-xs">Especialidades</p>
              <h2 className="mt-2 font-serif text-2xl font-bold text-forest sm:text-3xl lg:text-4xl">Hecho artesanalmente</h2>
            </div>
          </ScrollReveal>
          <div className="grid gap-4 sm:gap-5 lg:grid-cols-2">
            <ScrollReveal delay={1}>
              <BannerPromocional
                eyebrow="Horneado a leña"
                titulo="Panadería artesanal"
                descripcion="Roscas, chimas y empanadas hechas en Samaipata. Entregas desde el sábado."
                href="/tienda?categoria=panaderia-y-reposteria"
                cta="Ver panadería"
                image={imagenBanner("panaderia-y-reposteria")}
                alt="Panadería artesanal de Elixir Natural"
              />
            </ScrollReveal>
            <ScrollReveal delay={2}>
              <BannerPromocional
                eyebrow="A pedido"
                titulo="Postres frescos"
                descripcion="Cheesecake, tres leches y bolos, preparados con 48 horas de anticipación."
                href="/tienda?categoria=postres"
                cta="Encargar postre"
                image={imagenBanner("postres")}
                alt="Postre artesanal de Elixir Natural"
              />
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* Colecciones por categoría — alternando fondos */}
      {cats.map((s, i) => (
        <ColeccionProductos
          key={s.id}
          eyebrow="Elixir Natural"
          titulo={s.name}
          descripcion={s.desc || ""}
          href={s.href}
          productos={ordenarConFoto(sinDestacados(productos.filter((p) => p.categorySlug === s.slug)))}
          fondo={i % 2 === 1}
        />
      ))}

      {/* Cómo comprar — fondo oscuro */}
      <section className="bg-forest-dark">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:py-20">
          <ScrollReveal>
            <div className="text-center">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-honey sm:text-xs">Simple y directo</p>
              <h2 className="mt-2 font-serif text-2xl font-bold text-beige sm:text-3xl lg:text-4xl">Cómo comprar</h2>
            </div>
          </ScrollReveal>
          <div className="mt-8 grid gap-4 sm:mt-10 md:grid-cols-3 md:gap-6">
            {pasos.map((s, i) => (
              <ScrollReveal key={s.n} delay={i + 1}>
                <div className="rounded-2xl border border-beige/10 bg-white/[0.06] p-6 text-center backdrop-blur-sm">
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-honey text-forest-dark">
                    <s.icon size={22} />
                  </span>
                  <span className="mt-3 block font-serif text-xs font-bold text-honey/60">Paso {s.n}</span>
                  <h3 className="mt-1 font-serif text-lg font-bold text-beige">{s.t}</h3>
                  <p className="mt-1.5 text-sm text-beige-dark/70">{s.d}</p>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ — fondo blanco */}
      <section className="mx-auto max-w-2xl px-4 py-14 sm:py-20">
        <ScrollReveal>
          <h2 className="text-center font-serif text-2xl font-bold text-forest sm:text-3xl">Preguntas frecuentes</h2>
        </ScrollReveal>
        <div className="mt-8 divide-y divide-beige-dark/50 rounded-2xl border border-beige-dark/50 bg-white shadow-sm">
          {[
            { q: "¿Cómo hago un pedido?", a: "Agregá lo que quieras al carrito y finalizá tu pedido, o escribinos por WhatsApp." },
            { q: "¿Cuánto tarda el kéfir a pedido?", a: "Si está disponible, se entrega normal. Si no, lo preparamos en 24 a 48 horas." },
            { q: "¿Cómo se coordina la entrega?", a: "Entregamos en Santa Cruz. Te escribimos por WhatsApp para acordar la hora y el costo del envío. También puedes recoger tu pedido." },
            { q: "¿La panadería se puede pedir cualquier día?", a: "Sí. Si pides hasta el viernes, se elabora ese sábado y lo recibes desde el sábado en la tarde. Para entrega a domicilio se paga antes; si lo recoges, puedes pagar al recoger." },
          ].map((f) => (
            <details key={f.q} className="group px-5 py-4">
              <summary className="flex cursor-pointer items-center justify-between gap-3 text-sm font-semibold text-forest sm:text-base">
                {f.q}
                <ChevronDown size={18} className="shrink-0 text-coffee/40 transition-transform duration-300 group-open:rotate-180" />
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-coffee/70">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* CTA WhatsApp */}
      <section className="bg-beige/60 px-4 pb-10 pt-4 sm:pb-16">
        <ScrollReveal>
          <div className="relative mx-auto max-w-6xl overflow-hidden rounded-2xl bg-forest px-6 py-10 text-center sm:rounded-3xl sm:px-10 sm:py-14">
            <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-honey/10" />
            <div className="absolute -bottom-6 -left-6 h-28 w-28 rounded-full bg-honey/5" />
            <div className="relative">
              <h2 className="font-serif text-2xl font-bold text-beige sm:text-3xl lg:text-4xl">¿Tenés dudas?</h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-beige-dark/80">
                Escribinos por WhatsApp y te ayudamos a elegir o coordinar tu pedido.
              </p>
              <a href={wa} target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#25D366] px-7 py-3.5 text-sm font-semibold text-white shadow-lg transition hover:shadow-xl hover:brightness-110 active:scale-95">
                <WhatsAppIcon size={20} /> Escribir por WhatsApp
              </a>
            </div>
          </div>
        </ScrollReveal>
      </section>
    </>
  );
}

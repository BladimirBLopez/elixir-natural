import Link from "next/link";
import ProductCard from "../components/ProductCard";
import { ArrowRight, Droplets, Leaf, ShoppingBag, Snowflake } from "lucide-react";
import WhatsAppIcon from "../components/WhatsAppIcon";
import { WHATSAPP, getHomeCategories, getProducts } from "../lib/catalog";
import { getAjustes } from "../lib/settings";
import { HERO_TITULO, HERO_TEXTO, HERO_BOTON } from "../lib/textos-inicio";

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
  { Icon: ShoppingBag, t: "Pedidos por encargo", d: "Panadería y postres con anticipación." },
];

const pasos = [
  { n: "1", t: "Elige tus productos", d: "Mira la tienda y agrega al carrito lo que quieras." },
  { n: "2", t: "Finaliza tu pedido", d: "Completa tus datos o pide directo por WhatsApp." },
  { n: "3", t: "Coordinamos la entrega", d: "Escríbenos por WhatsApp para acordar los detalles." },
];

function ColeccionProductos({
  eyebrow,
  titulo,
  descripcion,
  href,
  productos,
  limite = 4,
}) {
  const visibles = productos.slice(0, limite);

  if (!visibles.length) return null;

  return (
    <section className="mx-auto max-w-6xl border-t border-beige-dark/70 px-4 pt-12 sm:pt-16">
      <div className="mb-7 flex flex-col gap-5 border-b border-beige-dark/70 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <div className="flex items-center gap-3">
            <span className="h-px w-8 bg-honey-dark" />
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-honey-dark sm:text-xs">
              {eyebrow}
            </p>
          </div>

          <h2 className="mt-3 font-serif text-[1.75rem] font-bold leading-tight text-forest sm:text-3xl lg:text-4xl">
            {titulo}
          </h2>

          <p className="mt-2 max-w-xl text-sm leading-6 text-coffee/75 sm:text-base">
            {descripcion}
          </p>
        </div>

        <Link
          href={href}
          className="group inline-flex min-h-[42px] w-fit shrink-0 items-center gap-2 rounded-full border border-forest/20 bg-white px-4 py-2 text-sm font-semibold text-forest transition duration-300 hover:border-honey hover:bg-beige"
        >
          Ver colección
          <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-1" />
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-5">
        {visibles.map((p) => (
          <ProductCard key={p.id} p={p} />
        ))}
      </div>
    </section>
  );
}

function BannerPromocional({
  eyebrow,
  titulo,
  descripcion,
  href,
  cta,
  image,
  alt,
}) {
  return (
    <article className="group grid overflow-hidden rounded-3xl border border-beige-dark bg-beige shadow-sm transition duration-300 hover:shadow-lg md:grid-cols-[0.9fr_1.1fr]">
      <div className="relative aspect-[16/9] overflow-hidden bg-forest/10 md:aspect-auto md:min-h-[250px]">
        {image ? (
          <img
            src={image}
            alt={alt}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <Leaf size={64} className="text-honey/60" />
          </div>
        )}
      </div>

      <div className="flex flex-col items-start justify-center p-5 sm:p-7">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-honey-dark">
          {eyebrow}
        </p>

        <h3 className="mt-2 font-serif text-2xl font-bold leading-tight text-forest sm:text-3xl">
          {titulo}
        </h3>

        <p className="mt-3 text-sm leading-relaxed text-coffee/80">
          {descripcion}
        </p>

        <Link
          href={href}
          className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-honey px-5 py-3 text-sm font-semibold text-forest-dark transition hover:bg-honey-light active:scale-95"
        >
          {cta}
          <ArrowRight size={16} />
        </Link>
      </div>
    </article>
  );
}

export const metadata = { alternates: { canonical: "/" } };

export default async function Home() {
  const [cats, productos, aj] = await Promise.all([
    getHomeCategories(),
    getProducts(),
    getAjustes(),
  ]);

  const destacados = productos.filter((p) => p.featured);

  const destacadosHome = destacados
    .filter((p) => p.slug !== "pan-2")
    .slice(0, 4);

  const slugsDestacadosHome = new Set(
    destacadosHome.map((p) => p.slug)
  );

  const sinDestacados = (lista) =>
    lista.filter((p) => !slugsDestacadosHome.has(p.slug));

  const ordenarConFoto = (lista) =>
    [...lista].sort(
      (a, b) => Number(Boolean(b.image)) - Number(Boolean(a.image))
    );

  const plantas = ordenarConFoto(
    productos.filter((p) => p.categorySlug === "plantas")
  );

  const colmena = ordenarConFoto(
    sinDestacados(
      productos.filter(
        (p) => p.categorySlug === "miel-y-derivados" && p.slug !== "pan-2"
      )
    )
  );

  const otros = ordenarConFoto(
    sinDestacados(
      productos.filter(
        (p) =>
          ["cafe", "probioticos", "helados"].includes(p.categorySlug) &&
          p.slug !== "cheesecake-de-frutos-rojos-por-pedido"
      )
    )
  );
  const imagenPanaderia =
    productos.find(
      (p) => p.slug === "empanadas-integrales-con-queso-ricota" && p.image
    )?.image || null;

  const imagenPostre =
    productos.find(
      (p) => p.slug === "postre-tres-leches" && p.image
    )?.image || null;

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
          {aj.portada_url ? null : (
            <div className="fade-up relative hidden h-72 items-center justify-center md:flex">
              <div className="absolute h-64 w-64 rounded-full bg-honey/20" />
              <div className="absolute right-6 top-2 h-24 w-24 rounded-full bg-honey/30" />
              <Leaf size={140} className="relative text-honey/70" />
            </div>
          )}
        </div>
      </section>

      <section className="border-b border-beige-dark bg-beige">
        <div className="mx-auto grid max-w-6xl gap-4 px-4 py-6 sm:grid-cols-2 lg:grid-cols-4">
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
        <section className="mx-auto max-w-6xl px-4 pt-16 sm:pt-20">
          <div className="mb-6">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-honey-dark">
              Elige lo que te gusta
            </p>
            <h2 className="mt-2 font-serif text-3xl font-bold text-forest sm:text-4xl">
              Explora por categoría
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-coffee/75">
              Productos naturales para acompañar tu día, preparados y seleccionados con cuidado.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5">
            {cats.map((c) => (
              <Link
                key={c.id}
                href={`/tienda?categoria=${c.slug}`}
                className="group relative isolate aspect-[4/5] overflow-hidden rounded-2xl bg-forest shadow-sm ring-1 ring-black/5 transition duration-300 hover:-translate-y-1 hover:shadow-xl sm:aspect-[5/4]"
              >
                {c.image ? (
                  <img
                    src={c.image}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-110"
                  />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Leaf size={52} className="text-honey/50" />
                  </div>
                )}

                <div className="absolute inset-0 bg-gradient-to-t from-forest-dark/95 via-forest-dark/25 to-transparent" />

                <div className="absolute inset-x-0 bottom-0 p-3 sm:p-5">
                  <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-honey sm:text-xs">
                    Elixir Natural
                  </span>
                  <h3 className="mt-1 font-serif text-base font-bold leading-tight text-white sm:text-2xl">
                    {c.name}
                  </h3>
                  <p className="mt-1 text-[11px] leading-relaxed text-white/80 sm:text-sm">
                    {DESC_CAT[c.slug] || "Descubre esta categoría."}
                  </p>
                  <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-honey sm:text-sm">
                    Ver productos
                    <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ) : null}


      {destacadosHome.length > 0 ? (
        <section className="mx-auto max-w-6xl px-4 pt-16 sm:pt-20">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-honey-dark">
                Selección de la casa
              </p>
              <h2 className="mt-2 font-serif text-3xl font-bold text-forest sm:text-4xl">
                Productos destacados
              </h2>
              <p className="mt-2 text-sm text-coffee/75">
                Descubre nuestros productos favoritos y elige los tuyos.
              </p>
            </div>
            <Link href="/tienda" className="inline-flex items-center gap-2 text-sm font-semibold text-forest hover:text-honey-dark">
              Ver toda la tienda <ArrowRight size={16} />
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3">
            {destacadosHome.map((p) => (
              <ProductCard key={p.id} p={p} ocultarDestacado />
            ))}
          </div>
        </section>
      ) : null}

      <section className="mx-auto max-w-6xl px-4 pt-16 sm:pt-20">
        <div className="mb-7 text-center">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-honey-dark">
            Especialidades de la casa
          </p>
          <h2 className="mt-2 font-serif text-3xl font-bold text-forest sm:text-4xl">
            Hecho artesanalmente para disfrutar
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-coffee/75">
            Sabores preparados con dedicación, para compartir momentos especiales.
          </p>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <BannerPromocional
            eyebrow="Horneado artesanal"
            titulo="Panadería para compartir"
            descripcion="Roscas, chimas y empanadas elaboradas artesanalmente. Coordinamos las entregas para los sábados."
            href="/tienda?categoria=panaderia-y-reposteria"
            cta="Ver panadería"
            image={imagenPanaderia}
            alt="Empanadas artesanales de Elixir Natural"
          />

          <BannerPromocional
            eyebrow="Un momento especial"
            titulo="Postres por encargo"
            descripcion="Preparaciones frescas y deliciosas. Solicita tu postre con 48 horas de anticipación."
            href="/producto/postre-tres-leches"
            cta="Encargar postre"
            image={imagenPostre}
            alt="Postre artesanal de Elixir Natural"
          />
        </div>
      </section>

      <ColeccionProductos
        eyebrow="Naturaleza en tu hogar"
        titulo="Plantas ornamentales"
        descripcion="Descubre nuestras plantas y dale un toque natural a tus espacios."
        href="/tienda?categoria=plantas"
        productos={plantas}
      />

      <ColeccionProductos
        eyebrow="De la naturaleza"
        titulo="Productos de la colmena"
        descripcion="Miel, propóleo y otros productos que nos ofrece la colmena."
        href="/tienda?categoria=miel-y-derivados"
        productos={colmena.filter((p) => p.image)}
      />

      <ColeccionProductos
        eyebrow="Más para disfrutar"
        titulo="Café y productos frescos"
        descripcion="Conoce otras opciones naturales y artesanales de nuestro catálogo."
        href="/tienda"
        productos={otros}
      />

      <section className="mx-auto max-w-6xl px-4 pt-16 sm:pt-20">
        <h2 className="text-center font-serif text-3xl font-bold text-forest sm:text-4xl">Hecho con tiempo</h2>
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

      <section className="mx-auto max-w-6xl px-4 pt-16 sm:pt-20">
        <h2 className="text-center font-serif text-3xl font-bold text-forest sm:text-4xl">Cómo comprar</h2>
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

      <section className="mx-auto max-w-3xl px-4 pt-16 sm:pt-20">
        <h2 className="text-center font-serif text-3xl font-bold text-forest sm:text-4xl">Preguntas frecuentes</h2>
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

      <section className="mx-auto max-w-6xl px-4 pt-16 sm:pt-20">
        <div className="flex flex-col items-center gap-4 rounded-3xl bg-forest px-6 py-10 text-center text-beige md:flex-row md:justify-between md:text-left">
          <div>
            <h2 className="font-serif text-3xl font-bold sm:text-4xl">¿Tienes dudas sobre un producto?</h2>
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

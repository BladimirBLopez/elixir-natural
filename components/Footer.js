import Link from "next/link";

export default function Footer() {
  return (
    <footer className="mt-16 bg-forest text-beige">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 md:grid-cols-3">
        <div>
          <h3 className="font-serif text-2xl font-bold">Elixir <span className="text-honey">Natural</span></h3>
          <p className="mt-3 text-sm text-beige-dark">Productos naturales hechos con cuidado: kéfir, miel, propóleo, café y más.</p>
        </div>
        <div>
          <h4 className="font-semibold text-honey">Tienda</h4>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link href="/tienda" className="hover:text-honey">Catálogo</Link></li>
            <li><Link href="/nosotros" className="hover:text-honey">Nosotros</Link></li>
            <li><Link href="/contacto" className="hover:text-honey">Contacto</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold text-honey">Contacto</h4>
          <ul className="mt-3 space-y-2 text-sm">
            <li>WhatsApp: 71312890</li>
            <li>leiva.wc@gmail.com</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-forest-light py-4 text-center text-xs text-beige-dark">
        © {new Date().getFullYear()} Elixir Natural. Todos los derechos reservados.
      </div>
    </footer>
  );
}

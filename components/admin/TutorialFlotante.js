"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

const MODULOS = [
  { id: "inicio", rutas: ["/admin"], titulo: "Inicio", icono: "🏠", pasos: [
    "El panel de inicio resume cómo va el negocio.",
    "La campana muestra avisos importantes.",
    "Usa el menú para entrar a cada módulo.",
  ]},
  { id: "pedidos", rutas: ["/admin/pedidos"], titulo: "Pedidos", icono: "📦", pasos: [
    "Aquí aparecen los pedidos de la tienda.",
    "Abre un pedido para ver cliente, productos y pago.",
    "Registra el pago cuando el cliente pague.",
    "Avísale al cliente por WhatsApp desde el mismo pedido.",
    "Usa «Preparar» para ver y imprimir lo que hay que armar.",
    "Marca el pedido como enviado al despacharlo.",
  ]},
  { id: "productos", rutas: ["/admin/productos"], titulo: "Productos", icono: "🌿", pasos: [
    "Pulsa «Nuevo» para crear un producto: nombre, categoría y descripción.",
    "Agrega las presentaciones (tamaños) con su precio.",
    "Sube la foto principal y fotos extra.",
    "Guarda y revisa cómo se ve en la tienda.",
    "Para editar, abre el producto desde la lista.",
  ]},
  { id: "secciones", rutas: ["/admin/productos/secciones"], titulo: "Secciones", icono: "🗂️", pasos: [
    "Las secciones controlan qué productos se muestran destacados en la tienda.",
    "Elige la sección y agrega o quita productos.",
    "Guarda y revisa la página de inicio.",
  ]},
  { id: "inventario", rutas: ["/admin/inventario"], titulo: "Inventario", icono: "📋", pasos: [
    "Aquí ves el stock de cada producto por lotes.",
    "Registra un lote nuevo cuando produzcas o recibas mercadería.",
    "Cuenta el stock físico y ajusta diferencias.",
    "Registra mermas y pérdidas para que el stock sea real.",
    "Puedes usar la cámara para escanear códigos.",
  ]},
  { id: "compras", rutas: ["/admin/compras"], titulo: "Compras", icono: "🛒", pasos: [
    "Registra aquí lo que compras a proveedores.",
    "Agrega los productos, cantidades y costos.",
    "Al guardar, el stock y los costos se actualizan.",
    "Si te equivocas, anula la compra y vuelve a registrarla.",
  ]},
  { id: "finanzas", rutas: ["/admin/finanzas"], titulo: "Finanzas", icono: "💰", pasos: [
    "Revisa ventas, gastos y ganancia.",
    "Registra cada gasto (transporte, empaques, etc.).",
    "Si un gasto está mal, anúlalo.",
    "Gestiona las marcas desde su panel.",
  ]},
  { id: "venta", rutas: ["/admin/venta-rapida"], titulo: "Venta rápida", icono: "⚡", pasos: [
    "Úsala para ventas en persona (mostrador).",
    "Busca o escanea el producto y agrega cantidad.",
    "Confirma la venta: descuenta el stock automáticamente.",
  ]},
  { id: "clientes", rutas: ["/admin/clientes"], titulo: "Clientes", icono: "👥", pasos: [
    "Lista de clientes que han comprado.",
    "Úsala para consultar sus datos y contactarlos.",
  ]},
  { id: "config", rutas: ["/admin/configuracion"], titulo: "Configuración", icono: "⚙️", pasos: [
    "Ajustes generales de la tienda.",
    "Cambia solo lo que entiendas; se aplica a toda la tienda.",
  ]},
  { id: "cuenta", rutas: ["/admin/cuenta", "/admin/usuarios", "/admin/cambiar-clave"], titulo: "Cuenta y usuarios", icono: "🔐", pasos: [
    "En «Cuenta» ves tus datos.",
    "Cambia tu clave cada cierto tiempo.",
    "En «Usuarios» creas o administras al personal.",
    "Nunca compartas tu clave.",
  ]},
  { id: "cloudinary", rutas: [], titulo: "Cloudinary", icono: "🖼️", pasos: [
    "Las fotos se guardan en Cloudinary, no en el proyecto.",
    "Al subir una foto, solo se guarda su URL en la base de datos.",
    "Usa fotos cuadradas y livianas para que la tienda cargue rápido.",
    "Para borrar o revisar fotos: cloudinary.com → Media Library.",
  ]},
  { id: "neon", rutas: [], titulo: "Neon (SQL)", icono: "🗄️", pasos: [
    "Los datos viven en Neon (PostgreSQL).",
    "Entra a console.neon.tech → tu proyecto → SQL Editor.",
    "Tablas principales: products, variants, batches, orders, order_items, payments, customers, expenses.",
    "Para consultar: SELECT * FROM orders ORDER BY id DESC LIMIT 10;",
    "Antes de UPDATE o DELETE: pon siempre WHERE y prueba antes con SELECT.",
    "Los archivos de la carpeta db/ son los scripts SQL del proyecto.",
  ]},
  { id: "publicar", rutas: [], titulo: "GitHub y Vercel", icono: "🚀", pasos: [
    "El código está en GitHub (BladimirBLopez/elixir-natural).",
    "Cada git push a main publica automáticamente en Vercel.",
    "Revisa el estado en vercel.com → Deployments.",
    "Si falla, abre el deploy y lee el Build Log.",
    "Las claves secretas van en Vercel → Settings → Environment Variables.",
  ]},
  { id: "termux", rutas: [], titulo: "Termux", icono: "📱", pasos: [
    "Entra al proyecto: cd /storage/emulated/0/proyectos/elixir-natural",
    "Revisa cambios: git status",
    "Agrega solo lo que terminaste: git add ruta/del/archivo",
    "Guarda: git commit -m \"descripción del cambio\"",
    "Publica: git push origin main",
    "No subas archivos .bak ni .env.",
  ]},
];

export default function TutorialFlotante() {
  const pathname = usePathname();
  const [abierto, setAbierto] = useState(false);
  const [activo, setActivo] = useState(MODULOS[0].id);

  useEffect(() => {
    if (!abierto || !pathname) return;
    let mejor = null;
    let largo = -1;
    for (const m of MODULOS) {
      for (const r of m.rutas) {
        const coincide = pathname === r || pathname.startsWith(r + "/");
        if (coincide && r.length > largo) { mejor = m; largo = r.length; }
      }
    }
    if (mejor) setActivo(mejor.id);
  }, [abierto, pathname]);

  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") setAbierto(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const modulo = MODULOS.find((m) => m.id === activo) || MODULOS[0];

  return (
    <div className="print:hidden">
      {abierto && (
        <div
          role="dialog"
          aria-label="Tutorial del panel"
          className="fixed bottom-24 right-4 z-50 flex max-h-[70vh] w-[calc(100vw-2rem)] max-w-md flex-col overflow-hidden rounded-2xl bg-cream shadow-2xl ring-1 ring-black/10"
        >
          <div className="flex items-center justify-between bg-forest px-4 py-3 text-cream">
            <h2 className="font-semibold">Tutorial del panel</h2>
            <button onClick={() => setAbierto(false)} aria-label="Cerrar" className="text-2xl leading-none">×</button>
          </div>
          <div className="flex gap-2 overflow-x-auto border-b border-black/10 p-2">
            {MODULOS.map((m) => (
              <button
                key={m.id}
                onClick={() => setActivo(m.id)}
                className={"whitespace-nowrap rounded-full px-3 py-1 text-sm " + (m.id === activo ? "bg-forest text-cream" : "bg-beige text-coffee")}
              >
                {m.icono} {m.titulo}
              </button>
            ))}
          </div>
          <div className="overflow-y-auto p-4">
            <h3 className="mb-3 text-lg font-semibold text-coffee">{modulo.icono} {modulo.titulo}</h3>
            <ol className="space-y-3">
              {modulo.pasos.map((paso, i) => (
                <li key={i} className="flex gap-3 text-sm text-coffee">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-honey-light font-semibold text-coffee-dark">{i + 1}</span>
                  <span className="break-words">{paso}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
      <button
        onClick={() => setAbierto((v) => !v)}
        aria-label="Abrir tutorial"
        className="fixed bottom-4 right-4 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-forest text-2xl text-cream shadow-lg"
      >
        {abierto ? "×" : "?"}
      </button>
    </div>
  );
}

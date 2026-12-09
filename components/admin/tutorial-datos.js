// grupo: "panel" = recorrido con resaltado | "guia" = guía técnica
// sel = selector CSS | ver = texto visible que empieza así
export const TOURS = [
  { id: "inicio", grupo: "panel", ruta: "/admin", titulo: "Primeros pasos", icono: "home", pasos: [
    { titulo: "Bienvenido", texto: "Te muestro lo básico del panel en menos de un minuto." },
    { titulo: "Menú inferior", texto: "Desde aquí saltas rápido entre Inicio, Pedidos, Vender y Productos.", sel: 'a[href="/admin/pedidos"]' },
    { titulo: "Vender", texto: "El botón verde del centro abre la venta rápida para ventas en mostrador.", sel: 'a[href="/admin/venta-rapida"]' },
    { titulo: "Menú completo", texto: "El botón ☰ abre todos los módulos: inventario, compras, finanzas, clientes y más.", sel: "header button" },
    { titulo: "Avisos", texto: "La campana te avisa de lo importante, como pedidos nuevos o stock bajo.", sel: '[aria-label*="viso" i], [aria-label*="otific" i]' },
  ]},
  { id: "venta", grupo: "panel", ruta: "/admin/venta-rapida", titulo: "Venta rápida", icono: "zap", pasos: [
    { titulo: "Para ventas en mostrador", texto: "Aquí vendes en persona y el stock baja solo." },
    { titulo: "Escanear código", texto: "Escanea el código de barras con la cámara y el producto se agrega.", ver: "Escanear codigo" },
    { titulo: "Buscar", texto: "Escribe el nombre para encontrar un producto rápido.", ver: "Buscar producto" },
    { titulo: "Agotado", texto: "Los productos en «Agotado» no se pueden vender. Primero registra stock en Inventario.", ver: "Agotado" },
    { titulo: "Cantidad", texto: "Usa + y − para fijar la cantidad de cada producto y confirma la venta al final." },
  ]},
  { id: "pedidos", grupo: "panel", ruta: "/admin/pedidos", titulo: "Pedidos", icono: "package", pasos: [
    { titulo: "Pedidos de la tienda", texto: "Aquí aparecen todos los pedidos que hacen tus clientes." },
    { titulo: "Abrir un pedido", texto: "Entra a un pedido para ver cliente, productos y pago.", sel: 'a[href^="/admin/pedidos/"]:not([href$="preparar"])' },
    { titulo: "Registrar el pago", texto: "Dentro del pedido registra el pago cuando el cliente pague." },
    { titulo: "Avisar por WhatsApp", texto: "Desde el mismo pedido puedes escribirle al cliente por WhatsApp." },
    { titulo: "Preparar", texto: "«Preparar» muestra lo que hay que armar y se puede imprimir.", ver: "Preparar" },
    { titulo: "Marcar enviado", texto: "Cuando despaches, marca el pedido como enviado." },
  ]},
  { id: "productos", grupo: "panel", ruta: "/admin/productos", titulo: "Productos", icono: "leaf", pasos: [
    { titulo: "Tu catálogo", texto: "Aquí están todos los productos de la tienda." },
    { titulo: "Crear producto", texto: "Pulsa «Nuevo» para crear uno: nombre, categoría y descripción.", sel: 'a[href="/admin/productos/nuevo"]' },
    { titulo: "Presentaciones", texto: "Agrega los tamaños (500 g, 1 kg) con su precio." },
    { titulo: "Fotos", texto: "Sube la foto principal y fotos extra. Se guardan en Cloudinary." },
    { titulo: "Secciones", texto: "Las secciones definen qué productos se destacan en la página de inicio.", sel: 'a[href="/admin/productos/secciones"]' },
  ]},
  { id: "inventario", grupo: "panel", ruta: "/admin/inventario", titulo: "Inventario", icono: "clipboard", pasos: [
    { titulo: "Stock por lotes", texto: "Aquí ves cuánto stock tiene cada producto." },
    { titulo: "Nuevo lote", texto: "Registra un lote cuando produzcas o recibas mercadería." },
    { titulo: "Contar stock", texto: "Cuenta lo que hay físicamente y ajusta las diferencias." },
    { titulo: "Mermas y pérdidas", texto: "Regístralas para que el stock del sistema sea el real." },
  ]},
  { id: "compras", grupo: "panel", ruta: "/admin/compras", titulo: "Compras", icono: "cart", pasos: [
    { titulo: "Compras a proveedores", texto: "Registra aquí lo que compras para tu negocio." },
    { titulo: "Detalle", texto: "Agrega productos, cantidades y costos. Al guardar, el stock y los costos se actualizan." },
    { titulo: "Errores", texto: "Si te equivocas, anula la compra y vuelve a registrarla." },
  ]},
  { id: "finanzas", grupo: "panel", ruta: "/admin/finanzas", titulo: "Finanzas", icono: "wallet", pasos: [
    { titulo: "Resumen", texto: "Revisa ventas, gastos y ganancia del negocio." },
    { titulo: "Gastos", texto: "Registra cada gasto (transporte, empaques, etc.). Si uno está mal, anúlalo." },
    { titulo: "Marcas", texto: "Administra tus marcas desde su panel." },
  ]},
  { id: "secciones", grupo: "panel", ruta: "/admin/productos/secciones", titulo: "Secciones", icono: "layers", pasos: [
    { titulo: "Secciones de la tienda", texto: "Controlan qué productos se ven destacados en la página de inicio." },
    { titulo: "Agregar o quitar", texto: "Elige la sección y agrega o quita productos. Guarda y revisa la tienda." },
  ]},
  { id: "cuenta", grupo: "panel", ruta: "/admin/usuarios", titulo: "Usuarios y clave", icono: "lock", pasos: [
    { titulo: "Usuarios", texto: "Aquí creas y administras al personal que entra al panel." },
    { titulo: "Seguridad", texto: "Cambia tu clave cada cierto tiempo y nunca la compartas." },
  ]},
  { id: "cloudinary", grupo: "guia", titulo: "Cloudinary (fotos)", icono: "image", pasos: [
    { titulo: "Dónde viven las fotos", texto: "Se guardan en Cloudinary, no en el proyecto. En la base de datos solo queda su URL." },
    { titulo: "Buenas prácticas", texto: "Usa fotos cuadradas y livianas para que la tienda cargue rápido." },
    { titulo: "Borrar o revisar", texto: "Entra a cloudinary.com → Media Library." },
  ]},
  { id: "neon", grupo: "guia", titulo: "Neon (SQL)", icono: "database", pasos: [
    { titulo: "Base de datos", texto: "Los datos viven en Neon (PostgreSQL). Entra a console.neon.tech → tu proyecto → SQL Editor." },
    { titulo: "Tablas principales", texto: "products, variants, batches, orders, order_items, payments, customers, expenses." },
    { titulo: "Consultar", texto: "SELECT * FROM orders ORDER BY id DESC LIMIT 10;" },
    { titulo: "Cuidado", texto: "Antes de UPDATE o DELETE pon siempre WHERE y pruébalo antes con SELECT." },
  ]},
  { id: "publicar", grupo: "guia", titulo: "GitHub y Vercel", icono: "rocket", pasos: [
    { titulo: "Publicación", texto: "El código está en GitHub. Cada git push a main publica solo en Vercel." },
    { titulo: "Estado", texto: "Revísalo en vercel.com → Deployments. Si falla, abre el deploy y lee el Build Log." },
    { titulo: "Claves", texto: "Las claves secretas van en Vercel → Settings → Environment Variables." },
  ]},
  { id: "termux", grupo: "guia", titulo: "Termux", icono: "terminal", pasos: [
    { titulo: "Entrar al proyecto", texto: "cd /storage/emulated/0/proyectos/elixir-natural" },
    { titulo: "Revisar y agregar", texto: "git status, luego git add solo de los archivos que terminaste." },
    { titulo: "Publicar", texto: "git commit -m \"descripción\" y luego git push origin main. Nunca subas .env ni .bak." },
  ]},
];

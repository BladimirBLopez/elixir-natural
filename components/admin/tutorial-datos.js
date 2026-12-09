// grupo: "panel" = recorrido con resaltado | "guia" = guía técnica
// sel = selector CSS | ver = texto visible que empieza así
export const TOURS = [
  { id: "inicio", grupo: "panel", ruta: "/admin", titulo: "Primeros pasos", icono: "home", pasos: [
    { titulo: "Bienvenido a tu panel", texto: "Esta es la pantalla de Inicio (Dashboard): el resumen de tu negocio cada vez que entras. Te la explico en menos de un minuto." },
    { titulo: "Cobrado hoy y del mes", texto: "Suma solo los pagos verificados. Si un pedido está pagado pero no registraste el pago, todavía no aparece aquí.", ver: "Cobrado hoy" },
    { titulo: "Ganancia del mes", texto: "Es lo cobrado, menos lo que te costó la mercadería, menos los gastos. Solo la ve el administrador. Para que sea real, registra tus compras y gastos. Si ves «No se pudo calcular», avisa al desarrollador.", ver: "Ganancia del mes" },
    { titulo: "Cobrado en los últimos 7 días", texto: "El gráfico muestra cómo vienen tus cobros día a día. Úsalo para ver si hay días flojos.", ver: "Cobrado en los ultimos 7 dias" },
    { titulo: "Stock disponible", texto: "Lo que tienes para vender ahora. Revísalo seguido para saber qué reponer antes de que se agote.", ver: "Stock disponible" },
    { titulo: "Avisos", texto: "La campana junta lo importante. «Urgente» es lo que debes atender ya y «Para revisar» puede esperar un poco. Si ves «Todo en orden», no tienes nada pendiente.", sel: '[aria-label="Avisos"]' },
    { titulo: "Menú inferior", texto: "Inicio, Pedidos, Vender y Productos: tus cuatro accesos del día a día, siempre a un toque.", sel: 'a[href="/admin/pedidos"]' },
    { titulo: "Menú completo", texto: "El botón ☰ abre todo lo demás: Clientes, Inventario, Compras, Finanzas, Configuración y Mi cuenta (algunas opciones dependen de tu rol).", sel: '[aria-label="Abrir menu"]' },
    { titulo: "Ver tienda", texto: "Este botón abre tu tienda como la ven los clientes. Úsalo para comprobar cómo quedó un cambio.", sel: '[aria-label="Ver tienda"]' },
  ]},
  { id: "venta", grupo: "panel", ruta: "/admin/venta-rapida", titulo: "Venta rápida", icono: "zap", pasos: [
    { titulo: "Para ventas en mostrador", texto: "Úsala cuando el cliente está frente a ti. Al confirmar, el stock baja solo: no tienes que descontar nada a mano." },
    { titulo: "Escanear código de barras", texto: "Toca este botón y apunta la cámara al código dentro del marco. Si hay poca luz, usa «Linterna». La primera vez el navegador te pedirá permiso para la cámara: acéptalo.", ver: "Escanear codigo" },
    { titulo: "Si no escanea", texto: "Dentro del escáner toca «Escribir código», escribe el número y pulsa «Buscar». También sirve si el navegador no deja usar la cámara." },
    { titulo: "Buscar producto", texto: "Escribe parte del nombre para encontrarlo rápido. Si sale «No hay productos con esa búsqueda», revisa cómo lo escribiste.", ver: "Buscar producto" },
    { titulo: "Agotado", texto: "Un producto en «Agotado» no se puede vender. Primero registra su stock en Inventario o en Compras. Si intentas vender más de lo que hay, verás «No hay más stock».", ver: "Agotado" },
    { titulo: "Cantidad", texto: "Usa + y − para fijar cuántas unidades vendes. Revisa la cantidad antes de confirmar: es el error más común.", sel: '[aria-label="Mas"]' },
    { titulo: "Forma de pago", texto: "Elige cómo pagó el cliente: Efectivo o Transferencia. Aparece al agregar productos a la venta.", ver: "Efectivo" },
    { titulo: "Total y confirmar", texto: "Verifica el Total y toca «Confirmar venta». Espera a que termine «Registrando…» y no lo pulses dos veces.", ver: "Confirmar venta" },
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
    { titulo: "Fotos", texto: "Sube la foto principal y fotos extra. Usa fotos cuadradas y livianas para que la tienda cargue rápido." },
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
];

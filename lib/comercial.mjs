export const MODALIDADES = Object.freeze({
  STOCK: "stock",
  ENCARGO: "make_to_order",
  PROGRAMADO: "scheduled",
});

export function resolverModalidad(mode, porPedido) {
  if (mode == null) {
    return porPedido ? MODALIDADES.ENCARGO : MODALIDADES.STOCK;
  }
  return mode;
}

export function nombreModalidad(mode) {
  const nombres = {
    stock: "Disponible con existencias",
    make_to_order: "A pedido",
    scheduled: "Entrega programada (sábado)",
  };
  return nombres[mode] || "Sin configurar";
}

export function disponibilidadVariante(v) {
  const modo = resolverModalidad(v.saleMode, v.porPedido);
  const stock = Math.max(0, Number(v.stock) || 0);

  switch (modo) {
    case MODALIDADES.STOCK:
      return { modo, stock, max: Math.min(20, stock), tipo: stock > 0 ? "stock" : "agotado" };

    case MODALIDADES.ENCARGO:
      return { modo, stock, max: 20, tipo: "encargo" };

    case MODALIDADES.PROGRAMADO: {
      const disponible = v.scheduleActive === true && Boolean(v.productionDate);
      return { modo, stock, max: disponible ? 20 : 0, tipo: disponible ? "programado" : "calendario_inactivo" };
    }

    default:
      return { modo, stock, max: 0, tipo: "agotado" };
  }
}

// Lo que el carrito necesita recordar de cada producto
export function itemCarrito(v, name, image) {
  const { max, tipo } = disponibilidadVariante(v);
  return {
    id: v.id, name, label: v.label, price: v.price, image: image || null, max, tipo,
    horas: v.leadHours, desde: v.productionDate || null,
    semanal: !!v.semanal, directo: !!v.directo, proveedor: v.proveedor || null,
  };
}

export function etiquetaPreparacion(variants) {
  const lista = variants || [];
  const horas = lista.map((v) => Number(v.leadHours)).filter((h) => h > 0);
  if (horas.length === 0) return "A pedido";
  const lo = Math.min(...horas);
  const hi = Math.max(...lista.map((v) => Number(v.leadHoursMax) || Number(v.leadHours) || 0));
  return lo === hi ? "Preparación " + lo + " horas" : "Preparación " + lo + "–" + hi + " horas";
}

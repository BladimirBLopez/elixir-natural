export const MODALIDADES = Object.freeze({
  STOCK: "stock",
  ENCARGO: "make_to_order",
  PROGRAMADO: "scheduled",
  MIXTO: "hybrid",
});

export function resolverModalidad(mode, porPedido) {
  if (mode == null) {
    return porPedido
      ? MODALIDADES.MIXTO
      : MODALIDADES.STOCK;
  }

  return mode;
}

export function nombreModalidad(mode) {
  const nombres = {
    stock: "Disponible con existencias",
    make_to_order: "Por pedido (48 horas)",
    scheduled: "Entrega programada (sábado)",
    hybrid: "Stock y encargo",
  };

  return nombres[mode] || "Sin configurar";
}


export function disponibilidadVariante(v) {
  const modo = resolverModalidad(v.saleMode, v.porPedido);
  const stock = Math.max(0, Number(v.stock) || 0);

  switch (modo) {
    case MODALIDADES.STOCK:
      return {
        modo,
        stock,
        max: Math.min(20, stock),
        tipo: stock > 0 ? "stock" : "agotado"
      };

    case MODALIDADES.ENCARGO:
      return {
        modo,
        stock,
        max: 20,
        tipo: "encargo"
      };

    case MODALIDADES.PROGRAMADO: {
      const disponible =
        v.scheduleActive === true &&
        Boolean(v.productionDate);

      return {
        modo,
        stock,
        max: disponible ? 20 : 0,
        tipo: disponible
          ? "programado"
          : "calendario_inactivo"
      };
    }

    case MODALIDADES.MIXTO:
      return {
        modo,
        stock,
        max: 20,
        tipo: stock > 0 ? "mixto" : "encargo"
      };

    default:
      return {
        modo,
        stock,
        max: 0,
        tipo: "agotado"
      };
  }
}

export function etiquetaPreparacion(variants) {
  const lista = variants || [];
  const horas = lista.map((v) => Number(v.leadHours)).filter((h) => h > 0);
  if (horas.length === 0) return "Por encargo";
  const lo = Math.min(...horas);
  const hi = Math.max(...lista.map((v) => Number(v.leadHoursMax) || Number(v.leadHours) || 0));
  return lo === hi ? "Preparación " + lo + " horas" : "Preparación " + lo + "–" + hi + " horas";
}

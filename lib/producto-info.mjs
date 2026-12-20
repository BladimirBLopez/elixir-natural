// Deriva info de presentación del producto según proveedor y modalidad
export function fichaProducto({ saleMode, brandOrigin, categorySlug, leadHours, leadHoursMax, semanal }) {
  const origen = brandOrigin || null;
  const preparacion = semanal && saleMode === "scheduled" && categorySlug === "panaderia-y-reposteria" ? "Al horno a leña" : null;

  let entrega = "Disponible";
  let pedidos = null;

  if (semanal || saleMode === "scheduled") {
    entrega = "Desde el sábado";
    pedidos = "Hasta el viernes";
  } else if (saleMode === "make_to_order") {
    const desde = Number(leadHours) || 48;
    const hasta = Number(leadHoursMax) || desde;
    entrega = "En " + (hasta > desde ? desde + " a " + hasta : desde) + " horas";
    pedidos = "Cualquier día";
  }

  return { origen, preparacion, entrega, pedidos };
}

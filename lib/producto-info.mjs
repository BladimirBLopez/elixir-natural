// Deriva info de presentación del producto según marca y modalidad
export function fichaProducto({ saleMode, brandOrigin, categorySlug, leadHours, leadHoursMax }) {
  const origen = brandOrigin || null;

  // Método de preparación (solo panadería Calei)
  const preparacion =
    categorySlug === "panaderia-y-reposteria" && origen && origen.includes("Samaipata")
      ? "Al horno a leña"
      : null;

  // Entrega y pedidos según modalidad
  let entrega = "Disponible";
  let pedidos = null;

  if (saleMode === "scheduled") {
    entrega = preparacion ? "Sábado y domingo" : "Sábado";
    pedidos = "Lunes a viernes";
  } else if (saleMode === "make_to_order") {
    const desde = Number(leadHours) || 48;
    const hasta = Number(leadHoursMax) || desde;
    entrega = "En " + (hasta > desde ? desde + " a " + hasta : desde) + " horas";
    pedidos = "Cualquier día";
  }

  return { origen, preparacion, entrega, pedidos };
}

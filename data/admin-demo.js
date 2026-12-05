// DATOS DEMO del admin. Nada de aqui es real.
export const resumen = {
  ventasHoy: 320,
  ventasMes: 6850,
  pedidosPendientes: 4,
  ganancia: 2900,
};

export const ventasSemana = [
  { dia: "Lun", ventas: 250 },
  { dia: "Mar", ventas: 410 },
  { dia: "Mie", ventas: 180 },
  { dia: "Jue", ventas: 520 },
  { dia: "Vie", ventas: 640 },
  { dia: "Sab", ventas: 790 },
  { dia: "Dom", ventas: 320 },
];

export const alertasStock = [
  { producto: "Kefir de leche 1 litro", detalle: "Quedan 3" },
  { producto: "Propoleo en spray", detalle: "Quedan 5" },
  { producto: "Cafe 250 g", detalle: "Quedan 4" },
];

export const pedidos = [
  { id: "PED-0005", fecha: "2026-12-04", cliente: "Cliente Demo 1", estado: "pendiente", pago: "pendiente", nota: "",
    items: [
      { producto: "Kefir de leche", presentacion: "1 litro", cantidad: 2, precio: 50 },
      { producto: "Miel natural", presentacion: "500 g", cantidad: 1, precio: 35 },
    ] },
  { id: "PED-0004", fecha: "2026-12-04", cliente: "Cliente Demo 2", estado: "pendiente", pago: "pendiente", nota: "",
    items: [{ producto: "Cafe", presentacion: "Grano 250 g", cantidad: 1, precio: 50 }] },
  { id: "PED-0003", fecha: "2026-12-03", cliente: "Cliente Demo 3", estado: "preparando", pago: "verificado", nota: "",
    items: [
      { producto: "Miel natural", presentacion: "1 kg", cantidad: 2, precio: 70 },
      { producto: "Propoleo en spray", presentacion: "Unidad", cantidad: 1, precio: 25 },
    ] },
  { id: "PED-0002", fecha: "2026-12-02", cliente: "Cliente Demo 4", estado: "entregado", pago: "verificado", nota: "",
    items: [{ producto: "Crema de miel", presentacion: "200 g", cantidad: 3, precio: 30 }] },
  { id: "PED-0001", fecha: "2026-12-01", cliente: "Cliente Demo 5", estado: "cancelado", pago: "reembolsado", nota: "DEMO: el cliente cancelo el pedido",
    items: [{ producto: "Kefir de leche", presentacion: "1 litro", cantidad: 1, precio: 50 }] },
];

export const compras = [
  { id: "COM-0004", fecha: "2026-12-04", proveedor: "Proveedor Demo D", estado: "pendiente", pago: "por pagar",
    items: [{ insumo: "Envases spray", cantidad: 24, costo: 4 }] },
  { id: "COM-0003", fecha: "2026-12-03", proveedor: "Proveedor Demo A", estado: "recibida", pago: "pagada",
    items: [
      { insumo: "Leche fresca (litros)", cantidad: 40, costo: 7 },
      { insumo: "Frascos 1 litro", cantidad: 30, costo: 3 },
    ] },
  { id: "COM-0002", fecha: "2026-11-28", proveedor: "Proveedor Demo B", estado: "recibida", pago: "por pagar",
    items: [{ insumo: "Miel a granel (kg)", cantidad: 15, costo: 40 }] },
  { id: "COM-0001", fecha: "2026-11-20", proveedor: "Proveedor Demo C", estado: "recibida", pago: "pagada",
    items: [
      { insumo: "Cafe en grano (kg)", cantidad: 5, costo: 60 },
      { insumo: "Bolsas 250 g", cantidad: 40, costo: 1 },
    ] },
];

export const finanzas = {
  periodo: "Diciembre 2026",
  ingresos: 6850,
  costoVentas: 2600,
  gastos: [
    { concepto: "Transporte y entregas", monto: 300 },
    { concepto: "Empaques y etiquetas", monto: 450 },
    { concepto: "Publicidad", monto: 250 },
    { concepto: "Servicios", monto: 350 },
  ],
};

export const caja = [
  { id: "CAJ-0005", fecha: "2026-12-03", tipo: "ingreso", concepto: "Pedido PED-0003 (pago verificado)", monto: 165, anulado: false, motivo: "" },
  { id: "CAJ-0004", fecha: "2026-12-03", tipo: "gasto", concepto: "Compra COM-0003 (pagada)", monto: 370, anulado: false, motivo: "" },
  { id: "CAJ-0003", fecha: "2026-12-02", tipo: "ingreso", concepto: "Pedido PED-0002 (pago verificado)", monto: 90, anulado: false, motivo: "" },
  { id: "CAJ-0002", fecha: "2026-12-01", tipo: "ingreso", concepto: "Pedido PED-0001", monto: 50, anulado: true, motivo: "DEMO: pedido cancelado y pago reembolsado" },
  { id: "CAJ-0001", fecha: "2026-11-20", tipo: "gasto", concepto: "Compra COM-0001 (pagada)", monto: 340, anulado: false, motivo: "" },
];

export const minimos = [
  { producto: "Kefir de leche", minimo: 5 },
  { producto: "Miel natural", minimo: 10 },
  { producto: "Propoleo en spray", minimo: 6 },
  { producto: "Cafe", minimo: 6 },
  { producto: "Crema de miel", minimo: 5 },
];

export const lotes = [
  { lote: "DEMO-K00", producto: "Kefir de leche", presentacion: "1 litro", elaboracion: "2026-11-21", vence: "2026-11-28", cantidad: 2 },
  { lote: "DEMO-K01", producto: "Kefir de leche", presentacion: "1 litro", elaboracion: "2026-11-30", vence: "2026-12-09", cantidad: 3 },
  { lote: "DEMO-M01", producto: "Miel natural", presentacion: "500 g", elaboracion: "2026-09-10", vence: null, cantidad: 12 },
  { lote: "DEMO-M02", producto: "Miel natural", presentacion: "1 kg", elaboracion: "2026-09-10", vence: null, cantidad: 6 },
  { lote: "DEMO-P01", producto: "Propoleo en spray", presentacion: "Unidad", elaboracion: "2026-08-15", vence: "2027-02-20", cantidad: 5 },
  { lote: "DEMO-CA1", producto: "Cafe", presentacion: "Grano 250 g", elaboracion: "2026-10-05", vence: null, cantidad: 4 },
  { lote: "DEMO-C02", producto: "Crema de miel", presentacion: "200 g", elaboracion: "2026-10-20", vence: "2027-01-15", cantidad: 8 },
];

export const vencimientos = [
  { producto: "Kefir de leche 1 litro", lote: "DEMO-K01", vence: "2026-12-09" },
  { producto: "Crema de miel 200 g", lote: "DEMO-C02", vence: "2027-01-15" },
  { producto: "Propoleo en spray", lote: "DEMO-P01", vence: "2027-02-20" },
];

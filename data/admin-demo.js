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

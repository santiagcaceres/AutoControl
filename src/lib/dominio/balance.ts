import type { CategoriaGasto, Cobro, Gasto, OrdenTrabajo } from "./tipos";
import { calcularTotales, importeLinea, redondear } from "./totales";

export const NOMBRE_CATEGORIA: Record<CategoriaGasto, string> = {
  repuestos: "Compra de repuestos e insumos",
  alquiler: "Alquiler del local",
  servicios: "Servicios (luz, agua, internet)",
  sueldos: "Sueldos y pagos al personal",
  herramientas: "Herramientas y equipamiento",
  otros: "Otros",
};

const enRango = (fecha: string, desde: string, hasta: string) => fecha >= desde && fecha <= hasta;

// Fecha en que la orden se entregó, tomada de su historial de estados
export function fechaEntrega(orden: OrdenTrabajo) {
  const cambio = orden.historial.find((c) => c.hacia === "entregada");
  return cambio ? cambio.fecha.slice(0, 10) : null;
}

export type Balance = {
  cobrado: number;
  facturado: number;
  gastos: number;
  resultado: number;
  consumo: number;
  consumoPorInsumo: { descripcion: string; cantidad: number; importe: number }[];
  gastosPorCategoria: { categoria: CategoriaGasto; importe: number }[];
};

// Balance de un período, con las definiciones de RN12 y RN16. Las fechas van como AAAA-MM-DD.
export function calcularBalance(
  datos: { ordenes: OrdenTrabajo[]; cobros: Cobro[]; gastos: Gasto[] },
  desde: string,
  hasta: string
): Balance {
  // Ingreso cobrado: cobros registrados en el período, con criterio de caja (las anulaciones restan)
  const cobrado = datos.cobros
    .filter((c) => enRango(c.fecha, desde, hasta))
    .reduce((s, c) => s + c.importe, 0);

  // Total facturado: totales de las órdenes entregadas en el período
  const facturado = datos.ordenes
    .filter((o) => {
      const fecha = fechaEntrega(o);
      return fecha !== null && enRango(fecha, desde, hasta);
    })
    .reduce((s, o) => s + calcularTotales(o.lineas).total, 0);

  const gastosPeriodo = datos.gastos.filter((g) => enRango(g.fecha, desde, hasta));
  const gastos = gastosPeriodo.reduce((s, g) => s + g.importe, 0);

  // Consumo: líneas de repuesto de las órdenes abiertas en el período, al precio de cada línea.
  // Se informa aparte y no se resta como gasto, porque el gasto se registra al comprar (RN16).
  const porInsumo = new Map<string, { descripcion: string; cantidad: number; importe: number }>();
  for (const orden of datos.ordenes.filter((o) => enRango(o.creadaEn.slice(0, 10), desde, hasta))) {
    for (const linea of orden.lineas) {
      if (linea.tipo !== "repuesto") continue;
      const clave = linea.insumoId || linea.descripcion.toLowerCase();
      const previo = porInsumo.get(clave) ?? {
        descripcion: linea.descripcion,
        cantidad: 0,
        importe: 0,
      };
      porInsumo.set(clave, {
        descripcion: previo.descripcion,
        cantidad: previo.cantidad + linea.cantidad,
        importe: redondear(previo.importe + importeLinea(linea)),
      });
    }
  }
  const consumoPorInsumo = [...porInsumo.values()].sort((a, b) => b.importe - a.importe);

  const categorias = new Map<CategoriaGasto, number>();
  for (const g of gastosPeriodo)
    categorias.set(g.categoria, (categorias.get(g.categoria) ?? 0) + g.importe);

  return {
    cobrado: redondear(cobrado),
    facturado: redondear(facturado),
    gastos: redondear(gastos),
    // Resultado: ingreso cobrado menos gastos. Las cuatro cifras se informan por separado.
    resultado: redondear(cobrado - gastos),
    consumo: redondear(consumoPorInsumo.reduce((s, c) => s + c.importe, 0)),
    consumoPorInsumo,
    gastosPorCategoria: [...categorias.entries()]
      .map(([categoria, importe]) => ({ categoria, importe: redondear(importe) }))
      .sort((a, b) => b.importe - a.importe),
  };
}

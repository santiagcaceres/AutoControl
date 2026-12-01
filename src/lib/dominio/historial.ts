import type { Control } from "./agenda";
import type { OrdenTrabajo } from "./tipos";
import { fechaEntrega } from "./balance";
import { calcularTotales } from "./totales";

// Una intervención del historial del vehículo: lo que se hizo, con qué repuestos y cuánto salió (RF13)
export type Intervencion = {
  orden: OrdenTrabajo;
  fecha: string;
  entregada: string | null;
  kilometraje: number | null;
  trabajos: string[];
  repuestos: { descripcion: string; cantidad: number }[];
  total: number;
};

// El historial son todas las órdenes del vehículo, cualquiera sea su estado, de la más reciente
// a la más vieja. Sale de las órdenes mismas y no necesita ninguna carga aparte (RN7).
export function historialVehiculo(ordenes: OrdenTrabajo[], vehiculoId: string): Intervencion[] {
  return ordenes
    .filter((o) => o.vehiculoId === vehiculoId)
    .sort((a, b) => b.creadaEn.localeCompare(a.creadaEn) || b.numero - a.numero)
    .map((orden) => ({
      orden,
      fecha: orden.creadaEn.slice(0, 10),
      entregada: fechaEntrega(orden),
      kilometraje: orden.kilometrajeIngreso ?? null,
      trabajos: orden.lineas.filter((l) => l.tipo === "mano_de_obra").map((l) => l.descripcion),
      repuestos: orden.lineas.flatMap((l) =>
        l.tipo === "repuesto" ? [{ descripcion: l.descripcion, cantidad: l.cantidad }] : []
      ),
      total: calcularTotales(orden.lineas).total,
    }));
}

export function resumenHistorial(historial: Intervencion[]) {
  const entregadas = historial.filter((i) => i.orden.estado === "entregada");
  return {
    visitas: historial.length,
    entregadas: entregadas.length,
    totalEntregado: entregadas.reduce((suma, i) => suma + i.total, 0),
    ultimaVisita: historial[0]?.fecha ?? null,
    enCurso: historial.some((i) => i.orden.estado !== "entregada"),
  };
}

// El cuentakilómetros no va para atrás: el kilometraje de ingreso no puede ser menor que el último
// registrado para el vehículo.
export function controlarKilometraje(ingreso: number, ultimo: number): Control {
  if (!Number.isInteger(ingreso) || ingreso < 0) {
    return { permitido: false, motivo: "El kilometraje no es válido" };
  }
  if (ingreso < ultimo) {
    return {
      permitido: false,
      motivo: `El kilometraje no puede ser menor que el último registrado (${ultimo.toLocaleString("es-UY")} km)`,
    };
  }
  return { permitido: true };
}

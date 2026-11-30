import type { Cobro, MedioPago, OrdenTrabajo } from "./tipos";
import { calcularTotales, redondear } from "./totales";

export const NOMBRE_MEDIO: Record<MedioPago, string> = {
  efectivo: "Efectivo",
  debito: "Tarjeta de débito",
  credito: "Tarjeta de crédito",
  transferencia: "Transferencia",
};

export function cobrosDeOrden(cobros: Cobro[], ordenId: string) {
  return cobros.filter((c) => c.ordenId === ordenId);
}

// Suma de los cobros de la orden, descontadas las anulaciones
export function totalCobrado(cobros: Cobro[], ordenId: string) {
  return redondear(cobrosDeOrden(cobros, ordenId).reduce((suma, c) => suma + c.importe, 0));
}

// Saldo pendiente: total de la orden menos lo cobrado (RN10)
export function saldoPendiente(orden: OrdenTrabajo, cobros: Cobro[]) {
  return redondear(calcularTotales(orden.lineas).total - totalCobrado(cobros, orden.id));
}

export function estaCancelada(orden: OrdenTrabajo, cobros: Cobro[]) {
  return calcularTotales(orden.lineas).total > 0 && saldoPendiente(orden, cobros) === 0;
}

export function estaAnulado(cobro: Cobro, cobros: Cobro[]) {
  return cobros.some((c) => c.anulaA === cobro.id);
}

export type Control = { permitido: true } | { permitido: false; motivo: string };

// Reglas para registrar un cobro (RN8, RN9, RN27)
export function controlarCobro(orden: OrdenTrabajo, cobros: Cobro[], importe: number): Control {
  if (orden.estado !== "verificada" && orden.estado !== "entregada") {
    return { permitido: false, motivo: "Solo se cobra una orden verificada" };
  }
  if (!(importe > 0)) {
    return { permitido: false, motivo: "El importe tiene que ser mayor que cero" };
  }
  const saldo = saldoPendiente(orden, cobros);
  if (redondear(importe) > saldo) {
    return { permitido: false, motivo: `El cobro supera el saldo pendiente de la orden` };
  }
  return { permitido: true };
}

// Reglas para anular un cobro (RN11)
export function controlarAnulacion(cobro: Cobro, cobros: Cobro[], motivo: string): Control {
  if (cobro.anulaA) {
    return { permitido: false, motivo: "Una anulación no se puede anular" };
  }
  if (estaAnulado(cobro, cobros)) {
    return { permitido: false, motivo: "El cobro ya está anulado" };
  }
  if (!motivo.trim()) {
    return { permitido: false, motivo: "Hay que indicar el motivo de la anulación" };
  }
  return { permitido: true };
}

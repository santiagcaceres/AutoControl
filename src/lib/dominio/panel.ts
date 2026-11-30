import type { Cobro, Gasto, OrdenTrabajo, Turno } from "./tipos";
import { calcularBalance, fechaEntrega } from "./balance";
import { saldoPendiente } from "./cobros";

// Estados en los que el vehículo está físicamente en el taller
const EN_EL_TALLER: OrdenTrabajo["estado"][] = [
  "recibida",
  "pendiente_asignacion",
  "asignada",
  "en_proceso",
  "en_revision",
  "verificada",
];

// Métricas del panel de control (RF20). `hoy` va como AAAA-MM-DD; el período es el mes en curso.
export function metricasPanel(
  datos: { ordenes: OrdenTrabajo[]; cobros: Cobro[]; gastos: Gasto[]; turnos: Turno[] },
  hoy: string
) {
  const desde = hoy.slice(0, 8) + "01";
  const { ordenes, cobros, turnos } = datos;
  const activas = ordenes.filter((o) => o.estado !== "entregada");
  const enTaller = ordenes.filter((o) => EN_EL_TALLER.includes(o.estado));
  const entregadasMes = ordenes.filter((o) => {
    const fecha = fechaEntrega(o);
    return fecha !== null && fecha >= desde && fecha <= hoy;
  });
  const balance = calcularBalance(datos, desde, hoy);
  // Saldo por cobrar: lo que falta pagar de las órdenes que ya se pueden cobrar (RN9)
  const porCobrar = ordenes
    .filter((o) => o.estado === "verificada" || o.estado === "entregada")
    .reduce((suma, o) => suma + Math.max(0, saldoPendiente(o, cobros)), 0);

  return {
    desde,
    activas: activas.length,
    vehiculosEnTaller: new Set(enTaller.map((o) => o.vehiculoId)).size,
    esperandoMecanico: ordenes.filter((o) => o.estado === "pendiente_asignacion").length,
    paraVerificar: ordenes.filter((o) => o.estado === "en_revision").length,
    listasParaEntregar: ordenes.filter((o) => o.estado === "verificada").length,
    entregadasMes: entregadasMes.length,
    turnosHoy: turnos
      .filter((t) => t.fecha === hoy && t.estado === "agendado")
      .sort((a, b) => a.hora.localeCompare(b.hora)),
    cobradoMes: balance.cobrado,
    facturadoMes: balance.facturado,
    gastosMes: balance.gastos,
    porCobrar: Math.round(porCobrar * 100) / 100,
  };
}

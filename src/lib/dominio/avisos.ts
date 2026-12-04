import type { Cliente, EstadoOrden, OrdenTrabajo, Vehiculo } from "./tipos";
import { calcularTotales, formatearPesos } from "./totales";

export type Aviso = { para: string; asunto: string; cuerpo: string };

// Qué se le cuenta al cliente en cada estado. Los estados internos se cuentan en palabras simples.
const SITUACION: Record<EstadoOrden, string> = {
  agendada: "quedó agendado el ingreso de su vehículo al taller.",
  recibida: "recibimos su vehículo en el taller.",
  pendiente_asignacion: "su vehículo está a la espera de que un mecánico tome el trabajo.",
  asignada: "su vehículo ya tiene un mecánico asignado.",
  en_proceso: "estamos trabajando en su vehículo.",
  en_revision: "terminamos el trabajo y lo estamos revisando antes de entregarlo.",
  verificada: "su vehículo está listo para retirar.",
  entregada: "le entregamos su vehículo. Gracias por confiar en nosotros.",
};

// Arma el correo que recibe el cliente cuando la orden cambia de estado (RF12). El cliente no
// usa el sistema: los avisos son su única forma de enterarse (RN24). Cuando el trabajo queda
// verificado, el aviso incluye el total a abonar.
export function armarAviso(
  estado: EstadoOrden,
  orden: OrdenTrabajo,
  vehiculo: Vehiculo,
  cliente: Cliente,
  taller = "Taller de prueba"
): Aviso {
  const auto = `${vehiculo.marca} ${vehiculo.modelo} (${vehiculo.matricula})`;
  const lineas = [
    `Hola, ${cliente.nombre.split(" ")[0]}:`,
    "",
    `Le escribimos por su ${auto}, orden #${orden.numero}: ${SITUACION[estado]}`,
  ];
  if (estado === "verificada") {
    const { total } = calcularTotales(orden.lineas);
    lineas.push("", `Total a abonar: ${formatearPesos(total)}.`);
  }
  lineas.push("", "Saludos,", taller);
  return {
    para: cliente.correo,
    asunto: `${taller} · Orden #${orden.numero}: ${estado === "verificada" ? "listo para retirar" : estado === "entregada" ? "vehículo entregado" : "novedades de su vehículo"}`,
    cuerpo: lineas.join("\n"),
  };
}

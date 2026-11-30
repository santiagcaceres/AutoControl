import type { EstadoTurno, Horario, Turno } from "./tipos";

export const NOMBRE_DIA = [
  "Domingo",
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
];
export const NOMBRE_ESTADO_TURNO: Record<EstadoTurno, string> = {
  agendado: "Agendado",
  atendido: "Atendido",
  cancelado: "Cancelado",
  sin_asistencia: "Sin asistencia",
};

export const HORARIO_INICIAL: Horario = {
  dias: [
    null,
    { abre: "08:00", cierra: "18:00" },
    { abre: "08:00", cierra: "18:00" },
    { abre: "08:00", cierra: "18:00" },
    { abre: "08:00", cierra: "18:00" },
    { abre: "08:00", cierra: "18:00" },
    { abre: "08:00", cierra: "12:00" },
  ],
  pausa: { inicio: "12:00", fin: "13:00" },
  puestos: 2,
  noLaborables: [],
};

export const minutos = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};
export const aHora = (min: number) =>
  `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

// Trabaja las fechas como texto AAAA-MM-DD, al mediodía para no tener problemas de zona horaria
const fechaUTC = (aaaammdd: string) => new Date(aaaammdd + "T12:00:00Z");
export const diaDeSemana = (aaaammdd: string) => fechaUTC(aaaammdd).getUTCDay();
export function sumarDias(aaaammdd: string, dias: number) {
  const d = fechaUTC(aaaammdd);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}
export function lunesDe(aaaammdd: string) {
  const dia = diaDeSemana(aaaammdd);
  return sumarDias(aaaammdd, dia === 0 ? -6 : 1 - dia);
}

const seSolapan = (a: [number, number], b: [number, number]) => a[0] < b[1] && b[0] < a[1];
const tramo = (t: Pick<Turno, "hora" | "duracionMin">): [number, number] => [
  minutos(t.hora),
  minutos(t.hora) + t.duracionMin,
];

export type Control = { permitido: true } | { permitido: false; motivo: string };

// Reglas para agendar un turno (RN18 y RN20)
export function controlarTurno(
  nuevo: Pick<Turno, "fecha" | "hora" | "duracionMin"> & { id?: string },
  horario: Horario,
  turnos: Turno[]
): Control {
  if (horario.noLaborables.includes(nuevo.fecha)) {
    return { permitido: false, motivo: "Ese día está marcado como no laborable" };
  }
  const dia = horario.dias[diaDeSemana(nuevo.fecha)];
  if (!dia) {
    const nombre = NOMBRE_DIA[diaDeSemana(nuevo.fecha)].toLowerCase();
    return {
      permitido: false,
      motivo: `El taller no atiende los ${nombre.endsWith("s") ? nombre : nombre + "s"}`,
    };
  }
  if (!(nuevo.duracionMin > 0)) {
    return { permitido: false, motivo: "La duración tiene que ser mayor que cero" };
  }
  const [inicio, fin] = tramo(nuevo);
  if (inicio < minutos(dia.abre) || fin > minutos(dia.cierra)) {
    return {
      permitido: false,
      motivo: `El turno tiene que quedar entre las ${dia.abre} y las ${dia.cierra}`,
    };
  }
  if (
    horario.pausa &&
    seSolapan([inicio, fin], [minutos(horario.pausa.inicio), minutos(horario.pausa.fin)])
  ) {
    return {
      permitido: false,
      motivo: `El turno no puede caer en la pausa de ${horario.pausa.inicio} a ${horario.pausa.fin}`,
    };
  }
  // Turnos simultáneos: no más que los puestos de trabajo (RN20)
  const simultaneos = turnos.filter(
    (t) =>
      t.id !== nuevo.id &&
      t.fecha === nuevo.fecha &&
      t.estado === "agendado" &&
      seSolapan(tramo(t), [inicio, fin])
  );
  if (simultaneos.length >= horario.puestos) {
    return {
      permitido: false,
      motivo: `En ese horario ya están ocupados los ${horario.puestos} puestos de trabajo`,
    };
  }
  return { permitido: true };
}

// Franjas de media hora de un día, con los turnos agendados que ocupan cada una
export function franjasDelDia(fecha: string, horario: Horario, turnos: Turno[]) {
  const dia = horario.dias[diaDeSemana(fecha)];
  if (!dia || horario.noLaborables.includes(fecha)) return [];
  const franjas = [];
  for (let m = minutos(dia.abre); m < minutos(dia.cierra); m += 30) {
    const enPausa = horario.pausa
      ? seSolapan([m, m + 30], [minutos(horario.pausa.inicio), minutos(horario.pausa.fin)])
      : false;
    const ocupada = turnos.filter(
      (t) => t.fecha === fecha && t.estado === "agendado" && seSolapan(tramo(t), [m, m + 30])
    ).length;
    franjas.push({
      hora: aHora(m),
      enPausa,
      ocupada,
      libre: !enPausa && ocupada < horario.puestos,
    });
  }
  return franjas;
}

import { describe, expect, it } from "vitest";
import { metricasPanel } from "./panel";
import type { Cobro, OrdenTrabajo, Turno } from "./tipos";

// Orden de $3.000 (2 h de mano de obra a $1.500), en el estado que se pida
function orden(
  numero: number,
  estado: OrdenTrabajo["estado"],
  vehiculoId: string,
  entregadaEl?: string
): OrdenTrabajo {
  return {
    id: "o" + numero,
    tallerId: "t1",
    numero,
    vehiculoId,
    pedidoCliente: "Service",
    estado,
    mecanicoId: "u2",
    verificadaPor: null,
    lineas: [
      {
        id: "l" + numero,
        tipo: "mano_de_obra",
        descripcion: "Service",
        horas: 2,
        tarifaHora: 1500,
        mecanicoId: "u2",
      },
    ],
    historial: entregadaEl
      ? [
          {
            desde: "verificada",
            hacia: "entregada",
            usuarioId: "u1",
            fecha: entregadaEl + "T15:00:00.000Z",
            aviso: "pendiente",
          },
        ]
      : [],
    creadaEn: "2026-11-02T10:00:00.000Z",
  };
}

const cobro = (ordenId: string, fecha: string, importe: number): Cobro => ({
  id: "c" + ordenId + fecha,
  tallerId: "t1",
  ordenId,
  fecha,
  importe,
  medio: "efectivo",
  usuarioId: "u1",
  creadoEn: fecha,
  anulaA: null,
});

const turno = (fecha: string, hora: string, estado: Turno["estado"] = "agendado"): Turno => ({
  id: fecha + hora,
  tallerId: "t1",
  fecha,
  hora,
  duracionMin: 60,
  clienteId: "c1",
  vehiculoId: "v9",
  motivo: "Revisión",
  estado,
  ordenId: null,
  creadoEn: fecha,
});

const datos = {
  ordenes: [
    orden(1, "entregada", "v1", "2026-10-28"),
    orden(2, "entregada", "v2", "2026-11-20"),
    orden(3, "verificada", "v3"),
    orden(4, "en_proceso", "v4"),
    orden(5, "recibida", "v4"),
  ],
  cobros: [cobro("o1", "2026-10-28", 3000), cobro("o2", "2026-11-20", 1000)],
  gastos: [],
  turnos: [
    turno("2026-11-30", "14:00"),
    turno("2026-11-30", "09:00"),
    turno("2026-11-30", "10:00", "cancelado"),
    turno("2026-12-01", "09:00"),
  ],
};

describe("métricas del panel", () => {
  const m = metricasPanel(datos, "2026-11-30");

  it("cuenta las órdenes activas y los vehículos distintos que están en el taller", () => {
    expect(m.activas).toBe(3);
    expect(m.vehiculosEnTaller).toBe(2);
  });

  it("cuenta solo las entregadas en el mes en curso", () => {
    expect(m.entregadasMes).toBe(1);
    expect(m.facturadoMes).toBe(3000);
  });

  it("lo cobrado en el mes sigue el criterio de caja", () => {
    expect(m.cobradoMes).toBe(1000);
  });

  it("el saldo por cobrar suma lo que falta de las verificadas y entregadas", () => {
    // Orden 2 debe 2.000 y la 3 debe 3.000; la 4 todavía no se puede cobrar
    expect(m.porCobrar).toBe(5000);
  });

  it("muestra los turnos agendados de hoy, ordenados por hora", () => {
    expect(m.turnosHoy.map((t) => t.hora)).toEqual(["09:00", "14:00"]);
  });
});

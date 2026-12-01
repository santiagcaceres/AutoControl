import { describe, expect, it } from "vitest";
import { controlarKilometraje, historialVehiculo, resumenHistorial } from "./historial";
import type { OrdenTrabajo } from "./tipos";

function orden(
  numero: number,
  vehiculoId: string,
  creadaEn: string,
  estado: OrdenTrabajo["estado"],
  kilometrajeIngreso?: number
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
        id: "a" + numero,
        tipo: "mano_de_obra",
        descripcion: "Cambio de aceite",
        horas: 1,
        tarifaHora: 1200,
        mecanicoId: "u2",
      },
      {
        id: "b" + numero,
        tipo: "repuesto",
        descripcion: "Filtro de aceite",
        cantidad: 1,
        precioUnitario: 520,
        insumoId: null,
      },
    ],
    historial:
      estado === "entregada"
        ? [
            {
              desde: "verificada",
              hacia: "entregada",
              usuarioId: "u1",
              fecha: creadaEn.slice(0, 10) + "T18:00:00.000Z",
              aviso: "pendiente",
            },
          ]
        : [],
    creadaEn: creadaEn + "T10:00:00.000Z",
    kilometrajeIngreso,
  };
}

const ordenes = [
  orden(1, "v1", "2026-03-10", "entregada", 50000),
  orden(2, "v2", "2026-05-02", "entregada", 12000),
  orden(3, "v1", "2026-11-20", "en_proceso", 61000),
  orden(4, "v1", "2026-08-15", "entregada"),
];

describe("historial del vehículo", () => {
  const historial = historialVehiculo(ordenes, "v1");

  it("trae todas las órdenes del vehículo, cualquiera sea su estado, de la más reciente a la más vieja", () => {
    expect(historial.map((i) => i.orden.numero)).toEqual([3, 4, 1]);
  });

  it("cada intervención trae el trabajo, los repuestos y el total", () => {
    expect(historial[2]).toMatchObject({
      fecha: "2026-03-10",
      entregada: "2026-03-10",
      kilometraje: 50000,
      trabajos: ["Cambio de aceite"],
      repuestos: [{ descripcion: "Filtro de aceite", cantidad: 1 }],
      total: 1720,
    });
  });

  it("las órdenes guardadas sin kilometraje quedan sin dato", () => {
    expect(historial[1].kilometraje).toBeNull();
  });

  it("el resumen suma solo lo entregado", () => {
    expect(resumenHistorial(historial)).toEqual({
      visitas: 3,
      entregadas: 2,
      totalEntregado: 3440,
      ultimaVisita: "2026-11-20",
      enCurso: true,
    });
  });

  it("un vehículo sin órdenes tiene el historial vacío", () => {
    expect(resumenHistorial(historialVehiculo(ordenes, "v9")).ultimaVisita).toBeNull();
  });
});

describe("kilometraje de ingreso", () => {
  it("acepta el mismo kilometraje o uno mayor", () => {
    expect(controlarKilometraje(64000, 64000).permitido).toBe(true);
    expect(controlarKilometraje(65200, 64000).permitido).toBe(true);
  });

  it("no acepta uno menor que el último registrado", () => {
    expect(controlarKilometraje(63000, 64000).permitido).toBe(false);
  });
});

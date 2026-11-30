import { describe, expect, it } from "vitest";
import { SIN_FILTRO, filtrarOrdenes } from "./busqueda";
import type { Cliente, OrdenTrabajo, Vehiculo } from "./tipos";

const clientes = [
  { id: "c1", nombre: "Martín Gómez" },
  { id: "c2", nombre: "Lucía Pereira" },
] as Cliente[];
const vehiculos = [
  { id: "v1", clienteId: "c1", matricula: "SBC1234" },
  { id: "v2", clienteId: "c2", matricula: "SAB4321" },
] as Vehiculo[];

const orden = (
  numero: number,
  vehiculoId: string,
  estado: OrdenTrabajo["estado"],
  creadaEn: string,
  pedidoCliente: string,
  trabajo = ""
): OrdenTrabajo => ({
  id: "o" + numero,
  tallerId: "t1",
  numero,
  vehiculoId,
  pedidoCliente,
  estado,
  mecanicoId: null,
  verificadaPor: null,
  lineas: trabajo
    ? [
        {
          id: "l",
          tipo: "mano_de_obra",
          descripcion: trabajo,
          horas: 1,
          tarifaHora: 1,
          mecanicoId: "u",
        },
      ]
    : [],
  historial: [],
  creadaEn: creadaEn + "T10:00:00.000Z",
});

const ordenes = [
  orden(1, "v1", "entregada", "2026-10-15", "Cambio de aceite"),
  orden(2, "v2", "en_proceso", "2026-11-10", "Ruido al frenar", "Cambio de pastillas"),
  orden(3, "v1", "recibida", "2026-11-28", "Alineación y balanceo"),
];
const numeros = (filtro: Partial<typeof SIN_FILTRO>) =>
  filtrarOrdenes(ordenes, { ...SIN_FILTRO, ...filtro }, vehiculos, clientes).map((o) => o.numero);

describe("búsqueda y filtrado de órdenes", () => {
  it("sin filtros devuelve todas, de la más nueva a la más vieja", () => {
    expect(numeros({})).toEqual([3, 2, 1]);
  });

  it("busca por cliente sin importar tildes ni mayúsculas", () => {
    expect(numeros({ texto: "lucia" })).toEqual([2]);
  });

  it("busca por matrícula y por número de orden", () => {
    expect(numeros({ texto: "sbc1234" })).toEqual([3, 1]);
    expect(numeros({ texto: "2" })).toContain(2);
  });

  it("busca en el pedido y en los trabajos cargados", () => {
    expect(numeros({ texto: "pastillas" })).toEqual([2]);
    expect(numeros({ texto: "balanceo" })).toEqual([3]);
  });

  it("filtra por rango de fechas de apertura, incluyendo los extremos", () => {
    expect(numeros({ desde: "2026-11-01", hasta: "2026-11-28" })).toEqual([3, 2]);
    expect(numeros({ hasta: "2026-10-15" })).toEqual([1]);
  });

  it("combina el estado con el texto", () => {
    expect(numeros({ estado: "recibida", texto: "gomez" })).toEqual([3]);
  });
});

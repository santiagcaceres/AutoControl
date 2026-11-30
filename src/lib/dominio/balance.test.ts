import { describe, expect, it } from "vitest";
import { calcularBalance } from "./balance";
import type { Cobro, Gasto, OrdenTrabajo } from "./tipos";

const orden: OrdenTrabajo = {
  id: "o1",
  tallerId: "t1",
  numero: 1,
  vehiculoId: "v1",
  pedidoCliente: "Frenos",
  estado: "entregada",
  mecanicoId: "u2",
  verificadaPor: "u1",
  lineas: [
    {
      id: "l1",
      tipo: "mano_de_obra",
      descripcion: "Cambio",
      horas: 1,
      tarifaHora: 1200,
      mecanicoId: "u2",
    },
    {
      id: "l2",
      tipo: "repuesto",
      descripcion: "Pastillas",
      cantidad: 2,
      precioUnitario: 900,
      insumoId: "i1",
    },
  ],
  historial: [
    {
      desde: null,
      hacia: "recibida",
      usuarioId: "u1",
      fecha: "2026-11-10T10:00:00.000Z",
      aviso: "pendiente",
    },
    {
      desde: "verificada",
      hacia: "entregada",
      usuarioId: "u1",
      fecha: "2026-11-12T15:00:00.000Z",
      aviso: "pendiente",
    },
  ],
  creadaEn: "2026-11-10T10:00:00.000Z",
};

const cobros: Cobro[] = [
  {
    id: "c1",
    tallerId: "t1",
    ordenId: "o1",
    fecha: "2026-11-12",
    importe: 2000,
    medio: "efectivo",
    usuarioId: "u1",
    creadoEn: "",
    anulaA: null,
  },
  // cobrado en diciembre: con criterio de caja cuenta en diciembre
  {
    id: "c2",
    tallerId: "t1",
    ordenId: "o1",
    fecha: "2026-12-02",
    importe: 1000,
    medio: "debito",
    usuarioId: "u1",
    creadoEn: "",
    anulaA: null,
  },
];

const gastos: Gasto[] = [
  {
    id: "g1",
    tallerId: "t1",
    fecha: "2026-11-05",
    concepto: "Alquiler",
    categoria: "alquiler",
    importe: 1500,
    usuarioId: "u1",
    creadoEn: "",
  },
  {
    id: "g2",
    tallerId: "t1",
    fecha: "2026-11-20",
    concepto: "Pastillas",
    categoria: "repuestos",
    importe: 700,
    usuarioId: "u1",
    creadoEn: "",
  },
];

describe("balance del período (RN12, RN16)", () => {
  const noviembre = calcularBalance(
    { ordenes: [orden], cobros, gastos },
    "2026-11-01",
    "2026-11-30"
  );

  it("el ingreso cobrado sigue el criterio de caja", () => {
    expect(noviembre.cobrado).toBe(2000);
    expect(
      calcularBalance({ ordenes: [orden], cobros, gastos }, "2026-12-01", "2026-12-31").cobrado
    ).toBe(1000);
  });

  it("el facturado suma las órdenes entregadas en el período", () => {
    expect(noviembre.facturado).toBe(3000);
  });

  it("el resultado es lo cobrado menos los gastos", () => {
    expect(noviembre.gastos).toBe(2200);
    expect(noviembre.resultado).toBe(-200);
  });

  it("el consumo de insumos se informa aparte y no se resta como gasto", () => {
    expect(noviembre.consumo).toBe(1800);
    expect(noviembre.consumoPorInsumo[0]).toEqual({
      descripcion: "Pastillas",
      cantidad: 2,
      importe: 1800,
    });
    expect(noviembre.resultado).toBe(noviembre.cobrado - noviembre.gastos);
  });

  it("una anulación resta del cobrado del período en que se registra", () => {
    const anulacion: Cobro = {
      ...cobros[0],
      id: "c3",
      importe: -2000,
      anulaA: "c1",
      fecha: "2026-11-15",
    };
    expect(
      calcularBalance(
        { ordenes: [orden], cobros: [...cobros, anulacion], gastos },
        "2026-11-01",
        "2026-11-30"
      ).cobrado
    ).toBe(0);
  });
});

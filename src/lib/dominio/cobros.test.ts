import { describe, expect, it } from "vitest";
import {
  controlarAnulacion,
  controlarCobro,
  estaCancelada,
  saldoPendiente,
  totalCobrado,
} from "./cobros";
import type { Cobro, OrdenTrabajo } from "./tipos";

const orden = (estado: OrdenTrabajo["estado"]): OrdenTrabajo => ({
  id: "o1",
  tallerId: "t1",
  numero: 1,
  vehiculoId: "v1",
  pedidoCliente: "Service",
  estado,
  mecanicoId: "u2",
  verificadaPor: "u1",
  lineas: [
    {
      id: "l1",
      tipo: "mano_de_obra",
      descripcion: "Service",
      horas: 2,
      tarifaHora: 1200,
      mecanicoId: "u2",
    },
    { id: "l2", tipo: "repuesto", descripcion: "Aceite", cantidad: 1, precioUnitario: 2650 },
  ],
  historial: [],
  creadaEn: "2026-11-20T10:00:00.000Z",
});

const cobro = (id: string, importe: number, anulaA: string | null = null): Cobro => ({
  id,
  tallerId: "t1",
  ordenId: "o1",
  fecha: "2026-11-25",
  importe,
  medio: "efectivo",
  usuarioId: "u1",
  creadoEn: "2026-11-25T10:00:00.000Z",
  anulaA,
});

describe("cobros de la orden", () => {
  it("no se cobra una orden que todavía no está verificada (RN27)", () => {
    expect(controlarCobro(orden("en_revision"), [], 1000).permitido).toBe(false);
    expect(controlarCobro(orden("verificada"), [], 1000).permitido).toBe(true);
  });

  it("el importe tiene que ser mayor que cero (RN8)", () => {
    expect(controlarCobro(orden("verificada"), [], 0).permitido).toBe(false);
  });

  it("admite cobros parciales y calcula el saldo (RN9, RN10)", () => {
    const cobros = [cobro("c1", 2000), cobro("c2", 1000)];
    expect(totalCobrado(cobros, "o1")).toBe(3000);
    expect(saldoPendiente(orden("verificada"), cobros)).toBe(2050);
  });

  it("la suma de los cobros no puede superar el total (RN9)", () => {
    const cobros = [cobro("c1", 5000)];
    expect(controlarCobro(orden("verificada"), cobros, 100).permitido).toBe(false);
    expect(controlarCobro(orden("verificada"), cobros, 50).permitido).toBe(true);
  });

  it("la orden queda cancelada cuando el saldo llega a cero (RN10)", () => {
    expect(estaCancelada(orden("entregada"), [cobro("c1", 5050)])).toBe(true);
    expect(estaCancelada(orden("entregada"), [cobro("c1", 5000)])).toBe(false);
  });

  it("una anulación devuelve el saldo y no se puede anular dos veces (RN11)", () => {
    const original = cobro("c1", 5050);
    const anulacion = cobro("c2", -5050, "c1");
    expect(saldoPendiente(orden("entregada"), [original, anulacion])).toBe(5050);
    expect(controlarAnulacion(original, [original, anulacion], "Error de carga").permitido).toBe(
      false
    );
    expect(controlarAnulacion(anulacion, [original, anulacion], "x").permitido).toBe(false);
  });

  it("anular exige un motivo", () => {
    const original = cobro("c1", 1000);
    expect(controlarAnulacion(original, [original], "  ").permitido).toBe(false);
    expect(controlarAnulacion(original, [original], "Se cobró dos veces").permitido).toBe(true);
  });
});

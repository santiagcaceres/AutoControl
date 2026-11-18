import { describe, expect, it } from "vitest";
import { calcularTotales, importeLinea } from "./totales";
import type { LineaOrden } from "./tipos";

describe("cálculo del total de la orden", () => {
  it("una orden sin líneas da cero", () => {
    expect(calcularTotales([])).toEqual({ manoDeObra: 0, repuestos: 0, total: 0 });
  });

  it("suma mano de obra y repuestos por separado", () => {
    const lineas: LineaOrden[] = [
      {
        id: "1",
        tipo: "mano_de_obra",
        descripcion: "Cambio de pastillas",
        horas: 1.5,
        tarifaHora: 1200,
        mecanicoId: "u2",
      },
      { id: "2", tipo: "repuesto", descripcion: "Pastillas", cantidad: 2, precioUnitario: 850 },
      {
        id: "3",
        tipo: "repuesto",
        descripcion: "Líquido de frenos",
        cantidad: 1,
        precioUnitario: 430.5,
      },
    ];
    expect(calcularTotales(lineas)).toEqual({ manoDeObra: 1800, repuestos: 2130.5, total: 3930.5 });
  });

  it("redondea a dos decimales", () => {
    const linea: LineaOrden = {
      id: "1",
      tipo: "repuesto",
      descripcion: "Tornillo",
      cantidad: 3,
      precioUnitario: 0.1,
    };
    expect(importeLinea(linea)).toBe(0.3);
  });
});

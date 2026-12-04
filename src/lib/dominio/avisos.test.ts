import { describe, expect, it } from "vitest";
import { armarAviso } from "./avisos";
import { formatearPesos } from "./totales";
import type { Cliente, OrdenTrabajo, Vehiculo } from "./tipos";

const cliente = { id: "c1", nombre: "Martín Gómez", correo: "martin@correo.uy" } as Cliente;
const vehiculo = { id: "v1", marca: "Fiat", modelo: "Cronos", matricula: "SBC1234" } as Vehiculo;
const orden = {
  id: "o1",
  numero: 7,
  lineas: [
    {
      id: "l1",
      tipo: "mano_de_obra",
      descripcion: "Service",
      horas: 2,
      tarifaHora: 1500,
      mecanicoId: "u",
    },
    {
      id: "l2",
      tipo: "repuesto",
      descripcion: "Filtro",
      cantidad: 1,
      precioUnitario: 500,
      insumoId: null,
    },
  ],
} as OrdenTrabajo;

describe("aviso al cliente", () => {
  it("va al correo del cliente y nombra el vehículo y la orden", () => {
    const aviso = armarAviso("recibida", orden, vehiculo, cliente);
    expect(aviso.para).toBe("martin@correo.uy");
    expect(aviso.cuerpo).toContain("Hola, Martín:");
    expect(aviso.cuerpo).toContain("Fiat Cronos (SBC1234), orden #7: recibimos su vehículo");
  });

  it("cuando el trabajo queda verificado incluye el total a abonar", () => {
    const aviso = armarAviso("verificada", orden, vehiculo, cliente);
    expect(aviso.asunto).toContain("listo para retirar");
    expect(aviso.cuerpo).toContain(`Total a abonar: ${formatearPesos(3500)}.`);
  });

  it("en los demás estados no muestra importes", () => {
    for (const estado of ["recibida", "en_proceso", "entregada"] as const) {
      expect(armarAviso(estado, orden, vehiculo, cliente).cuerpo).not.toContain("$");
    }
  });
});

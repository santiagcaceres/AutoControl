import { describe, expect, it } from "vitest";
import { esquemaCliente, esquemaInsumo, esquemaVehiculo } from "./taller";

describe("validación de clientes y vehículos", () => {
  it("acepta un cliente con sus datos completos", () => {
    const resultado = esquemaCliente.safeParse({
      nombre: "María Gómez",
      documento: "4.123.456-7",
      telefono: "099 123 456",
      correo: "maria@correo.com",
      direccion: "",
    });
    expect(resultado.success).toBe(true);
  });

  it("rechaza un cliente sin correo, que es por donde le llegan los avisos", () => {
    const resultado = esquemaCliente.safeParse({
      nombre: "María Gómez",
      documento: "41234567",
      telefono: "099123456",
      correo: "",
      direccion: "",
    });
    expect(resultado.success).toBe(false);
  });

  it("normaliza la matrícula a mayúsculas y sin espacios", () => {
    const resultado = esquemaVehiculo.safeParse({
      clienteId: "c1",
      matricula: "sbc 1234",
      marca: "Volkswagen",
      modelo: "Gol",
      anio: "2015",
      kilometraje: "120000",
    });
    expect(resultado.success).toBe(true);
    if (resultado.success) {
      expect(resultado.data.matricula).toBe("SBC1234");
      expect(resultado.data.anio).toBe(2015);
    }
  });

  it("rechaza una matrícula con formato inválido", () => {
    const resultado = esquemaVehiculo.safeParse({
      clienteId: "c1",
      matricula: "12AB",
      marca: "Fiat",
      modelo: "Uno",
      anio: 2010,
      kilometraje: 0,
    });
    expect(resultado.success).toBe(false);
  });

  it("normaliza el código del insumo a mayúsculas y rechaza precios negativos", () => {
    const bien = esquemaInsumo.safeParse({
      codigo: "fre-001",
      nombre: "Pastillas",
      precio: "1850",
    });
    expect(bien.success && bien.data.codigo).toBe("FRE-001");
    const mal = esquemaInsumo.safeParse({ codigo: "FRE-001", nombre: "Pastillas", precio: "-1" });
    expect(mal.success).toBe(false);
  });
});

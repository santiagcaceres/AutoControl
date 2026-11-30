import { describe, expect, it } from "vitest";
import { puede } from "./permisos";

describe("permisos por rol (Tabla 19)", () => {
  it("el mecánico no accede a cobros, gastos, balance ni usuarios (RN23)", () => {
    expect(puede("mecanico", "cobros.ver")).toBe(false);
    expect(puede("mecanico", "gastos.ver")).toBe(false);
    expect(puede("mecanico", "usuarios.gestionar")).toBe(false);
    expect(puede("mecanico", "panel.ver")).toBe(false);
  });

  it("el mecánico consulta clientes y vehículos pero no los modifica", () => {
    expect(puede("mecanico", "clientes.editar")).toBe(false);
  });

  it("recepción cobra pero no anula cobros, y ve el balance sin modificar gastos", () => {
    expect(puede("recepcionista", "cobros.registrar")).toBe(true);
    expect(puede("recepcionista", "cobros.anular")).toBe(false);
    expect(puede("recepcionista", "gastos.ver")).toBe(true);
    expect(puede("recepcionista", "gastos.editar")).toBe(false);
  });

  it("solo administración ve la información económica del panel y gestiona usuarios", () => {
    expect(puede("recepcionista", "panel.economico")).toBe(false);
    expect(puede("administrador", "panel.economico")).toBe(true);
    expect(puede("administrador", "usuarios.gestionar")).toBe(true);
  });
});

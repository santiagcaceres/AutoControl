import { describe, expect, it } from "vitest";
import { esquemaLogin } from "./login";

describe("validación del login", () => {
  it("acepta un correo y una contraseña correctos", () => {
    const resultado = esquemaLogin.safeParse({
      correo: "santiago@taller.com",
      contrasena: "clave12345",
    });
    expect(resultado.success).toBe(true);
  });

  it("saca los espacios del correo", () => {
    const resultado = esquemaLogin.safeParse({
      correo: "  santiago@taller.com  ",
      contrasena: "clave12345",
    });
    expect(resultado.success).toBe(true);
    if (resultado.success) {
      expect(resultado.data.correo).toBe("santiago@taller.com");
    }
  });

  it("rechaza un correo vacío", () => {
    const resultado = esquemaLogin.safeParse({ correo: "", contrasena: "clave12345" });
    expect(resultado.success).toBe(false);
  });

  it("rechaza un correo sin formato válido", () => {
    const resultado = esquemaLogin.safeParse({ correo: "santiago@", contrasena: "clave12345" });
    expect(resultado.success).toBe(false);
  });

  it("rechaza una contraseña de menos de 8 caracteres", () => {
    const resultado = esquemaLogin.safeParse({
      correo: "santiago@taller.com",
      contrasena: "corta",
    });
    expect(resultado.success).toBe(false);
  });

  it("rechaza una contraseña vacía", () => {
    const resultado = esquemaLogin.safeParse({ correo: "santiago@taller.com", contrasena: "" });
    expect(resultado.success).toBe(false);
  });
});

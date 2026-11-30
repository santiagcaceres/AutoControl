import { describe, expect, it } from "vitest";
import { USUARIOS_INICIALES, controlarUsuario, mecanicosActivos } from "./usuarios";

const admin = USUARIOS_INICIALES[0];

describe("usuarios del taller", () => {
  it("permite dar de alta un usuario nuevo", () => {
    const control = controlarUsuario(
      { correo: "ana@autocontrol.uy", rol: "mecanico", activo: true },
      USUARIOS_INICIALES
    );
    expect(control.permitido).toBe(true);
  });

  it("no permite repetir el correo, aunque cambien las mayúsculas", () => {
    const control = controlarUsuario(
      { correo: "Juan@Autocontrol.uy", rol: "mecanico", activo: true },
      USUARIOS_INICIALES
    );
    expect(control).toEqual({ permitido: false, motivo: "Ya hay un usuario con ese correo" });
  });

  it("no permite desactivar al único administrador", () => {
    const control = controlarUsuario({ ...admin, activo: false }, USUARIOS_INICIALES);
    expect(control.permitido).toBe(false);
  });

  it("no permite quitarle el rol al único administrador", () => {
    const control = controlarUsuario({ ...admin, rol: "recepcionista" }, USUARIOS_INICIALES);
    expect(control.permitido).toBe(false);
  });

  it("permite desactivar un administrador si queda otro activo", () => {
    const usuarios = [
      ...USUARIOS_INICIALES,
      {
        id: "u-otro",
        nombre: "Otro",
        correo: "otro@a.uy",
        rol: "administrador" as const,
        activo: true,
      },
    ];
    expect(controlarUsuario({ ...admin, activo: false }, usuarios).permitido).toBe(true);
  });

  it("los mecánicos desactivados no aparecen para asignar órdenes", () => {
    const usuarios = USUARIOS_INICIALES.map((u) =>
      u.id === "u-diego" ? { ...u, activo: false } : u
    );
    expect(mecanicosActivos(usuarios).map((u) => u.id)).toEqual(["u-juan"]);
  });
});

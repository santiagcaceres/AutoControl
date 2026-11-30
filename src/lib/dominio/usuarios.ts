import type { Rol, Usuario } from "./tipos";
import type { Control } from "./agenda";

export const NOMBRE_ROL: Record<Rol, string> = {
  administrador: "Administrador",
  recepcionista: "Recepcionista",
  mecanico: "Mecánico",
};

export const USUARIOS_INICIALES: Usuario[] = [
  {
    id: "u-admin",
    nombre: "Usuario de prueba",
    correo: "prueba@autocontrol.uy",
    rol: "administrador",
    activo: true,
  },
  {
    id: "u-recepcion",
    nombre: "Laura Méndez",
    correo: "laura@autocontrol.uy",
    rol: "recepcionista",
    activo: true,
  },
  {
    id: "u-juan",
    nombre: "Juan Pérez",
    correo: "juan@autocontrol.uy",
    rol: "mecanico",
    activo: true,
  },
  {
    id: "u-diego",
    nombre: "Diego Silva",
    correo: "diego@autocontrol.uy",
    rol: "mecanico",
    activo: true,
  },
];

const administradoresActivos = (usuarios: Usuario[]) =>
  usuarios.filter((u) => u.activo && u.rol === "administrador");

// Reglas para dar de alta o modificar un usuario (RF2)
export function controlarUsuario(
  cambio: Pick<Usuario, "correo" | "rol" | "activo"> & { id?: string },
  usuarios: Usuario[]
): Control {
  const correo = cambio.correo.trim().toLowerCase();
  if (usuarios.some((u) => u.id !== cambio.id && u.correo.toLowerCase() === correo)) {
    return { permitido: false, motivo: "Ya hay un usuario con ese correo" };
  }
  // El taller nunca puede quedar sin un administrador activo
  const despues = cambio.id
    ? usuarios.map((u) => (u.id === cambio.id ? { ...u, ...cambio } : u))
    : [...usuarios, { ...cambio, id: "nuevo", nombre: "" }];
  if (administradoresActivos(despues).length === 0) {
    return {
      permitido: false,
      motivo: "El taller tiene que tener al menos un administrador activo",
    };
  }
  return { permitido: true };
}

export const usuariosActivos = (usuarios: Usuario[]) => usuarios.filter((u) => u.activo);
export const mecanicosActivos = (usuarios: Usuario[]) =>
  usuarios.filter((u) => u.activo && u.rol === "mecanico");

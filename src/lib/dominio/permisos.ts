import type { Rol } from "./tipos";

// Permisos por rol, tal como los define la matriz de permisos del anteproyecto (Tabla 19).
export type Permiso =
  | "clientes.editar"
  | "clientes.borrar"
  | "ordenes.abrir"
  | "cobros.ver"
  | "cobros.registrar"
  | "cobros.anular"
  | "gastos.ver"
  | "gastos.editar"
  | "insumos.editar"
  | "horarios.configurar"
  | "turnos.gestionar"
  | "panel.ver"
  | "panel.economico"
  | "usuarios.gestionar";

const PERMISOS: Record<Permiso, Rol[]> = {
  "clientes.editar": ["administrador", "recepcionista"],
  "clientes.borrar": ["administrador"],
  "ordenes.abrir": ["administrador", "recepcionista"],
  "cobros.ver": ["administrador", "recepcionista"],
  "cobros.registrar": ["administrador", "recepcionista"],
  "cobros.anular": ["administrador"],
  "gastos.ver": ["administrador", "recepcionista"],
  "gastos.editar": ["administrador"],
  "insumos.editar": ["administrador"],
  "horarios.configurar": ["administrador"],
  "turnos.gestionar": ["administrador", "recepcionista"],
  "panel.ver": ["administrador", "recepcionista"],
  "panel.economico": ["administrador"],
  "usuarios.gestionar": ["administrador"],
};

export function puede(rol: Rol, permiso: Permiso) {
  return PERMISOS[permiso].includes(rol);
}

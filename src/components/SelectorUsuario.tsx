"use client";

import { cambiarUsuarioActual, useDatos, usuarioActual } from "@/lib/datos/almacen";
import { NOMBRE_ROL, usuariosActivos } from "@/lib/dominio/usuarios";

// Solo existe en el modo de demostración: permite probar el sistema con cada rol
// (por ejemplo, tomar una orden como mecánico y verificarla como recepcionista).
export default function SelectorUsuario() {
  const datos = useDatos();
  return (
    <label className="flex items-center gap-2 text-sm text-muted-foreground">
      <span className="hidden sm:inline">Probar como</span>
      <select
        aria-label="Probar como"
        value={usuarioActual(datos).id}
        onChange={(e) => cambiarUsuarioActual(e.target.value)}
        className="h-9 rounded-xl border border-input bg-background px-2.5 text-sm text-foreground outline-none focus:border-primary"
      >
        {usuariosActivos(datos.usuarios).map((u) => (
          <option key={u.id} value={u.id}>
            {u.nombre} · {NOMBRE_ROL[u.rol]}
          </option>
        ))}
      </select>
    </label>
  );
}

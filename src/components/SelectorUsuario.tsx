"use client";

import { USUARIOS, cambiarUsuarioActual, useDatos } from "@/lib/datos/almacen";

const NOMBRE_ROL = {
  administrador: "Administrador",
  recepcionista: "Recepcionista",
  mecanico: "Mecánico",
};

// Solo existe en el modo de demostración: permite probar el sistema con cada rol
// (por ejemplo, tomar una orden como mecánico y verificarla como recepcionista).
export default function SelectorUsuario() {
  const datos = useDatos();
  return (
    <label className="flex items-center gap-2 text-sm text-slate-600">
      <span className="hidden sm:inline">Probar como</span>
      <select
        aria-label="Probar como"
        value={datos.usuarioActualId}
        onChange={(e) => cambiarUsuarioActual(e.target.value)}
        className="rounded-md border border-slate-300 bg-white px-2 py-1 text-sm"
      >
        {USUARIOS.map((u) => (
          <option key={u.id} value={u.id}>
            {u.nombre} ({NOMBRE_ROL[u.rol]})
          </option>
        ))}
      </select>
    </label>
  );
}

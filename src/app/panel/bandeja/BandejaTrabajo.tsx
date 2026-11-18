"use client";

import { useState } from "react";
import Link from "next/link";
import { USUARIOS, cambiarEstado, useDatos, usuarioActual } from "@/lib/datos/almacen";
import { Aviso, Boton, InsigniaEstado, Tarjeta, claseEntrada } from "@/components/ui";

// Bandeja de trabajo (RF24): las órdenes esperando mecánico, a la vista de todos.
// El mecánico toma la que va a hacer; recepción también puede asignarla.
export default function BandejaTrabajo() {
  const datos = useDatos();
  const usuario = usuarioActual(datos);
  const [elegidos, setElegidos] = useState<Record<string, string>>({});
  const [mensaje, setMensaje] = useState<{ tipo: "error" | "info"; texto: string } | null>(null);

  const pendientes = datos.ordenes
    .filter((o) => o.estado === "pendiente_asignacion")
    .sort((a, b) => a.numero - b.numero);
  const mias = datos.ordenes.filter(
    (o) => o.mecanicoId === usuario.id && ["asignada", "en_proceso"].includes(o.estado)
  );
  const vehiculo = (id: string) => datos.vehiculos.find((v) => v.id === id);

  function tomar(ordenId: string) {
    try {
      cambiarEstado(ordenId, "asignada", { mecanicoElegido: elegidos[ordenId] || null });
      setMensaje({ tipo: "info", texto: "Orden asignada" });
    } catch (e) {
      setMensaje({ tipo: "error", texto: (e as Error).message });
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Bandeja de trabajo</h1>
      {mensaje && <Aviso tipo={mensaje.tipo}>{mensaje.texto}</Aviso>}

      <Tarjeta titulo={`Esperando mecánico (${pendientes.length})`}>
        {pendientes.length === 0 ? (
          <p className="text-sm text-slate-500">No hay trabajos esperando.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {pendientes.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center gap-3 py-3">
                <Link href={`/panel/ordenes/${o.id}`} className="font-medium underline">
                  Orden {o.numero}
                </Link>
                <span className="font-mono">{vehiculo(o.vehiculoId)?.matricula}</span>
                <span className="text-slate-600">{o.pedidoCliente}</span>
                <span className="ml-auto flex items-center gap-2">
                  {usuario.rol !== "mecanico" && (
                    <select
                      aria-label="Mecánico"
                      className={`${claseEntrada} w-44`}
                      value={elegidos[o.id] ?? ""}
                      onChange={(e) => setElegidos({ ...elegidos, [o.id]: e.target.value })}
                    >
                      <option value="">Elegí el mecánico</option>
                      {USUARIOS.filter((u) => u.rol === "mecanico").map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.nombre}
                        </option>
                      ))}
                    </select>
                  )}
                  <Boton onClick={() => tomar(o.id)}>
                    {usuario.rol === "mecanico" ? "Tomar" : "Asignar"}
                  </Boton>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Tarjeta>

      {usuario.rol === "mecanico" && (
        <Tarjeta titulo="Mis trabajos">
          {mias.length === 0 ? (
            <p className="text-sm text-slate-500">No tenés trabajos asignados.</p>
          ) : (
            <ul className="space-y-2">
              {mias.map((o) => (
                <li key={o.id} className="flex flex-wrap items-center gap-3 text-sm">
                  <Link href={`/panel/ordenes/${o.id}`} className="font-medium underline">
                    Orden {o.numero}
                  </Link>
                  <span className="font-mono">{vehiculo(o.vehiculoId)?.matricula}</span>
                  <span className="text-slate-600">{o.pedidoCliente}</span>
                  <InsigniaEstado estado={o.estado} />
                </li>
              ))}
            </ul>
          )}
        </Tarjeta>
      )}
    </div>
  );
}

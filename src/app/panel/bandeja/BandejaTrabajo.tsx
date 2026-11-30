"use client";

import { useState } from "react";
import Link from "next/link";
import { Inbox, Wrench } from "lucide-react";
import { cambiarEstado, useDatos, usuarioActual } from "@/lib/datos/almacen";
import { mecanicosActivos } from "@/lib/dominio/usuarios";
import {
  Aviso,
  Boton,
  EncabezadoPagina,
  InsigniaEstado,
  Tarjeta,
  claseEntrada,
  useNotificacion,
} from "@/components/ui";

// Bandeja de trabajo (RF24): las órdenes esperando mecánico, a la vista de todos.
// El mecánico toma la que va a hacer; recepción también puede asignarla.
export default function BandejaTrabajo() {
  const datos = useDatos();
  const usuario = usuarioActual(datos);
  const [elegidos, setElegidos] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const { notificar, notificacion } = useNotificacion();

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
      notificar(usuario.rol === "mecanico" ? "Tomaste la orden" : "Orden asignada");
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <div>
      <EncabezadoPagina
        antetitulo="Bandeja de trabajo"
        titulo="Trabajos esperando mecánico"
        descripcion={
          usuario.rol === "mecanico"
            ? "Elegí el trabajo que vas a hacer. Queda asignado a vos."
            : "Las órdenes que ya pasaron por recepción y esperan que alguien las tome."
        }
      />
      {error && (
        <div className="mb-5">
          <Aviso tipo="error">{error}</Aviso>
        </div>
      )}

      <Tarjeta titulo={`Esperando mecánico (${pendientes.length})`}>
        {pendientes.length === 0 ? (
          <div className="flex flex-col items-center py-10 text-center text-sm text-muted-foreground">
            <Inbox className="mb-3 size-8 text-primary/40" />
            No hay trabajos esperando.
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {pendientes.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center gap-3 py-4">
                <span className="flex size-10 items-center justify-center rounded-xl bg-warning/15 text-warning">
                  <Wrench className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/panel/ordenes/${o.id}`}
                    className="font-semibold text-primary hover:underline"
                  >
                    Orden {o.numero}
                  </Link>
                  <p className="text-sm text-muted-foreground">
                    <span className="font-mono text-foreground">
                      {vehiculo(o.vehiculoId)?.matricula}
                    </span>{" "}
                    · {o.pedidoCliente}
                  </p>
                </div>
                <span className="flex items-center gap-2">
                  {usuario.rol !== "mecanico" && (
                    <select
                      aria-label="Mecánico"
                      className={`${claseEntrada} h-9 w-44`}
                      value={elegidos[o.id] ?? ""}
                      onChange={(e) => setElegidos({ ...elegidos, [o.id]: e.target.value })}
                    >
                      <option value="">Elegí el mecánico</option>
                      {mecanicosActivos(datos.usuarios).map((m) => (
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
        <Tarjeta titulo="Mis trabajos" className="mt-5">
          {mias.length === 0 ? (
            <p className="text-sm text-muted-foreground">No tenés trabajos asignados.</p>
          ) : (
            <ul className="divide-y divide-border">
              {mias.map((o) => (
                <li key={o.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
                  <Link
                    href={`/panel/ordenes/${o.id}`}
                    className="font-semibold text-primary hover:underline"
                  >
                    Orden {o.numero}
                  </Link>
                  <span className="font-mono">{vehiculo(o.vehiculoId)?.matricula}</span>
                  <span className="min-w-0 flex-1 text-muted-foreground">{o.pedidoCliente}</span>
                  <InsigniaEstado estado={o.estado} />
                </li>
              ))}
            </ul>
          )}
        </Tarjeta>
      )}
      {notificacion}
    </div>
  );
}

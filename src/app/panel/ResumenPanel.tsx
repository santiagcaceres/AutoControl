"use client";

import { useState } from "react";
import Link from "next/link";
import { NOMBRE_ESTADO, ORDEN_ESTADOS } from "@/lib/dominio/estados";
import { calcularTotales, formatearPesos } from "@/lib/dominio/totales";
import { borrarTodo, cargarDatosDeEjemplo, nombreUsuario, useDatos } from "@/lib/datos/almacen";
import { Boton, InsigniaEstado, Tarjeta } from "@/components/ui";

export default function ResumenPanel() {
  const { ordenes, clientes, vehiculos } = useDatos();
  const [confirmarBorrado, setConfirmarBorrado] = useState(false);

  const abiertas = ordenes.filter((o) => o.estado !== "entregada");
  const enRevision = ordenes.filter((o) => o.estado === "en_revision").length;
  const esperando = ordenes.filter((o) => o.estado === "pendiente_asignacion").length;
  const facturado = ordenes
    .filter((o) => o.estado === "entregada")
    .reduce((suma, o) => suma + calcularTotales(o.lineas).total, 0);
  const vehiculo = (id: string) => vehiculos.find((v) => v.id === id);

  const indicadores = [
    { titulo: "Órdenes abiertas", valor: abiertas.length },
    { titulo: "Esperando mecánico", valor: esperando },
    { titulo: "Para verificar", valor: enRevision },
    { titulo: "Entregado", valor: formatearPesos(facturado) },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Panel</h1>

      {ordenes.length === 0 && clientes.length === 0 && (
        <Tarjeta titulo="Empezar a probar">
          <p className="text-sm text-slate-600">
            Todavía no hay datos. Podés cargarlos a mano desde Clientes, o cargar tres clientes con
            sus vehículos y órdenes de ejemplo para recorrer el sistema.
          </p>
          <Boton className="mt-4" onClick={() => cargarDatosDeEjemplo()}>
            Cargar datos de ejemplo
          </Boton>
        </Tarjeta>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {indicadores.map((i) => (
          <div key={i.titulo} className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-sm text-slate-500">{i.titulo}</p>
            <p className="mt-1 text-2xl font-semibold">{i.valor}</p>
          </div>
        ))}
      </div>

      <Tarjeta titulo="Órdenes por estado">
        <div className="flex flex-wrap gap-3">
          {ORDEN_ESTADOS.filter((e) => e !== "agendada").map((estado) => (
            <div key={estado} className="flex items-center gap-2 text-sm">
              <InsigniaEstado estado={estado} />
              <span className="font-medium">
                {ordenes.filter((o) => o.estado === estado).length}
              </span>
            </div>
          ))}
        </div>
      </Tarjeta>

      <Tarjeta titulo="Órdenes en curso">
        {abiertas.length === 0 ? (
          <p className="text-sm text-slate-500">No hay órdenes en curso.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {abiertas
              .sort((a, b) => a.numero - b.numero)
              .map((o) => (
                <li key={o.id} className="flex flex-wrap items-center gap-3 py-2 text-sm">
                  <Link href={`/panel/ordenes/${o.id}`} className="font-medium underline">
                    Orden {o.numero}
                  </Link>
                  <span className="font-mono">{vehiculo(o.vehiculoId)?.matricula}</span>
                  <span className="text-slate-600">{o.pedidoCliente}</span>
                  <span className="text-slate-500">· {nombreUsuario(o.mecanicoId)}</span>
                  <span className="ml-auto">
                    <InsigniaEstado estado={o.estado} />
                  </span>
                </li>
              ))}
          </ul>
        )}
      </Tarjeta>

      {(ordenes.length > 0 || clientes.length > 0) && (
        <div className="text-right">
          {confirmarBorrado ? (
            <span className="inline-flex items-center gap-2 text-sm">
              ¿Borrar todos los datos de prueba de este navegador?
              <Boton
                variante="peligro"
                onClick={() => {
                  borrarTodo();
                  setConfirmarBorrado(false);
                }}
              >
                Sí, borrar
              </Boton>
              <Boton variante="secundario" onClick={() => setConfirmarBorrado(false)}>
                No
              </Boton>
            </span>
          ) : (
            <Boton variante="secundario" onClick={() => setConfirmarBorrado(true)}>
              Borrar los datos de prueba
            </Boton>
          )}
        </div>
      )}
      <p className="text-xs text-slate-400">
        Estados disponibles: {ORDEN_ESTADOS.map((e) => NOMBRE_ESTADO[e]).join(" → ")}.
      </p>
    </div>
  );
}

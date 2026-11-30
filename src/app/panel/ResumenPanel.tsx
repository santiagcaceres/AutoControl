"use client";

import { useState } from "react";
import Link from "next/link";
import { CircleCheck, ClipboardList, Inbox, Sparkles, Trash2, Wallet } from "lucide-react";
import { ORDEN_ESTADOS } from "@/lib/dominio/estados";
import { calcularTotales, formatearPesos } from "@/lib/dominio/totales";
import {
  borrarTodo,
  cargarDatosDeEjemplo,
  nombreUsuario,
  useDatos,
  usuarioActual,
} from "@/lib/datos/almacen";
import { Boton, EncabezadoPagina, InsigniaEstado, Tarjeta } from "@/components/ui";
import { puede } from "@/lib/dominio/permisos";
import { Car } from "lucide-react";

export default function ResumenPanel() {
  const datos = useDatos();
  const { ordenes, clientes, vehiculos } = datos;
  const usuario = usuarioActual(datos);
  const [confirmarBorrado, setConfirmarBorrado] = useState(false);

  // El mecánico no usa el panel: su lugar de trabajo es la bandeja (Tabla 19)
  if (!puede(usuario.rol, "panel.ver")) {
    return (
      <div>
        <EncabezadoPagina
          antetitulo="Resumen del taller"
          titulo={`Hola, ${usuario.nombre.split(" ")[0]}`}
          descripcion="El panel del taller es para administración y recepción."
        />
        <Tarjeta>
          <p className="text-sm text-muted-foreground">
            Tus trabajos y los que esperan mecánico están en la{" "}
            <Link href="/panel/bandeja" className="font-medium text-primary hover:underline">
              Bandeja
            </Link>
            .
          </p>
        </Tarjeta>
      </div>
    );
  }

  const abiertas = ordenes.filter((o) => o.estado !== "entregada");
  const enRevision = ordenes.filter((o) => o.estado === "en_revision").length;
  const esperando = ordenes.filter((o) => o.estado === "pendiente_asignacion").length;
  const facturado = ordenes
    .filter((o) => o.estado === "entregada")
    .reduce((suma, o) => suma + calcularTotales(o.lineas).total, 0);
  const vehiculo = (id: string) => vehiculos.find((v) => v.id === id);

  const indicadores = [
    { titulo: "Órdenes abiertas", valor: abiertas.length, icono: ClipboardList },
    { titulo: "Esperando mecánico", valor: esperando, icono: Inbox },
    { titulo: "Para verificar", valor: enRevision, icono: CircleCheck },
    // Los importes solo los ve administración (RF20)
    puede(usuario.rol, "panel.economico")
      ? { titulo: "Entregado", valor: formatearPesos(facturado), icono: Wallet }
      : {
          titulo: "Vehículos en el taller",
          valor: new Set(abiertas.map((o) => o.vehiculoId)).size,
          icono: Car,
        },
  ];

  return (
    <div>
      <EncabezadoPagina
        antetitulo="Resumen del taller"
        titulo={`Hola, ${usuario.nombre.split(" ")[0]}`}
        descripcion="Todo lo importante de tu operación, en un solo lugar."
      />

      {ordenes.length === 0 && clientes.length === 0 && (
        <div className="mb-5 flex flex-col items-start justify-between gap-4 rounded-2xl border border-primary/20 bg-primary/5 p-5 sm:flex-row sm:items-center">
          <div>
            <p className="font-semibold">Empezá a probar</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Todavía no hay datos. Cargalos a mano desde Clientes, o cargá tres clientes con sus
              vehículos y órdenes de ejemplo para recorrer el sistema.
            </p>
          </div>
          <Boton onClick={() => cargarDatosDeEjemplo()}>
            <Sparkles />
            Cargar datos de ejemplo
          </Boton>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {indicadores.map(({ titulo, valor, icono: Icono }) => (
          <div key={titulo} className="rounded-2xl border border-border bg-card p-5">
            <Icono className="size-5 text-primary" />
            <p className="mt-4 text-sm text-muted-foreground">{titulo}</p>
            <p className="mt-1 text-2xl font-semibold">{valor}</p>
          </div>
        ))}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[2fr_1fr]">
        <Tarjeta
          titulo="Órdenes en curso"
          acciones={
            <Link
              href="/panel/ordenes"
              className="text-sm font-medium text-primary hover:underline"
            >
              Ver todas
            </Link>
          }
        >
          {abiertas.length === 0 ? (
            <p className="text-sm text-muted-foreground">No hay órdenes en curso.</p>
          ) : (
            <ul className="divide-y divide-border">
              {abiertas
                .sort((a, b) => a.numero - b.numero)
                .map((o) => (
                  <li
                    key={o.id}
                    className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3 text-sm"
                  >
                    <Link
                      href={`/panel/ordenes/${o.id}`}
                      className="font-semibold text-primary hover:underline"
                    >
                      Orden {o.numero}
                    </Link>
                    <span className="font-mono text-xs">{vehiculo(o.vehiculoId)?.matricula}</span>
                    <span className="min-w-0 flex-1 truncate text-muted-foreground">
                      {o.pedidoCliente}
                    </span>
                    <span className="text-muted-foreground">
                      {nombreUsuario(datos, o.mecanicoId)}
                    </span>
                    <InsigniaEstado estado={o.estado} />
                  </li>
                ))}
            </ul>
          )}
        </Tarjeta>

        <Tarjeta titulo="Órdenes por estado">
          <ul className="space-y-3">
            {ORDEN_ESTADOS.filter((e) => e !== "agendada").map((estado) => (
              <li key={estado} className="flex items-center justify-between text-sm">
                <InsigniaEstado estado={estado} />
                <span className="font-semibold">
                  {ordenes.filter((o) => o.estado === estado).length}
                </span>
              </li>
            ))}
          </ul>
        </Tarjeta>
      </div>

      {(ordenes.length > 0 || clientes.length > 0) && (
        <div className="mt-6 flex justify-end">
          {confirmarBorrado ? (
            <span className="inline-flex flex-wrap items-center gap-2 text-sm">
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
            <Boton variante="fantasma" onClick={() => setConfirmarBorrado(true)}>
              <Trash2 />
              Borrar los datos de prueba
            </Boton>
          )}
        </div>
      )}
    </div>
  );
}

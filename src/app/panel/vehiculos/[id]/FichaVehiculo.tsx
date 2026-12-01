"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  ClipboardList,
  Gauge,
  Package,
  UserRound,
  Wrench,
} from "lucide-react";
import { historialVehiculo, resumenHistorial } from "@/lib/dominio/historial";
import { formatearPesos } from "@/lib/dominio/totales";
import { useDatos } from "@/lib/datos/almacen";
import { EncabezadoPagina, InsigniaEstado, Tarjeta, formatearFecha } from "@/components/ui";

// Ficha del vehículo con su historial de intervenciones (RF13, RN7)
export default function FichaVehiculo() {
  const { id } = useParams<{ id: string }>();
  const datos = useDatos();
  const vehiculo = datos.vehiculos.find((v) => v.id === id);

  if (!vehiculo) {
    return (
      <div className="space-y-4">
        <p className="text-muted-foreground">
          No se encontró el vehículo. Puede que se haya cargado en otro navegador.
        </p>
        <Link href="/panel/vehiculos" className="font-medium text-primary hover:underline">
          Volver a los vehículos
        </Link>
      </div>
    );
  }

  const cliente = datos.clientes.find((c) => c.id === vehiculo.clienteId);
  const historial = historialVehiculo(datos.ordenes, vehiculo.id);
  const resumen = resumenHistorial(historial);

  const datosResumen = [
    { titulo: "Visitas al taller", valor: resumen.visitas, icono: ClipboardList },
    {
      titulo: "Última visita",
      valor: resumen.ultimaVisita ? formatearFecha(resumen.ultimaVisita) : "—",
      icono: CalendarDays,
    },
    {
      titulo: "Kilometraje registrado",
      valor: `${vehiculo.kilometraje.toLocaleString("es-UY")} km`,
      icono: Gauge,
    },
    {
      titulo: "Total de lo entregado",
      valor: formatearPesos(resumen.totalEntregado),
      icono: Wrench,
    },
  ];

  return (
    <div className="mx-auto max-w-5xl">
      <Link
        href="/panel/vehiculos"
        className="mb-7 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Volver a vehículos
      </Link>
      <EncabezadoPagina
        antetitulo={`Vehículo ${vehiculo.matricula}`}
        titulo={`${vehiculo.marca} ${vehiculo.modelo} ${vehiculo.anio}`}
        descripcion={
          <span className="inline-flex items-center gap-2">
            <UserRound className="size-4" />
            {cliente ? `${cliente.nombre} · Tel. ${cliente.telefono}` : "Sin cliente"}
          </span>
        }
      />

      <div className="mb-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {datosResumen.map(({ titulo, valor, icono: Icono }) => (
          <div key={titulo} className="flex flex-col rounded-2xl border border-border bg-card p-5">
            <Icono className="size-5 text-primary" />
            <p className="mt-4 mb-1 text-sm text-muted-foreground">{titulo}</p>
            <p className="mt-auto text-xl font-semibold">{valor}</p>
          </div>
        ))}
      </div>

      <Tarjeta titulo="Historial de intervenciones">
        {historial.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Este vehículo todavía no tiene órdenes. El historial se arma solo con cada orden que se
            abra.
          </p>
        ) : (
          <ol className="relative space-y-5 border-l-2 border-primary/15 pl-6">
            {historial.map((i) => (
              <li key={i.orden.id} className="relative">
                <span className="absolute top-1.5 -left-[31px] size-3 rounded-full border-2 border-card bg-primary" />
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <Link
                    href={`/panel/ordenes/${i.orden.id}`}
                    className="font-semibold text-primary hover:underline"
                  >
                    Orden #{i.orden.numero}
                  </Link>
                  <span className="text-sm text-muted-foreground">
                    {formatearFecha(i.fecha)}
                    {i.kilometraje !== null && <> · {i.kilometraje.toLocaleString("es-UY")} km</>}
                    {i.entregada && <> · entregada el {formatearFecha(i.entregada)}</>}
                  </span>
                  <InsigniaEstado estado={i.orden.estado} />
                  <span className="ml-auto font-semibold">{formatearPesos(i.total)}</span>
                </div>
                <p className="mt-1 text-sm">{i.orden.pedidoCliente}</p>
                {(i.trabajos.length > 0 || i.repuestos.length > 0) && (
                  <div className="mt-2 grid gap-2 rounded-xl bg-muted p-3 text-sm sm:grid-cols-2">
                    <div>
                      <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-muted-foreground uppercase">
                        <Wrench className="size-3.5" />
                        Trabajo realizado
                      </p>
                      {i.trabajos.length === 0 ? (
                        <p className="text-muted-foreground">—</p>
                      ) : (
                        <ul className="list-inside list-disc">
                          {i.trabajos.map((t, n) => (
                            <li key={n}>{t}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                    <div>
                      <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-muted-foreground uppercase">
                        <Package className="size-3.5" />
                        Repuestos utilizados
                      </p>
                      {i.repuestos.length === 0 ? (
                        <p className="text-muted-foreground">—</p>
                      ) : (
                        <ul className="list-inside list-disc">
                          {i.repuestos.map((r, n) => (
                            <li key={n}>
                              {r.cantidad} × {r.descripcion}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ol>
        )}
      </Tarjeta>
    </div>
  );
}

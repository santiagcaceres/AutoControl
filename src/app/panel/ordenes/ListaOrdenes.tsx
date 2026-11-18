"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { EstadoOrden } from "@/lib/dominio/tipos";
import { NOMBRE_ESTADO, ORDEN_ESTADOS } from "@/lib/dominio/estados";
import { calcularTotales, formatearPesos } from "@/lib/dominio/totales";
import { crearOrden, nombreUsuario, useDatos } from "@/lib/datos/almacen";
import { erroresPorCampo, esquemaOrden } from "@/lib/validaciones/taller";
import { Boton, Campo, InsigniaEstado, Tarjeta, claseEntrada } from "@/components/ui";

export default function ListaOrdenes() {
  const router = useRouter();
  const { ordenes, vehiculos, clientes } = useDatos();
  const [filtro, setFiltro] = useState<EstadoOrden | "">("");
  const [vehiculoId, setVehiculoId] = useState("");
  const [pedido, setPedido] = useState("");
  const [errores, setErrores] = useState<Record<string, string>>({});

  const vehiculo = (id: string) => vehiculos.find((v) => v.id === id);
  const cliente = (id: string) => clientes.find((c) => c.id === vehiculo(id)?.clienteId);
  const visibles = ordenes
    .filter((o) => !filtro || o.estado === filtro)
    .sort((a, b) => b.numero - a.numero);

  // Apertura de la orden al recibir el vehículo (RF6)
  function abrir(evento: React.FormEvent) {
    evento.preventDefault();
    const resultado = esquemaOrden.safeParse({ vehiculoId, pedidoCliente: pedido });
    if (!resultado.success) {
      setErrores(erroresPorCampo(resultado.error));
      return;
    }
    const orden = crearOrden(resultado.data.vehiculoId, resultado.data.pedidoCliente);
    router.push(`/panel/ordenes/${orden.id}`);
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Órdenes de trabajo</h1>

      <Tarjeta titulo="Recibir un vehículo">
        {vehiculos.length === 0 ? (
          <p className="text-sm text-slate-500">
            Primero hay que registrar el vehículo en{" "}
            <Link href="/panel/vehiculos" className="underline">
              Vehículos
            </Link>
            .
          </p>
        ) : (
          <form
            onSubmit={abrir}
            noValidate
            className="grid gap-4 sm:grid-cols-[1fr_2fr_auto] sm:items-end"
          >
            <Campo etiqueta="Vehículo" error={errores.vehiculoId}>
              <select
                className={claseEntrada}
                value={vehiculoId}
                onChange={(e) => setVehiculoId(e.target.value)}
              >
                <option value="">Elegí el vehículo</option>
                {vehiculos.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.matricula} · {v.marca} {v.modelo}
                  </option>
                ))}
              </select>
            </Campo>
            <Campo etiqueta="Qué pide el cliente" error={errores.pedidoCliente}>
              <input
                className={claseEntrada}
                value={pedido}
                onChange={(e) => setPedido(e.target.value)}
              />
            </Campo>
            <Boton type="submit">Abrir orden</Boton>
          </form>
        )}
      </Tarjeta>

      <Tarjeta
        titulo={`Órdenes (${visibles.length})`}
        acciones={
          <select
            aria-label="Filtrar por estado"
            className={`${claseEntrada} sm:w-60`}
            value={filtro}
            onChange={(e) => setFiltro(e.target.value as EstadoOrden | "")}
          >
            <option value="">Todos los estados</option>
            {ORDEN_ESTADOS.map((estado) => (
              <option key={estado} value={estado}>
                {NOMBRE_ESTADO[estado]}
              </option>
            ))}
          </select>
        }
      >
        {visibles.length === 0 ? (
          <p className="text-sm text-slate-500">No hay órdenes.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2 pr-4 font-medium">N.º</th>
                  <th className="py-2 pr-4 font-medium">Vehículo</th>
                  <th className="py-2 pr-4 font-medium">Cliente</th>
                  <th className="py-2 pr-4 font-medium">Pedido</th>
                  <th className="py-2 pr-4 font-medium">Mecánico</th>
                  <th className="py-2 pr-4 font-medium">Estado</th>
                  <th className="py-2 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody>
                {visibles.map((o) => (
                  <tr key={o.id} className="border-b border-slate-100 last:border-0">
                    <td className="py-2 pr-4">
                      <Link href={`/panel/ordenes/${o.id}`} className="font-medium underline">
                        {o.numero}
                      </Link>
                    </td>
                    <td className="py-2 pr-4 font-mono">{vehiculo(o.vehiculoId)?.matricula}</td>
                    <td className="py-2 pr-4">{cliente(o.vehiculoId)?.nombre}</td>
                    <td className="py-2 pr-4">{o.pedidoCliente}</td>
                    <td className="py-2 pr-4">{nombreUsuario(o.mecanicoId)}</td>
                    <td className="py-2 pr-4">
                      <InsigniaEstado estado={o.estado} />
                    </td>
                    <td className="py-2 text-right">
                      {formatearPesos(calcularTotales(o.lineas).total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Tarjeta>
    </div>
  );
}

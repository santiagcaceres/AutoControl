"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ClipboardList, Plus, X } from "lucide-react";
import type { EstadoOrden } from "@/lib/dominio/tipos";
import { NOMBRE_ESTADO, ORDEN_ESTADOS } from "@/lib/dominio/estados";
import { type FiltroOrdenes, SIN_FILTRO, filtrarOrdenes } from "@/lib/dominio/busqueda";
import { calcularTotales, formatearPesos } from "@/lib/dominio/totales";
import { crearOrden, nombreUsuario, useDatos, usuarioActual } from "@/lib/datos/almacen";
import { puede } from "@/lib/dominio/permisos";
import { erroresPorCampo, esquemaOrden } from "@/lib/validaciones/taller";
import {
  Boton,
  Buscador,
  Campo,
  EncabezadoPagina,
  InsigniaEstado,
  Tabla,
  Tarjeta,
  claseCelda,
  claseEntrada,
} from "@/components/ui";

export default function ListaOrdenes() {
  const router = useRouter();
  const datos = useDatos();
  const { ordenes, vehiculos, clientes } = datos;
  const abrirPermitido = puede(usuarioActual(datos).rol, "ordenes.abrir");
  const [filtro, setFiltro] = useState<FiltroOrdenes>(SIN_FILTRO);
  const [abierto, setAbierto] = useState(false);
  const [vehiculoId, setVehiculoId] = useState("");
  const [pedido, setPedido] = useState("");
  const [kilometraje, setKilometraje] = useState("");
  const [errores, setErrores] = useState<Record<string, string>>({});

  const vehiculo = (id: string) => vehiculos.find((v) => v.id === id);
  const cliente = (id: string) => clientes.find((c) => c.id === vehiculo(id)?.clienteId);
  const visibles = filtrarOrdenes(ordenes, filtro, vehiculos, clientes);
  const filtrando = JSON.stringify(filtro) !== JSON.stringify(SIN_FILTRO);

  // Apertura de la orden al recibir el vehículo (RF6)
  function abrir(evento: React.FormEvent) {
    evento.preventDefault();
    const resultado = esquemaOrden.safeParse({ vehiculoId, pedidoCliente: pedido, kilometraje });
    if (!resultado.success) {
      setErrores(erroresPorCampo(resultado.error));
      return;
    }
    try {
      const { vehiculoId: id, pedidoCliente, kilometraje: km } = resultado.data;
      const orden = crearOrden(id, pedidoCliente, undefined, km);
      router.push(`/panel/ordenes/${orden.id}`);
    } catch (e) {
      setErrores({ kilometraje: (e as Error).message });
    }
  }

  return (
    <div>
      <EncabezadoPagina
        antetitulo="Órdenes de trabajo"
        titulo="Órdenes del taller"
        descripcion="Cada vehículo que entra al taller, con su estado, su mecánico y su total."
        accion={
          !abierto &&
          abrirPermitido && (
            <Boton onClick={() => setAbierto(true)} disabled={vehiculos.length === 0}>
              <Plus />
              Nueva orden
            </Boton>
          )
        }
      />

      {vehiculos.length === 0 && (
        <Tarjeta className="mb-5">
          <p className="text-sm text-muted-foreground">
            Para abrir una orden primero hay que registrar el vehículo en{" "}
            <Link href="/panel/vehiculos" className="font-medium text-primary hover:underline">
              Vehículos
            </Link>
            .
          </p>
        </Tarjeta>
      )}

      {abierto && (
        <Tarjeta
          titulo="Recibir un vehículo"
          className="mb-5"
          acciones={
            <button
              onClick={() => setAbierto(false)}
              aria-label="Cerrar"
              className="rounded-lg p-2 text-muted-foreground hover:bg-muted"
            >
              <X className="size-4" />
            </button>
          }
        >
          <form
            onSubmit={abrir}
            noValidate
            className="grid gap-4 sm:grid-cols-[1fr_2fr_10rem_auto] sm:items-start"
          >
            <Campo etiqueta="Vehículo *" error={errores.vehiculoId}>
              <select
                className={claseEntrada}
                value={vehiculoId}
                onChange={(e) => {
                  setVehiculoId(e.target.value);
                  // Se propone el último kilometraje registrado; se corrige con el del tablero
                  const elegido = vehiculos.find((v) => v.id === e.target.value);
                  setKilometraje(elegido ? String(elegido.kilometraje) : "");
                }}
              >
                <option value="">Elegí el vehículo</option>
                {vehiculos.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.matricula} · {v.marca} {v.modelo}
                  </option>
                ))}
              </select>
            </Campo>
            <Campo etiqueta="Qué pide el cliente *" error={errores.pedidoCliente}>
              <input
                className={claseEntrada}
                value={pedido}
                onChange={(e) => setPedido(e.target.value)}
              />
            </Campo>
            <Campo etiqueta="Kilometraje *" error={errores.kilometraje}>
              <input
                inputMode="numeric"
                className={claseEntrada}
                value={kilometraje}
                onChange={(e) => setKilometraje(e.target.value)}
              />
            </Campo>
            <Boton type="submit" tamano="grande" className="sm:mt-7">
              Abrir orden
            </Boton>
          </form>
        </Tarjeta>
      )}

      <Tarjeta>
        <div className="mb-5 flex flex-wrap items-center gap-3">
          <div className="flex min-w-64 flex-1">
            <Buscador
              etiqueta="Buscar orden"
              placeholder="Buscar por orden, matrícula, cliente o servicio..."
              valor={filtro.texto}
              alCambiar={(texto) => setFiltro({ ...filtro, texto })}
            />
          </div>
          <select
            aria-label="Filtrar por estado"
            className={`${claseEntrada} h-10 sm:w-56`}
            value={filtro.estado}
            onChange={(e) => setFiltro({ ...filtro, estado: e.target.value as EstadoOrden | "" })}
          >
            <option value="">Todos los estados</option>
            {ORDEN_ESTADOS.map((estado) => (
              <option key={estado} value={estado}>
                {NOMBRE_ESTADO[estado]}
              </option>
            ))}
          </select>
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            Desde
            <input
              type="date"
              aria-label="Abiertas desde"
              className={`${claseEntrada} h-10 w-40`}
              value={filtro.desde}
              onChange={(e) => setFiltro({ ...filtro, desde: e.target.value })}
            />
          </label>
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            Hasta
            <input
              type="date"
              aria-label="Abiertas hasta"
              className={`${claseEntrada} h-10 w-40`}
              value={filtro.hasta}
              onChange={(e) => setFiltro({ ...filtro, hasta: e.target.value })}
            />
          </label>
          {filtrando && (
            <Boton variante="fantasma" onClick={() => setFiltro(SIN_FILTRO)}>
              <X />
              Limpiar filtros
            </Boton>
          )}
          <span className="ml-auto text-sm text-muted-foreground">
            {visibles.length} de {ordenes.length} órdenes
          </span>
        </div>
        {visibles.length === 0 ? (
          <div className="flex flex-col items-center py-10 text-center text-sm text-muted-foreground">
            <ClipboardList className="mb-3 size-8 text-primary/40" />
            {ordenes.length === 0 ? "No hay órdenes." : "Ninguna orden coincide con los filtros."}
          </div>
        ) : (
          <Tabla
            encabezados={["Orden", "Vehículo", "Cliente", "Pedido", "Mecánico", "Estado", "Total"]}
          >
            {visibles.map((o) => (
              <tr key={o.id} className="hover:bg-muted/40">
                <td className={claseCelda}>
                  <Link
                    href={`/panel/ordenes/${o.id}`}
                    className="font-semibold text-primary hover:underline"
                  >
                    #{o.numero}
                  </Link>
                </td>
                <td className={`${claseCelda} font-mono`}>{vehiculo(o.vehiculoId)?.matricula}</td>
                <td className={claseCelda}>{cliente(o.vehiculoId)?.nombre}</td>
                <td className={`${claseCelda} text-muted-foreground`}>{o.pedidoCliente}</td>
                <td className={claseCelda}>{nombreUsuario(datos, o.mecanicoId)}</td>
                <td className={claseCelda}>
                  <InsigniaEstado estado={o.estado} />
                </td>
                <td className={`${claseCelda} text-right font-semibold`}>
                  {formatearPesos(calcularTotales(o.lineas).total)}
                </td>
              </tr>
            ))}
          </Tabla>
        )}
      </Tarjeta>
    </div>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ClipboardList, Plus, X } from "lucide-react";
import type { EstadoOrden } from "@/lib/dominio/tipos";
import { NOMBRE_ESTADO, ORDEN_ESTADOS } from "@/lib/dominio/estados";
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
  const [filtro, setFiltro] = useState<EstadoOrden | "">("");
  const [busqueda, setBusqueda] = useState("");
  const [abierto, setAbierto] = useState(false);
  const [vehiculoId, setVehiculoId] = useState("");
  const [pedido, setPedido] = useState("");
  const [errores, setErrores] = useState<Record<string, string>>({});

  const vehiculo = (id: string) => vehiculos.find((v) => v.id === id);
  const cliente = (id: string) => clientes.find((c) => c.id === vehiculo(id)?.clienteId);
  const texto = busqueda.trim().toLowerCase();
  const visibles = ordenes
    .filter((o) => !filtro || o.estado === filtro)
    .filter(
      (o) =>
        !texto ||
        [
          String(o.numero),
          vehiculo(o.vehiculoId)?.matricula ?? "",
          cliente(o.vehiculoId)?.nombre ?? "",
        ].some((x) => x.toLowerCase().includes(texto))
    )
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
            className="grid gap-4 sm:grid-cols-[1fr_2fr_auto] sm:items-end"
          >
            <Campo etiqueta="Vehículo *" error={errores.vehiculoId}>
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
            <Campo etiqueta="Qué pide el cliente *" error={errores.pedidoCliente}>
              <input
                className={claseEntrada}
                value={pedido}
                onChange={(e) => setPedido(e.target.value)}
              />
            </Campo>
            <Boton type="submit" tamano="grande">
              Abrir orden
            </Boton>
          </form>
        </Tarjeta>
      )}

      <Tarjeta>
        <div className="mb-5 flex flex-wrap items-center gap-3">
          <Buscador
            etiqueta="Buscar orden"
            placeholder="Buscar por orden, matrícula o cliente..."
            valor={busqueda}
            alCambiar={setBusqueda}
          />
          <select
            aria-label="Filtrar por estado"
            className={`${claseEntrada} h-10 sm:w-56`}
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
        </div>
        {visibles.length === 0 ? (
          <div className="flex flex-col items-center py-10 text-center text-sm text-muted-foreground">
            <ClipboardList className="mb-3 size-8 text-primary/40" />
            No hay órdenes.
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

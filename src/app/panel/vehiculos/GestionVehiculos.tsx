"use client";

import { useState } from "react";
import Link from "next/link";
import type { Vehiculo } from "@/lib/dominio/tipos";
import { eliminarVehiculo, guardarVehiculo, useDatos } from "@/lib/datos/almacen";
import { erroresPorCampo, esquemaVehiculo } from "@/lib/validaciones/taller";
import { Aviso, Boton, Campo, InsigniaEstado, Tarjeta, claseEntrada } from "@/components/ui";

const VACIO = { clienteId: "", matricula: "", marca: "", modelo: "", anio: "", kilometraje: "" };

export default function GestionVehiculos() {
  const { clientes, vehiculos, ordenes } = useDatos();
  const [busqueda, setBusqueda] = useState("");
  const [formulario, setFormulario] = useState(VACIO);
  const [editando, setEditando] = useState<string | null>(null);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [mensaje, setMensaje] = useState<{ tipo: "error" | "info"; texto: string } | null>(null);
  const [historial, setHistorial] = useState<string | null>(null);

  const nombreCliente = (id: string) => clientes.find((c) => c.id === id)?.nombre ?? "—";
  const texto = busqueda.trim().toLowerCase();
  const filtrados = vehiculos.filter(
    (v) =>
      !texto ||
      [v.matricula, v.marca, v.modelo, nombreCliente(v.clienteId)].some((x) =>
        x.toLowerCase().includes(texto)
      )
  );

  function cambiar(campo: keyof typeof VACIO, valor: string) {
    setFormulario({ ...formulario, [campo]: valor });
  }

  function empezarEdicion(v: Vehiculo) {
    setEditando(v.id);
    setFormulario({
      clienteId: v.clienteId,
      matricula: v.matricula,
      marca: v.marca,
      modelo: v.modelo,
      anio: String(v.anio),
      kilometraje: String(v.kilometraje),
    });
    setErrores({});
  }

  function cancelar() {
    setEditando(null);
    setFormulario(VACIO);
    setErrores({});
  }

  function enviar(evento: React.FormEvent) {
    evento.preventDefault();
    const resultado = esquemaVehiculo.safeParse(formulario);
    if (!resultado.success) {
      setErrores(erroresPorCampo(resultado.error));
      return;
    }
    try {
      guardarVehiculo(resultado.data, editando ?? undefined);
      setMensaje({ tipo: "info", texto: editando ? "Vehículo actualizado" : "Vehículo agregado" });
      cancelar();
    } catch (e) {
      setMensaje({ tipo: "error", texto: (e as Error).message });
    }
  }

  function borrar(id: string) {
    try {
      eliminarVehiculo(id);
      setMensaje({ tipo: "info", texto: "Vehículo eliminado" });
    } catch (e) {
      setMensaje({ tipo: "error", texto: (e as Error).message });
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Vehículos</h1>
      {mensaje && <Aviso tipo={mensaje.tipo}>{mensaje.texto}</Aviso>}

      <Tarjeta titulo={editando ? "Editar vehículo" : "Nuevo vehículo"}>
        {clientes.length === 0 ? (
          <p className="text-sm text-slate-500">
            Primero hay que registrar al cliente en{" "}
            <Link href="/panel/clientes" className="underline">
              Clientes
            </Link>
            .
          </p>
        ) : (
          <form onSubmit={enviar} noValidate className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-3">
              <Campo etiqueta="Cliente" error={errores.clienteId}>
                <select
                  className={claseEntrada}
                  value={formulario.clienteId}
                  onChange={(e) => cambiar("clienteId", e.target.value)}
                >
                  <option value="">Elegí el cliente</option>
                  {clientes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nombre} ({c.documento})
                    </option>
                  ))}
                </select>
              </Campo>
            </div>
            <Campo etiqueta="Matrícula" error={errores.matricula}>
              <input
                className={claseEntrada}
                value={formulario.matricula}
                onChange={(e) => cambiar("matricula", e.target.value)}
              />
            </Campo>
            <Campo etiqueta="Marca" error={errores.marca}>
              <input
                className={claseEntrada}
                value={formulario.marca}
                onChange={(e) => cambiar("marca", e.target.value)}
              />
            </Campo>
            <Campo etiqueta="Modelo" error={errores.modelo}>
              <input
                className={claseEntrada}
                value={formulario.modelo}
                onChange={(e) => cambiar("modelo", e.target.value)}
              />
            </Campo>
            <Campo etiqueta="Año" error={errores.anio}>
              <input
                inputMode="numeric"
                className={claseEntrada}
                value={formulario.anio}
                onChange={(e) => cambiar("anio", e.target.value)}
              />
            </Campo>
            <Campo etiqueta="Kilometraje" error={errores.kilometraje}>
              <input
                inputMode="numeric"
                className={claseEntrada}
                value={formulario.kilometraje}
                onChange={(e) => cambiar("kilometraje", e.target.value)}
              />
            </Campo>
            <div className="flex items-end gap-2">
              <Boton type="submit">{editando ? "Guardar cambios" : "Agregar vehículo"}</Boton>
              {editando && (
                <Boton type="button" variante="secundario" onClick={cancelar}>
                  Cancelar
                </Boton>
              )}
            </div>
          </form>
        )}
      </Tarjeta>

      <Tarjeta
        titulo={`Vehículos registrados (${vehiculos.length})`}
        acciones={
          <input
            aria-label="Buscar vehículo"
            placeholder="Buscar por matrícula, marca o cliente"
            className={`${claseEntrada} sm:w-80`}
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        }
      >
        {filtrados.length === 0 ? (
          <p className="text-sm text-slate-500">Todavía no hay vehículos.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {filtrados.map((v) => {
              const delVehiculo = ordenes
                .filter((o) => o.vehiculoId === v.id)
                .sort((a, b) => b.numero - a.numero);
              return (
                <li key={v.id} className="py-3">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                    <span className="font-mono font-semibold">{v.matricula}</span>
                    <span>
                      {v.marca} {v.modelo} {v.anio}
                    </span>
                    <span className="text-sm text-slate-500">
                      {v.kilometraje.toLocaleString("es-UY")} km
                    </span>
                    <span className="text-sm text-slate-500">· {nombreCliente(v.clienteId)}</span>
                    <span className="ml-auto inline-flex gap-2">
                      <Boton
                        variante="secundario"
                        onClick={() => setHistorial(historial === v.id ? null : v.id)}
                      >
                        Historial ({delVehiculo.length})
                      </Boton>
                      <Boton variante="secundario" onClick={() => empezarEdicion(v)}>
                        Editar
                      </Boton>
                      <Boton variante="peligro" onClick={() => borrar(v.id)}>
                        Eliminar
                      </Boton>
                    </span>
                  </div>
                  {historial === v.id && (
                    <div className="mt-3 rounded-md bg-slate-50 p-3 text-sm">
                      {delVehiculo.length === 0 ? (
                        <p className="text-slate-500">Este vehículo todavía no tiene órdenes.</p>
                      ) : (
                        <ul className="space-y-1">
                          {delVehiculo.map((o) => (
                            <li key={o.id} className="flex flex-wrap items-center gap-3">
                              <Link
                                href={`/panel/ordenes/${o.id}`}
                                className="font-medium underline"
                              >
                                Orden {o.numero}
                              </Link>
                              <span>{new Date(o.creadaEn).toLocaleDateString("es-UY")}</span>
                              <span className="text-slate-600">{o.pedidoCliente}</span>
                              <InsigniaEstado estado={o.estado} />
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Tarjeta>
    </div>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { Car, History, Pencil, Plus, Trash2, X } from "lucide-react";
import type { Vehiculo } from "@/lib/dominio/tipos";
import { eliminarVehiculo, guardarVehiculo, useDatos, usuarioActual } from "@/lib/datos/almacen";
import { puede } from "@/lib/dominio/permisos";
import { erroresPorCampo, esquemaVehiculo } from "@/lib/validaciones/taller";
import {
  Aviso,
  Boton,
  Buscador,
  Campo,
  EncabezadoPagina,
  InsigniaEstado,
  Tarjeta,
  claseEntrada,
  useNotificacion,
} from "@/components/ui";

const VACIO = { clienteId: "", matricula: "", marca: "", modelo: "", anio: "", kilometraje: "" };

export default function GestionVehiculos() {
  const datos = useDatos();
  const { clientes, vehiculos, ordenes } = datos;
  const rol = usuarioActual(datos).rol;
  const editar = puede(rol, "clientes.editar");
  const borrarPermitido = puede(rol, "clientes.borrar");
  const [busqueda, setBusqueda] = useState("");
  const [formulario, setFormulario] = useState(VACIO);
  const [editando, setEditando] = useState<string | null>(null);
  const [abierto, setAbierto] = useState(false);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [historial, setHistorial] = useState<string | null>(null);
  const { notificar, notificacion } = useNotificacion();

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

  function nuevo() {
    setEditando(null);
    setFormulario(VACIO);
    setErrores({});
    setError("");
    setAbierto(true);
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
    setAbierto(true);
  }

  function cancelar() {
    setEditando(null);
    setFormulario(VACIO);
    setErrores({});
    setAbierto(false);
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
      notificar(editando ? "Vehículo actualizado" : "Vehículo creado correctamente");
      cancelar();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  function borrar(id: string) {
    try {
      eliminarVehiculo(id);
      notificar("Vehículo eliminado");
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <div>
      <EncabezadoPagina
        antetitulo="Vehículos"
        titulo="Vehículos del taller"
        descripcion="Cada vehículo con su dueño y el historial de los trabajos que se le hicieron."
        accion={
          !abierto &&
          editar &&
          clientes.length > 0 && (
            <Boton onClick={nuevo}>
              <Plus />
              Nuevo vehículo
            </Boton>
          )
        }
      />
      {error && (
        <div className="mb-5">
          <Aviso tipo="error">{error}</Aviso>
        </div>
      )}

      {clientes.length === 0 && (
        <Tarjeta className="mb-5">
          <p className="text-sm text-muted-foreground">
            Primero hay que registrar al cliente en{" "}
            <Link href="/panel/clientes" className="font-medium text-primary hover:underline">
              Clientes
            </Link>
            .
          </p>
        </Tarjeta>
      )}

      {abierto && (
        <Tarjeta
          titulo={editando ? "Editar vehículo" : "Nuevo vehículo"}
          className="mb-5"
          acciones={
            <button
              onClick={cancelar}
              aria-label="Cerrar"
              className="rounded-lg p-2 text-muted-foreground hover:bg-muted"
            >
              <X className="size-4" />
            </button>
          }
        >
          <form onSubmit={enviar} noValidate className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-3">
              <Campo etiqueta="Cliente *" error={errores.clienteId}>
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
            <Campo etiqueta="Matrícula *" error={errores.matricula}>
              <input
                className={claseEntrada}
                value={formulario.matricula}
                onChange={(e) => cambiar("matricula", e.target.value)}
              />
            </Campo>
            <Campo etiqueta="Marca *" error={errores.marca}>
              <input
                className={claseEntrada}
                value={formulario.marca}
                onChange={(e) => cambiar("marca", e.target.value)}
              />
            </Campo>
            <Campo etiqueta="Modelo *" error={errores.modelo}>
              <input
                className={claseEntrada}
                value={formulario.modelo}
                onChange={(e) => cambiar("modelo", e.target.value)}
              />
            </Campo>
            <Campo etiqueta="Año *" error={errores.anio}>
              <input
                inputMode="numeric"
                className={claseEntrada}
                value={formulario.anio}
                onChange={(e) => cambiar("anio", e.target.value)}
              />
            </Campo>
            <Campo etiqueta="Kilometraje *" error={errores.kilometraje}>
              <input
                inputMode="numeric"
                className={claseEntrada}
                value={formulario.kilometraje}
                onChange={(e) => cambiar("kilometraje", e.target.value)}
              />
            </Campo>
            <div className="flex items-end justify-end gap-3">
              <Boton type="button" variante="secundario" onClick={cancelar}>
                Cancelar
              </Boton>
              <Boton type="submit">{editando ? "Guardar cambios" : "Guardar vehículo"}</Boton>
            </div>
          </form>
        </Tarjeta>
      )}

      <Tarjeta>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <Buscador
            etiqueta="Buscar vehículo"
            placeholder="Buscar por matrícula, marca o cliente..."
            valor={busqueda}
            alCambiar={setBusqueda}
          />
          <span className="text-sm text-muted-foreground">
            {vehiculos.length} vehículos registrados
          </span>
        </div>
        {filtrados.length === 0 ? (
          <div className="flex flex-col items-center py-10 text-center text-sm text-muted-foreground">
            <Car className="mb-3 size-8 text-primary/40" />
            Todavía no hay vehículos.
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {filtrados.map((v) => {
              const delVehiculo = ordenes
                .filter((o) => o.vehiculoId === v.id)
                .sort((a, b) => b.numero - a.numero);
              return (
                <li key={v.id} className="py-4">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                    <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Car className="size-5" />
                    </span>
                    <div>
                      <p className="font-semibold">
                        {v.marca} {v.modelo}{" "}
                        <span className="font-normal text-muted-foreground">· {v.anio}</span>
                      </p>
                      <p className="text-sm text-muted-foreground">
                        <span className="font-mono text-foreground">{v.matricula}</span> ·{" "}
                        {v.kilometraje.toLocaleString("es-UY")} km · {nombreCliente(v.clienteId)}
                      </p>
                    </div>
                    <span className="ml-auto inline-flex gap-1">
                      <Boton
                        tamano="chico"
                        variante="secundario"
                        onClick={() => setHistorial(historial === v.id ? null : v.id)}
                      >
                        <History />
                        Historial ({delVehiculo.length})
                      </Boton>
                      {editar && (
                        <Boton tamano="chico" variante="fantasma" onClick={() => empezarEdicion(v)}>
                          <Pencil />
                          Editar
                        </Boton>
                      )}
                      {borrarPermitido && (
                        <Boton
                          tamano="chico"
                          variante="fantasma"
                          aria-label="Eliminar"
                          onClick={() => borrar(v.id)}
                        >
                          <Trash2 />
                        </Boton>
                      )}
                    </span>
                  </div>
                  {historial === v.id && (
                    <div className="mt-4 rounded-xl bg-muted p-4 text-sm">
                      {delVehiculo.length === 0 ? (
                        <p className="text-muted-foreground">
                          Este vehículo todavía no tiene órdenes.
                        </p>
                      ) : (
                        <ul className="space-y-2">
                          {delVehiculo.map((o) => (
                            <li key={o.id} className="flex flex-wrap items-center gap-3">
                              <Link
                                href={`/panel/ordenes/${o.id}`}
                                className="font-semibold text-primary hover:underline"
                              >
                                Orden {o.numero}
                              </Link>
                              <span className="text-muted-foreground">
                                {new Date(o.creadaEn).toLocaleDateString("es-UY")}
                              </span>
                              <span className="min-w-0 flex-1">{o.pedidoCliente}</span>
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
      {notificacion}
    </div>
  );
}

"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2, UserRound, X } from "lucide-react";
import type { Cliente } from "@/lib/dominio/tipos";
import { eliminarCliente, guardarCliente, useDatos, usuarioActual } from "@/lib/datos/almacen";
import { puede } from "@/lib/dominio/permisos";
import { erroresPorCampo, esquemaCliente } from "@/lib/validaciones/taller";
import {
  Aviso,
  Boton,
  Buscador,
  Campo,
  EncabezadoPagina,
  Tabla,
  Tarjeta,
  claseCelda,
  claseEntrada,
  useNotificacion,
} from "@/components/ui";

const VACIO = { nombre: "", documento: "", telefono: "", correo: "", direccion: "" };

export default function GestionClientes() {
  const datos = useDatos();
  const { clientes, vehiculos } = datos;
  // El mecánico solo consulta; borrar es solo de administración (Tabla 19)
  const rol = usuarioActual(datos).rol;
  const editar = puede(rol, "clientes.editar");
  const borrarPermitido = puede(rol, "clientes.borrar");
  const [busqueda, setBusqueda] = useState("");
  const [formulario, setFormulario] = useState(VACIO);
  const [editando, setEditando] = useState<string | null>(null);
  const [abierto, setAbierto] = useState(false);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [aBorrar, setABorrar] = useState<string | null>(null);
  const { notificar, notificacion } = useNotificacion();

  // Búsqueda por nombre, documento o teléfono (RF4)
  const texto = busqueda.trim().toLowerCase();
  const filtrados = clientes
    .filter(
      (c) =>
        !texto || [c.nombre, c.documento, c.telefono].some((v) => v.toLowerCase().includes(texto))
    )
    .sort((a, b) => a.nombre.localeCompare(b.nombre));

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

  function empezarEdicion(cliente: Cliente) {
    setEditando(cliente.id);
    setFormulario({
      nombre: cliente.nombre,
      documento: cliente.documento,
      telefono: cliente.telefono,
      correo: cliente.correo,
      direccion: cliente.direccion,
    });
    setErrores({});
    setError("");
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
    const resultado = esquemaCliente.safeParse(formulario);
    if (!resultado.success) {
      setErrores(erroresPorCampo(resultado.error));
      return;
    }
    try {
      guardarCliente(resultado.data, editando ?? undefined);
      notificar(editando ? "Cliente actualizado" : "Cliente creado correctamente");
      cancelar();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  function borrar(id: string) {
    try {
      eliminarCliente(id);
      notificar("Cliente eliminado");
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
    setABorrar(null);
  }

  return (
    <div>
      <EncabezadoPagina
        antetitulo="Clientes"
        titulo="Clientes del taller"
        descripcion="Las fichas de tus clientes, con sus datos de contacto y sus vehículos."
        accion={
          !abierto &&
          editar && (
            <Boton onClick={nuevo}>
              <Plus />
              Nuevo cliente
            </Boton>
          )
        }
      />
      {error && (
        <div className="mb-5">
          <Aviso tipo="error">{error}</Aviso>
        </div>
      )}

      {abierto && (
        <Tarjeta
          titulo={editando ? "Editar cliente" : "Nuevo cliente"}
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
          <form onSubmit={enviar} noValidate className="grid gap-4 sm:grid-cols-2">
            <Campo etiqueta="Nombre y apellido *" error={errores.nombre}>
              <input
                className={claseEntrada}
                value={formulario.nombre}
                onChange={(e) => cambiar("nombre", e.target.value)}
              />
            </Campo>
            <Campo etiqueta="Documento *" error={errores.documento}>
              <input
                className={claseEntrada}
                value={formulario.documento}
                onChange={(e) => cambiar("documento", e.target.value)}
              />
            </Campo>
            <Campo etiqueta="Teléfono *" error={errores.telefono}>
              <input
                className={claseEntrada}
                value={formulario.telefono}
                onChange={(e) => cambiar("telefono", e.target.value)}
              />
            </Campo>
            <Campo etiqueta="Correo electrónico *" error={errores.correo}>
              <input
                type="email"
                className={claseEntrada}
                value={formulario.correo}
                onChange={(e) => cambiar("correo", e.target.value)}
              />
            </Campo>
            <div className="sm:col-span-2">
              <Campo etiqueta="Dirección">
                <input
                  className={claseEntrada}
                  value={formulario.direccion}
                  onChange={(e) => cambiar("direccion", e.target.value)}
                />
              </Campo>
            </div>
            <div className="flex justify-end gap-3 sm:col-span-2">
              <Boton type="button" variante="secundario" onClick={cancelar}>
                Cancelar
              </Boton>
              <Boton type="submit">{editando ? "Guardar cambios" : "Guardar cliente"}</Boton>
            </div>
          </form>
        </Tarjeta>
      )}

      <Tarjeta>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <Buscador
            etiqueta="Buscar cliente"
            placeholder="Buscar por nombre, documento o teléfono..."
            valor={busqueda}
            alCambiar={setBusqueda}
          />
          <span className="text-sm text-muted-foreground">
            {clientes.length} clientes registrados
          </span>
        </div>
        {filtrados.length === 0 ? (
          <div className="flex flex-col items-center py-10 text-center text-sm text-muted-foreground">
            <UserRound className="mb-3 size-8 text-primary/40" />
            {clientes.length === 0
              ? "Todavía no hay clientes."
              : "Ningún cliente coincide con la búsqueda."}
          </div>
        ) : (
          <Tabla encabezados={["Cliente", "Documento", "Teléfono", "Correo", "Vehículos", ""]}>
            {filtrados.map((c) => (
              <tr key={c.id}>
                <td className={claseCelda}>
                  <div className="flex items-center gap-3">
                    <span className="flex size-8 items-center justify-center rounded-full bg-accent text-xs font-bold text-accent-foreground">
                      {c.nombre
                        .split(" ")
                        .map((p) => p[0])
                        .slice(0, 2)
                        .join("")}
                    </span>
                    <span className="font-medium">{c.nombre}</span>
                  </div>
                </td>
                <td className={claseCelda}>{c.documento}</td>
                <td className={claseCelda}>{c.telefono}</td>
                <td className={`${claseCelda} text-muted-foreground`}>{c.correo}</td>
                <td className={claseCelda}>
                  {vehiculos.filter((v) => v.clienteId === c.id).length}
                </td>
                <td className={`${claseCelda} text-right whitespace-nowrap`}>
                  {aBorrar === c.id ? (
                    <span className="inline-flex items-center gap-2">
                      <span className="text-muted-foreground">¿Eliminar?</span>
                      <Boton tamano="chico" variante="peligro" onClick={() => borrar(c.id)}>
                        Sí
                      </Boton>
                      <Boton tamano="chico" variante="secundario" onClick={() => setABorrar(null)}>
                        No
                      </Boton>
                    </span>
                  ) : (
                    <span className="inline-flex gap-1">
                      {editar && (
                        <Boton
                          tamano="chico"
                          variante="fantasma"
                          aria-label="Editar"
                          onClick={() => empezarEdicion(c)}
                        >
                          <Pencil />
                          Editar
                        </Boton>
                      )}
                      {borrarPermitido && (
                        <Boton
                          tamano="chico"
                          variante="fantasma"
                          aria-label="Eliminar"
                          onClick={() => setABorrar(c.id)}
                        >
                          <Trash2 />
                        </Boton>
                      )}
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </Tabla>
        )}
      </Tarjeta>
      {notificacion}
    </div>
  );
}

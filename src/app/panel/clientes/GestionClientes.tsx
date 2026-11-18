"use client";

import { useState } from "react";
import type { Cliente } from "@/lib/dominio/tipos";
import { eliminarCliente, guardarCliente, useDatos } from "@/lib/datos/almacen";
import { erroresPorCampo, esquemaCliente } from "@/lib/validaciones/taller";
import { Aviso, Boton, Campo, Tarjeta, claseEntrada } from "@/components/ui";

const VACIO = { nombre: "", documento: "", telefono: "", correo: "", direccion: "" };

export default function GestionClientes() {
  const { clientes, vehiculos } = useDatos();
  const [busqueda, setBusqueda] = useState("");
  const [formulario, setFormulario] = useState(VACIO);
  const [editando, setEditando] = useState<string | null>(null);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [mensaje, setMensaje] = useState<{ tipo: "error" | "info"; texto: string } | null>(null);
  const [aBorrar, setABorrar] = useState<string | null>(null);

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
    setMensaje(null);
  }

  function cancelar() {
    setEditando(null);
    setFormulario(VACIO);
    setErrores({});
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
      setMensaje({ tipo: "info", texto: editando ? "Cliente actualizado" : "Cliente agregado" });
      cancelar();
    } catch (e) {
      setMensaje({ tipo: "error", texto: (e as Error).message });
    }
  }

  function borrar(id: string) {
    try {
      eliminarCliente(id);
      setMensaje({ tipo: "info", texto: "Cliente eliminado" });
    } catch (e) {
      setMensaje({ tipo: "error", texto: (e as Error).message });
    }
    setABorrar(null);
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Clientes</h1>
      {mensaje && <Aviso tipo={mensaje.tipo}>{mensaje.texto}</Aviso>}

      <Tarjeta titulo={editando ? "Editar cliente" : "Nuevo cliente"}>
        <form onSubmit={enviar} noValidate className="grid gap-4 sm:grid-cols-2">
          <Campo etiqueta="Nombre y apellido" error={errores.nombre}>
            <input
              className={claseEntrada}
              value={formulario.nombre}
              onChange={(e) => cambiar("nombre", e.target.value)}
            />
          </Campo>
          <Campo etiqueta="Documento" error={errores.documento}>
            <input
              className={claseEntrada}
              value={formulario.documento}
              onChange={(e) => cambiar("documento", e.target.value)}
            />
          </Campo>
          <Campo etiqueta="Teléfono" error={errores.telefono}>
            <input
              className={claseEntrada}
              value={formulario.telefono}
              onChange={(e) => cambiar("telefono", e.target.value)}
            />
          </Campo>
          <Campo etiqueta="Correo electrónico" error={errores.correo}>
            <input
              type="email"
              className={claseEntrada}
              value={formulario.correo}
              onChange={(e) => cambiar("correo", e.target.value)}
            />
          </Campo>
          <div className="sm:col-span-2">
            <Campo etiqueta="Dirección (opcional)">
              <input
                className={claseEntrada}
                value={formulario.direccion}
                onChange={(e) => cambiar("direccion", e.target.value)}
              />
            </Campo>
          </div>
          <div className="flex gap-2 sm:col-span-2">
            <Boton type="submit">{editando ? "Guardar cambios" : "Agregar cliente"}</Boton>
            {editando && (
              <Boton type="button" variante="secundario" onClick={cancelar}>
                Cancelar
              </Boton>
            )}
          </div>
        </form>
      </Tarjeta>

      <Tarjeta
        titulo={`Clientes registrados (${clientes.length})`}
        acciones={
          <input
            aria-label="Buscar cliente"
            placeholder="Buscar por nombre, documento o teléfono"
            className={`${claseEntrada} sm:w-80`}
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        }
      >
        {filtrados.length === 0 ? (
          <p className="text-sm text-slate-500">
            {clientes.length === 0
              ? "Todavía no hay clientes."
              : "Ningún cliente coincide con la búsqueda."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2 pr-4 font-medium">Nombre</th>
                  <th className="py-2 pr-4 font-medium">Documento</th>
                  <th className="py-2 pr-4 font-medium">Teléfono</th>
                  <th className="py-2 pr-4 font-medium">Correo</th>
                  <th className="py-2 pr-4 font-medium">Vehículos</th>
                  <th className="py-2" />
                </tr>
              </thead>
              <tbody>
                {filtrados.map((c) => (
                  <tr key={c.id} className="border-b border-slate-100 last:border-0">
                    <td className="py-2 pr-4">{c.nombre}</td>
                    <td className="py-2 pr-4">{c.documento}</td>
                    <td className="py-2 pr-4">{c.telefono}</td>
                    <td className="py-2 pr-4">{c.correo}</td>
                    <td className="py-2 pr-4">
                      {vehiculos.filter((v) => v.clienteId === c.id).length}
                    </td>
                    <td className="py-2 text-right whitespace-nowrap">
                      {aBorrar === c.id ? (
                        <span className="inline-flex gap-2">
                          <span className="text-slate-600">¿Eliminar?</span>
                          <Boton variante="peligro" onClick={() => borrar(c.id)}>
                            Sí
                          </Boton>
                          <Boton variante="secundario" onClick={() => setABorrar(null)}>
                            No
                          </Boton>
                        </span>
                      ) : (
                        <span className="inline-flex gap-2">
                          <Boton variante="secundario" onClick={() => empezarEdicion(c)}>
                            Editar
                          </Boton>
                          <Boton variante="peligro" onClick={() => setABorrar(c.id)}>
                            Eliminar
                          </Boton>
                        </span>
                      )}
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

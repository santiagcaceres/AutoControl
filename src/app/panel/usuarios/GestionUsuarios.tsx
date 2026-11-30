"use client";

import { useState } from "react";
import { Pencil, Plus, UserCheck, UserX, X } from "lucide-react";
import type { Rol, Usuario } from "@/lib/dominio/tipos";
import { puede } from "@/lib/dominio/permisos";
import { NOMBRE_ROL } from "@/lib/dominio/usuarios";
import { cambiarActivoUsuario, guardarUsuario, useDatos, usuarioActual } from "@/lib/datos/almacen";
import { erroresPorCampo, esquemaUsuario } from "@/lib/validaciones/taller";
import {
  Aviso,
  Boton,
  Campo,
  EncabezadoPagina,
  Tabla,
  Tarjeta,
  claseCelda,
  claseEntrada,
  useNotificacion,
} from "@/components/ui";

const VACIO = { nombre: "", correo: "", rol: "mecanico" as Rol };

const ORDEN_ROL: Rol[] = ["administrador", "recepcionista", "mecanico"];

// Usuarios del taller y su rol (RF2). Solo administración entra a esta pantalla.
export default function GestionUsuarios() {
  const datos = useDatos();
  const actual = usuarioActual(datos);
  const [formulario, setFormulario] = useState(VACIO);
  const [editando, setEditando] = useState<string | null>(null);
  const [abierto, setAbierto] = useState(false);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const { notificar, notificacion } = useNotificacion();

  if (!puede(actual.rol, "usuarios.gestionar")) {
    return (
      <div>
        <EncabezadoPagina antetitulo="Usuarios" titulo="Usuarios del taller" />
        <Aviso tipo="error">Solo administración gestiona los usuarios.</Aviso>
      </div>
    );
  }

  // Órdenes abiertas de cada mecánico, para avisar antes de desactivarlo
  const abiertas = (id: string) =>
    datos.ordenes.filter((o) => o.mecanicoId === id && o.estado !== "entregada").length;

  const usuarios = [...datos.usuarios].sort(
    (a, b) =>
      Number(b.activo) - Number(a.activo) ||
      ORDEN_ROL.indexOf(a.rol) - ORDEN_ROL.indexOf(b.rol) ||
      a.nombre.localeCompare(b.nombre)
  );

  function abrirFormulario(usuario?: Usuario) {
    setEditando(usuario?.id ?? null);
    setFormulario(
      usuario ? { nombre: usuario.nombre, correo: usuario.correo, rol: usuario.rol } : VACIO
    );
    setErrores({});
    setError("");
    setAbierto(true);
  }

  function cerrar() {
    setAbierto(false);
    setEditando(null);
    setFormulario(VACIO);
  }

  function enviar(evento: React.FormEvent) {
    evento.preventDefault();
    const resultado = esquemaUsuario.safeParse(formulario);
    if (!resultado.success) {
      setErrores(erroresPorCampo(resultado.error));
      return;
    }
    try {
      guardarUsuario(resultado.data, editando ?? undefined);
      notificar(editando ? "Usuario actualizado" : "Usuario dado de alta");
      cerrar();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  function cambiarActivo(usuario: Usuario) {
    try {
      cambiarActivoUsuario(usuario.id, !usuario.activo);
      setError("");
      notificar(
        usuario.activo
          ? `${usuario.nombre} quedó desactivado`
          : `${usuario.nombre} volvió a estar activo`
      );
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const activos = datos.usuarios.filter((u) => u.activo).length;

  return (
    <div>
      <EncabezadoPagina
        antetitulo="Usuarios"
        titulo="Usuarios del taller"
        descripcion="Quiénes usan el sistema y con qué rol. Los usuarios no se borran: se desactivan, para que su nombre quede en las órdenes que trabajaron."
        accion={
          !abierto && (
            <Boton onClick={() => abrirFormulario()}>
              <Plus />
              Nuevo usuario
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
          titulo={editando ? "Editar usuario" : "Nuevo usuario"}
          className="mb-5"
          acciones={
            <button
              onClick={cerrar}
              aria-label="Cerrar"
              className="rounded-lg p-2 text-muted-foreground hover:bg-muted"
            >
              <X className="size-4" />
            </button>
          }
        >
          <form
            onSubmit={enviar}
            noValidate
            className="grid gap-4 sm:grid-cols-[2fr_2fr_1fr_auto] sm:items-end"
          >
            <Campo etiqueta="Nombre *" error={errores.nombre}>
              <input
                className={claseEntrada}
                value={formulario.nombre}
                onChange={(e) => setFormulario({ ...formulario, nombre: e.target.value })}
              />
            </Campo>
            <Campo etiqueta="Correo *" error={errores.correo}>
              <input
                type="email"
                className={claseEntrada}
                value={formulario.correo}
                onChange={(e) => setFormulario({ ...formulario, correo: e.target.value })}
              />
            </Campo>
            <Campo etiqueta="Rol *" error={errores.rol}>
              <select
                className={claseEntrada}
                value={formulario.rol}
                onChange={(e) => setFormulario({ ...formulario, rol: e.target.value as Rol })}
              >
                {ORDEN_ROL.map((r) => (
                  <option key={r} value={r}>
                    {NOMBRE_ROL[r]}
                  </option>
                ))}
              </select>
            </Campo>
            <Boton type="submit" tamano="grande">
              {editando ? "Guardar cambios" : "Dar de alta"}
            </Boton>
          </form>
        </Tarjeta>
      )}

      <Tarjeta>
        <p className="mb-5 text-sm text-muted-foreground">
          {activos} usuarios activos de {datos.usuarios.length}
        </p>
        <Tabla encabezados={["Nombre", "Correo", "Rol", "Estado", "Órdenes abiertas", ""]}>
          {usuarios.map((u) => (
            <tr key={u.id} className={u.activo ? "" : "opacity-60"}>
              <td className={`${claseCelda} font-semibold`}>
                {u.nombre}
                {u.id === actual.id && (
                  <span className="ml-2 text-xs font-normal text-muted-foreground">(vos)</span>
                )}
              </td>
              <td className={claseCelda}>{u.correo}</td>
              <td className={claseCelda}>{NOMBRE_ROL[u.rol]}</td>
              <td className={claseCelda}>
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                    u.activo ? "bg-success/15 text-success" : "bg-muted text-muted-foreground"
                  }`}
                >
                  {u.activo ? "Activo" : "Desactivado"}
                </span>
              </td>
              <td className={claseCelda}>{u.rol === "mecanico" ? abiertas(u.id) : "—"}</td>
              <td className={`${claseCelda} text-right whitespace-nowrap`}>
                <span className="inline-flex gap-1">
                  <Boton tamano="chico" variante="fantasma" onClick={() => abrirFormulario(u)}>
                    <Pencil />
                    Editar
                  </Boton>
                  <Boton tamano="chico" variante="fantasma" onClick={() => cambiarActivo(u)}>
                    {u.activo ? <UserX /> : <UserCheck />}
                    {u.activo ? "Desactivar" : "Activar"}
                  </Boton>
                </span>
              </td>
            </tr>
          ))}
        </Tabla>
      </Tarjeta>
      {notificacion}
    </div>
  );
}

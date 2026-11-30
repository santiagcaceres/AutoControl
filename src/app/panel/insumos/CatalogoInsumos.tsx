"use client";

import { useState } from "react";
import { Package, Pencil, Plus, Trash2, X } from "lucide-react";
import type { Insumo } from "@/lib/dominio/tipos";
import { formatearPesos } from "@/lib/dominio/totales";
import { puede } from "@/lib/dominio/permisos";
import { eliminarInsumo, guardarInsumo, useDatos, usuarioActual } from "@/lib/datos/almacen";
import { erroresPorCampo, esquemaInsumo } from "@/lib/validaciones/taller";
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

const VACIO = { codigo: "", nombre: "", precio: "" };

// Catálogo de insumos y repuestos (RF17). Solo administración lo modifica; el resto lo consulta.
export default function CatalogoInsumos() {
  const datos = useDatos();
  const { insumos, ordenes } = datos;
  const editar = puede(usuarioActual(datos).rol, "insumos.editar");
  const [busqueda, setBusqueda] = useState("");
  const [formulario, setFormulario] = useState(VACIO);
  const [editando, setEditando] = useState<string | null>(null);
  const [abierto, setAbierto] = useState(false);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const { notificar, notificacion } = useNotificacion();

  const texto = busqueda.trim().toLowerCase();
  const filtrados = insumos
    .filter((i) => !texto || [i.codigo, i.nombre].some((v) => v.toLowerCase().includes(texto)))
    .sort((a, b) => a.codigo.localeCompare(b.codigo));

  // Cuántas veces se usó cada insumo en las órdenes, para ver qué se consume más
  const usos = (id: string) =>
    ordenes.reduce(
      (n, o) => n + o.lineas.filter((l) => l.tipo === "repuesto" && l.insumoId === id).length,
      0
    );

  function abrirFormulario(insumo?: Insumo) {
    setEditando(insumo?.id ?? null);
    setFormulario(
      insumo
        ? { codigo: insumo.codigo, nombre: insumo.nombre, precio: String(insumo.precio) }
        : VACIO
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
    const resultado = esquemaInsumo.safeParse(formulario);
    if (!resultado.success) {
      setErrores(erroresPorCampo(resultado.error));
      return;
    }
    try {
      guardarInsumo(resultado.data, editando ?? undefined);
      notificar(editando ? "Insumo actualizado" : "Insumo agregado al catálogo");
      cerrar();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <div>
      <EncabezadoPagina
        antetitulo="Insumos"
        titulo="Catálogo de insumos"
        descripcion="Repuestos e insumos con su código y su precio vigente. Al cargarlos en una orden se copia el precio del momento."
        accion={
          editar &&
          !abierto && (
            <Boton onClick={() => abrirFormulario()}>
              <Plus />
              Nuevo insumo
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
          titulo={editando ? "Editar insumo" : "Nuevo insumo"}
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
            className="grid gap-4 sm:grid-cols-[1fr_2fr_1fr_auto] sm:items-end"
          >
            <Campo etiqueta="Código *" error={errores.codigo}>
              <input
                className={claseEntrada}
                value={formulario.codigo}
                onChange={(e) => setFormulario({ ...formulario, codigo: e.target.value })}
              />
            </Campo>
            <Campo etiqueta="Nombre *" error={errores.nombre}>
              <input
                className={claseEntrada}
                value={formulario.nombre}
                onChange={(e) => setFormulario({ ...formulario, nombre: e.target.value })}
              />
            </Campo>
            <Campo etiqueta="Precio vigente *" error={errores.precio}>
              <input
                inputMode="decimal"
                className={claseEntrada}
                value={formulario.precio}
                onChange={(e) => setFormulario({ ...formulario, precio: e.target.value })}
              />
            </Campo>
            <Boton type="submit" tamano="grande">
              {editando ? "Guardar cambios" : "Guardar insumo"}
            </Boton>
          </form>
        </Tarjeta>
      )}

      <Tarjeta>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <Buscador
            etiqueta="Buscar insumo"
            placeholder="Buscar por código o nombre..."
            valor={busqueda}
            alCambiar={setBusqueda}
          />
          <span className="text-sm text-muted-foreground">
            {insumos.length} insumos en el catálogo
          </span>
        </div>
        {filtrados.length === 0 ? (
          <div className="flex flex-col items-center py-10 text-center text-sm text-muted-foreground">
            <Package className="mb-3 size-8 text-primary/40" />
            {insumos.length === 0
              ? "Todavía no hay insumos en el catálogo."
              : "Ningún insumo coincide con la búsqueda."}
          </div>
        ) : (
          <Tabla encabezados={["Código", "Nombre", "Precio vigente", "Usado en órdenes", ""]}>
            {filtrados.map((i) => (
              <tr key={i.id}>
                <td className={`${claseCelda} font-mono font-semibold`}>{i.codigo}</td>
                <td className={claseCelda}>{i.nombre}</td>
                <td className={`${claseCelda} font-semibold`}>{formatearPesos(i.precio)}</td>
                <td className={claseCelda}>{usos(i.id)}</td>
                <td className={`${claseCelda} text-right whitespace-nowrap`}>
                  {editar && (
                    <span className="inline-flex gap-1">
                      <Boton tamano="chico" variante="fantasma" onClick={() => abrirFormulario(i)}>
                        <Pencil />
                        Editar
                      </Boton>
                      <Boton
                        tamano="chico"
                        variante="fantasma"
                        aria-label="Eliminar"
                        onClick={() => {
                          eliminarInsumo(i.id);
                          notificar("Insumo eliminado del catálogo");
                        }}
                      >
                        <Trash2 />
                      </Boton>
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

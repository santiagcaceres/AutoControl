"use client";

import { useState } from "react";
import Link from "next/link";
import { Pencil, Plus, Receipt, X } from "lucide-react";
import type { CategoriaGasto, Gasto } from "@/lib/dominio/tipos";
import { NOMBRE_CATEGORIA } from "@/lib/dominio/balance";
import { formatearPesos } from "@/lib/dominio/totales";
import { puede } from "@/lib/dominio/permisos";
import { guardarGasto, nombreUsuario, useDatos, usuarioActual } from "@/lib/datos/almacen";
import { esquemaGasto, erroresPorCampo } from "@/lib/validaciones/taller";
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
  fechaDeHoy,
  formatearFecha,
  useEnNavegador,
  useNotificacion,
} from "@/components/ui";

const VACIO = { fecha: "", concepto: "", categoria: "repuestos" as CategoriaGasto, importe: "" };

// Gastos del taller (RF15). Administración los registra y modifica; recepción los consulta (Tabla 19).
export default function RegistroGastos() {
  const datos = useDatos();
  const rol = usuarioActual(datos).rol;
  const enNavegador = useEnNavegador();
  const [busqueda, setBusqueda] = useState("");
  const [formulario, setFormulario] = useState(VACIO);
  const [editando, setEditando] = useState<string | null>(null);
  const [abierto, setAbierto] = useState(false);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const { notificar, notificacion } = useNotificacion();

  if (!puede(rol, "gastos.ver")) {
    return <Aviso tipo="error">Tu rol no tiene acceso a los gastos del taller.</Aviso>;
  }
  const editar = puede(rol, "gastos.editar");
  const texto = busqueda.trim().toLowerCase();
  const gastos = datos.gastos
    .filter(
      (g) =>
        !texto ||
        g.concepto.toLowerCase().includes(texto) ||
        NOMBRE_CATEGORIA[g.categoria].toLowerCase().includes(texto)
    )
    .sort((a, b) => b.fecha.localeCompare(a.fecha));
  const total = gastos.reduce((s, g) => s + g.importe, 0);

  function abrirFormulario(gasto?: Gasto) {
    setEditando(gasto?.id ?? null);
    setFormulario(
      gasto
        ? {
            fecha: gasto.fecha,
            concepto: gasto.concepto,
            categoria: gasto.categoria,
            importe: String(gasto.importe),
          }
        : { ...VACIO, fecha: fechaDeHoy() }
    );
    setErrores({});
    setAbierto(true);
  }

  function enviar(evento: React.FormEvent) {
    evento.preventDefault();
    const resultado = esquemaGasto.safeParse(formulario);
    if (!resultado.success) {
      setErrores(erroresPorCampo(resultado.error));
      return;
    }
    try {
      guardarGasto(resultado.data, editando ?? undefined);
      notificar(editando ? "Gasto actualizado" : "Gasto registrado");
      setAbierto(false);
      setEditando(null);
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <div>
      <EncabezadoPagina
        antetitulo="Gastos"
        titulo="Gastos del taller"
        descripcion="Lo que paga el taller, incluidas las compras de repuestos. El resultado del período se ve en el Balance."
        accion={
          <span className="flex gap-2">
            <Link
              href="/panel/balance"
              className="inline-flex h-9 items-center rounded-lg border border-border bg-background px-3 text-sm font-medium hover:bg-muted"
            >
              Ver balance
            </Link>
            {editar && !abierto && (
              <Boton onClick={() => abrirFormulario()}>
                <Plus />
                Nuevo gasto
              </Boton>
            )}
          </span>
        }
      />
      {error && (
        <div className="mb-5">
          <Aviso tipo="error">{error}</Aviso>
        </div>
      )}

      {abierto && (
        <Tarjeta
          titulo={editando ? "Editar gasto" : "Nuevo gasto"}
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
            onSubmit={enviar}
            noValidate
            className="grid gap-4 sm:grid-cols-[1fr_2fr_1.4fr_1fr_auto] sm:items-end"
          >
            <Campo etiqueta="Fecha *" error={errores.fecha}>
              <input
                type="date"
                className={claseEntrada}
                value={formulario.fecha}
                onChange={(e) => setFormulario({ ...formulario, fecha: e.target.value })}
              />
            </Campo>
            <Campo etiqueta="Concepto *" error={errores.concepto}>
              <input
                className={claseEntrada}
                value={formulario.concepto}
                onChange={(e) => setFormulario({ ...formulario, concepto: e.target.value })}
              />
            </Campo>
            <Campo etiqueta="Categoría">
              <select
                className={claseEntrada}
                value={formulario.categoria}
                onChange={(e) =>
                  setFormulario({ ...formulario, categoria: e.target.value as CategoriaGasto })
                }
              >
                {Object.entries(NOMBRE_CATEGORIA).map(([valor, nombre]) => (
                  <option key={valor} value={valor}>
                    {nombre}
                  </option>
                ))}
              </select>
            </Campo>
            <Campo etiqueta="Importe *" error={errores.importe}>
              <input
                inputMode="decimal"
                className={claseEntrada}
                value={formulario.importe}
                onChange={(e) => setFormulario({ ...formulario, importe: e.target.value })}
              />
            </Campo>
            <Boton type="submit" tamano="grande">
              {editando ? "Guardar" : "Registrar"}
            </Boton>
          </form>
        </Tarjeta>
      )}

      <Tarjeta>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <Buscador
            etiqueta="Buscar gasto"
            placeholder="Buscar por concepto o categoría..."
            valor={busqueda}
            alCambiar={setBusqueda}
          />
          <span className="text-sm text-muted-foreground">
            {gastos.length} gastos · <b className="text-foreground">{formatearPesos(total)}</b>
          </span>
        </div>
        {!enNavegador || gastos.length === 0 ? (
          <div className="flex flex-col items-center py-10 text-center text-sm text-muted-foreground">
            <Receipt className="mb-3 size-8 text-primary/40" />
            Todavía no hay gastos registrados.
          </div>
        ) : (
          <Tabla encabezados={["Fecha", "Concepto", "Categoría", "Registró", "Importe", ""]}>
            {gastos.map((g) => (
              <tr key={g.id}>
                <td className={claseCelda}>{formatearFecha(g.fecha)}</td>
                <td className={`${claseCelda} font-medium`}>{g.concepto}</td>
                <td className={`${claseCelda} text-muted-foreground`}>
                  {NOMBRE_CATEGORIA[g.categoria]}
                </td>
                <td className={claseCelda}>{nombreUsuario(datos, g.usuarioId)}</td>
                <td className={`${claseCelda} text-right font-semibold`}>
                  {formatearPesos(g.importe)}
                </td>
                <td className={`${claseCelda} text-right`}>
                  {editar && (
                    <Boton tamano="chico" variante="fantasma" onClick={() => abrirFormulario(g)}>
                      <Pencil />
                      Editar
                    </Boton>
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

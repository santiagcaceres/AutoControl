"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import type { EstadoOrden } from "@/lib/dominio/tipos";
import {
  NOMBRE_ESTADO,
  accionesDisponibles,
  admiteLineas,
  puedeTransicionar,
} from "@/lib/dominio/estados";
import { calcularTotales, formatearPesos, importeLinea } from "@/lib/dominio/totales";
import {
  USUARIOS,
  agregarLinea,
  cambiarEstado,
  nombreUsuario,
  quitarLinea,
  useDatos,
  usuarioActual,
} from "@/lib/datos/almacen";
import {
  erroresPorCampo,
  esquemaLineaManoDeObra,
  esquemaLineaRepuesto,
} from "@/lib/validaciones/taller";
import { Aviso, Boton, Campo, InsigniaEstado, Tarjeta, claseEntrada } from "@/components/ui";

const LINEA_VACIA = {
  descripcion: "",
  horas: "",
  tarifaHora: "1200",
  cantidad: "1",
  precioUnitario: "",
};

export default function FichaOrden() {
  const { id } = useParams<{ id: string }>();
  const datos = useDatos();
  const usuario = usuarioActual(datos);
  const orden = datos.ordenes.find((o) => o.id === id);
  const [mecanicoElegido, setMecanicoElegido] = useState("");
  const [comentario, setComentario] = useState("");
  const [tipoLinea, setTipoLinea] = useState<"mano_de_obra" | "repuesto">("mano_de_obra");
  const [linea, setLinea] = useState(LINEA_VACIA);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [mensaje, setMensaje] = useState<{ tipo: "error" | "info"; texto: string } | null>(null);

  if (!orden) {
    return (
      <div className="space-y-4">
        <p className="text-slate-600">
          No se encontró la orden. Puede que se haya cargado en otro navegador.
        </p>
        <Link href="/panel/ordenes" className="underline">
          Volver a las órdenes
        </Link>
      </div>
    );
  }

  const vehiculo = datos.vehiculos.find((v) => v.id === orden.vehiculoId);
  const cliente = datos.clientes.find((c) => c.id === vehiculo?.clienteId);
  const totales = calcularTotales(orden.lineas);
  const mecanicos = USUARIOS.filter((u) => u.rol === "mecanico");
  const editable =
    admiteLineas(orden.estado) && (usuario.rol !== "mecanico" || orden.mecanicoId === usuario.id);

  function ejecutar(hacia: EstadoOrden) {
    try {
      cambiarEstado(orden!.id, hacia, {
        mecanicoElegido: mecanicoElegido || null,
        comentario: comentario || undefined,
      });
      setMensaje({ tipo: "info", texto: `La orden pasó a «${NOMBRE_ESTADO[hacia]}»` });
      setComentario("");
    } catch (e) {
      setMensaje({ tipo: "error", texto: (e as Error).message });
    }
  }

  function cargarLinea(evento: React.FormEvent) {
    evento.preventDefault();
    const esquema = tipoLinea === "mano_de_obra" ? esquemaLineaManoDeObra : esquemaLineaRepuesto;
    const resultado = esquema.safeParse(linea);
    if (!resultado.success) {
      setErrores(erroresPorCampo(resultado.error));
      return;
    }
    try {
      if (tipoLinea === "mano_de_obra") {
        const d = resultado.data as { descripcion: string; horas: number; tarifaHora: number };
        agregarLinea(orden!.id, {
          tipo: "mano_de_obra",
          ...d,
          mecanicoId: orden!.mecanicoId ?? usuario.id,
        });
      } else {
        const d = resultado.data as {
          descripcion: string;
          cantidad: number;
          precioUnitario: number;
        };
        agregarLinea(orden!.id, { tipo: "repuesto", ...d });
      }
      setLinea(LINEA_VACIA);
      setErrores({});
      setMensaje(null);
    } catch (e) {
      setMensaje({ tipo: "error", texto: (e as Error).message });
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/panel/ordenes" className="text-sm text-slate-500 underline">
          Órdenes
        </Link>
        <span className="text-slate-300">/</span>
        <h1 className="text-2xl font-semibold">Orden {orden.numero}</h1>
        <InsigniaEstado estado={orden.estado} />
      </div>
      {mensaje && <Aviso tipo={mensaje.tipo}>{mensaje.texto}</Aviso>}

      <div className="grid gap-6 lg:grid-cols-3">
        <Tarjeta titulo="Datos de la orden">
          <dl className="space-y-2 text-sm">
            <div>
              <dt className="text-slate-500">Vehículo</dt>
              <dd className="font-medium">
                <span className="font-mono">{vehiculo?.matricula}</span> · {vehiculo?.marca}{" "}
                {vehiculo?.modelo}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Cliente</dt>
              <dd>
                {cliente?.nombre} · {cliente?.telefono}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Qué pidió el cliente</dt>
              <dd>{orden.pedidoCliente}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Mecánico</dt>
              <dd>{nombreUsuario(orden.mecanicoId)}</dd>
            </div>
            {orden.verificadaPor && (
              <div>
                <dt className="text-slate-500">Verificada por</dt>
                <dd>{nombreUsuario(orden.verificadaPor)}</dd>
              </div>
            )}
          </dl>
        </Tarjeta>

        <div className="lg:col-span-2">
          <Tarjeta titulo="Próximo paso">
            {accionesDisponibles(orden).length === 0 ? (
              <p className="text-sm text-slate-500">La orden está cerrada.</p>
            ) : (
              <div className="space-y-4">
                {orden.estado === "pendiente_asignacion" && usuario.rol !== "mecanico" && (
                  <Campo etiqueta="Mecánico que va a hacer el trabajo">
                    <select
                      className={claseEntrada}
                      value={mecanicoElegido}
                      onChange={(e) => setMecanicoElegido(e.target.value)}
                    >
                      <option value="">Elegí el mecánico</option>
                      {mecanicos.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.nombre}
                        </option>
                      ))}
                    </select>
                  </Campo>
                )}
                {orden.estado === "en_revision" && (
                  <Campo etiqueta="Comentario de la revisión (opcional)">
                    <input
                      className={claseEntrada}
                      value={comentario}
                      onChange={(e) => setComentario(e.target.value)}
                    />
                  </Campo>
                )}
                <div className="flex flex-wrap gap-2">
                  {accionesDisponibles(orden).map((t) => {
                    const control = puedeTransicionar(
                      orden,
                      t.hacia,
                      usuario,
                      mecanicoElegido || null
                    );
                    return (
                      <Boton
                        key={t.hacia}
                        variante={
                          t.hacia === "en_proceso" && orden.estado === "en_revision"
                            ? "peligro"
                            : "principal"
                        }
                        onClick={() => ejecutar(t.hacia)}
                        title={control.permitido ? "" : control.motivo}
                      >
                        {orden.estado === "pendiente_asignacion" && usuario.rol === "mecanico"
                          ? "Tomar la orden"
                          : t.accion}
                      </Boton>
                    );
                  })}
                </div>
                <p className="text-xs text-slate-500">
                  Estás probando como {usuario.nombre}. Si el sistema no deja hacer el cambio,
                  explica el motivo.
                </p>
              </div>
            )}
          </Tarjeta>
        </div>
      </div>

      <Tarjeta titulo="Trabajo realizado">
        {orden.lineas.length === 0 ? (
          <p className="text-sm text-slate-500">Todavía no hay líneas cargadas.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2 pr-4 font-medium">Tipo</th>
                  <th className="py-2 pr-4 font-medium">Descripción</th>
                  <th className="py-2 pr-4 font-medium">Detalle</th>
                  <th className="py-2 pr-4 text-right font-medium">Importe</th>
                  <th className="py-2" />
                </tr>
              </thead>
              <tbody>
                {orden.lineas.map((l) => (
                  <tr key={l.id} className="border-b border-slate-100">
                    <td className="py-2 pr-4">
                      {l.tipo === "mano_de_obra" ? "Mano de obra" : "Repuesto"}
                    </td>
                    <td className="py-2 pr-4">{l.descripcion}</td>
                    <td className="py-2 pr-4 text-slate-600">
                      {l.tipo === "mano_de_obra"
                        ? `${l.horas} h × ${formatearPesos(l.tarifaHora)} · ${nombreUsuario(l.mecanicoId)}`
                        : `${l.cantidad} × ${formatearPesos(l.precioUnitario)}`}
                    </td>
                    <td className="py-2 pr-4 text-right">{formatearPesos(importeLinea(l))}</td>
                    <td className="py-2 text-right">
                      {editable && (
                        <Boton variante="peligro" onClick={() => quitarLinea(orden.id, l.id)}>
                          Quitar
                        </Boton>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <dl className="mt-4 ml-auto grid max-w-xs grid-cols-2 gap-1 text-sm">
          <dt className="text-slate-500">Mano de obra</dt>
          <dd className="text-right">{formatearPesos(totales.manoDeObra)}</dd>
          <dt className="text-slate-500">Repuestos</dt>
          <dd className="text-right">{formatearPesos(totales.repuestos)}</dd>
          <dt className="font-semibold">Total</dt>
          <dd className="text-right font-semibold">{formatearPesos(totales.total)}</dd>
        </dl>

        {editable && (
          <form
            onSubmit={cargarLinea}
            noValidate
            className="mt-6 grid gap-4 border-t border-slate-200 pt-4 sm:grid-cols-4 sm:items-end"
          >
            <Campo etiqueta="Tipo de línea">
              <select
                className={claseEntrada}
                value={tipoLinea}
                onChange={(e) => {
                  setTipoLinea(e.target.value as "mano_de_obra" | "repuesto");
                  setErrores({});
                }}
              >
                <option value="mano_de_obra">Mano de obra</option>
                <option value="repuesto">Repuesto</option>
              </select>
            </Campo>
            <Campo etiqueta="Descripción" error={errores.descripcion}>
              <input
                className={claseEntrada}
                value={linea.descripcion}
                onChange={(e) => setLinea({ ...linea, descripcion: e.target.value })}
              />
            </Campo>
            {tipoLinea === "mano_de_obra" ? (
              <>
                <Campo etiqueta="Horas" error={errores.horas}>
                  <input
                    inputMode="decimal"
                    className={claseEntrada}
                    value={linea.horas}
                    onChange={(e) => setLinea({ ...linea, horas: e.target.value })}
                  />
                </Campo>
                <Campo etiqueta="Tarifa por hora" error={errores.tarifaHora}>
                  <input
                    inputMode="decimal"
                    className={claseEntrada}
                    value={linea.tarifaHora}
                    onChange={(e) => setLinea({ ...linea, tarifaHora: e.target.value })}
                  />
                </Campo>
              </>
            ) : (
              <>
                <Campo etiqueta="Cantidad" error={errores.cantidad}>
                  <input
                    inputMode="decimal"
                    className={claseEntrada}
                    value={linea.cantidad}
                    onChange={(e) => setLinea({ ...linea, cantidad: e.target.value })}
                  />
                </Campo>
                <Campo etiqueta="Precio unitario" error={errores.precioUnitario}>
                  <input
                    inputMode="decimal"
                    className={claseEntrada}
                    value={linea.precioUnitario}
                    onChange={(e) => setLinea({ ...linea, precioUnitario: e.target.value })}
                  />
                </Campo>
              </>
            )}
            <div className="sm:col-span-4">
              <Boton type="submit">Agregar línea</Boton>
            </div>
          </form>
        )}
      </Tarjeta>

      <Tarjeta titulo="Historial de la orden">
        <ol className="space-y-2 text-sm">
          {orden.historial.map((c, i) => (
            <li key={i} className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="text-slate-500">{new Date(c.fecha).toLocaleString("es-UY")}</span>
              <InsigniaEstado estado={c.hacia} />
              <span>por {nombreUsuario(c.usuarioId)}</span>
              {c.comentario && <span className="text-slate-600">· «{c.comentario}»</span>}
              <span className="text-xs text-slate-400">
                Aviso al cliente:{" "}
                {c.aviso === "enviado"
                  ? "enviado"
                  : "pendiente (el correo se conecta más adelante)"}
              </span>
            </li>
          ))}
        </ol>
      </Tarjeta>
    </div>
  );
}

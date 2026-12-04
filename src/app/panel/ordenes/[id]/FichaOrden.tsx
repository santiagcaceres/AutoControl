"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Car,
  CircleCheck,
  FileText,
  Plus,
  Trash2,
  UserRound,
  Wrench,
} from "lucide-react";
import type { EstadoOrden } from "@/lib/dominio/tipos";
import {
  NOMBRE_ESTADO,
  ORDEN_ESTADOS,
  accionesDisponibles,
  admiteLineas,
  puedeTransicionar,
} from "@/lib/dominio/estados";
import { calcularTotales, formatearPesos, importeLinea } from "@/lib/dominio/totales";
import {
  agregarLinea,
  cambiarEstado,
  nombreUsuario,
  quitarLinea,
  useDatos,
  usuarioActual,
} from "@/lib/datos/almacen";
import { mecanicosActivos } from "@/lib/dominio/usuarios";
import { armarAviso } from "@/lib/dominio/avisos";
import {
  erroresPorCampo,
  esquemaLineaManoDeObra,
  esquemaLineaRepuesto,
} from "@/lib/validaciones/taller";
import {
  Aviso,
  Boton,
  Campo,
  EncabezadoPagina,
  InsigniaEstado,
  Tabla,
  Tarjeta,
  claseCelda,
  claseEntrada,
  useNotificacion,
} from "@/components/ui";
import TarjetaCobros from "@/components/TarjetaCobros";

const LINEA_VACIA = {
  descripcion: "",
  horas: "",
  tarifaHora: "1200",
  cantidad: "1",
  precioUnitario: "",
  insumoId: "",
};

// Estados que se muestran en la línea de avance (la agenda llega con los turnos)
const PASOS: EstadoOrden[] = ORDEN_ESTADOS.filter((e) => e !== "agendada");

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
  const [error, setError] = useState("");
  const [avisoAbierto, setAvisoAbierto] = useState<number | null>(null);
  const { notificar, notificacion } = useNotificacion();

  if (!orden) {
    return (
      <div className="space-y-4">
        <p className="text-muted-foreground">
          No se encontró la orden. Puede que se haya cargado en otro navegador.
        </p>
        <Link href="/panel/ordenes" className="font-medium text-primary hover:underline">
          Volver a las órdenes
        </Link>
      </div>
    );
  }

  const vehiculo = datos.vehiculos.find((v) => v.id === orden.vehiculoId);
  const cliente = datos.clientes.find((c) => c.id === vehiculo?.clienteId);
  const totales = calcularTotales(orden.lineas);
  const mecanicos = mecanicosActivos(datos.usuarios);
  const editable =
    admiteLineas(orden.estado) && (usuario.rol !== "mecanico" || orden.mecanicoId === usuario.id);
  const pasoActual = PASOS.indexOf(orden.estado);

  function ejecutar(hacia: EstadoOrden) {
    try {
      cambiarEstado(orden!.id, hacia, {
        mecanicoElegido: mecanicoElegido || null,
        comentario: comentario || undefined,
      });
      notificar(`La orden pasó a «${NOMBRE_ESTADO[hacia]}»`);
      setComentario("");
      setError("");
    } catch (e) {
      setError((e as Error).message);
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
        agregarLinea(orden!.id, { tipo: "repuesto", ...d, insumoId: linea.insumoId || null });
      }
      setLinea(LINEA_VACIA);
      setErrores({});
      setError("");
      notificar("Línea agregada");
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <div className="mx-auto max-w-5xl">
      <Link
        href="/panel/ordenes"
        className="mb-7 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Volver a órdenes
      </Link>
      <EncabezadoPagina
        antetitulo={`Orden de trabajo #${orden.numero}`}
        titulo={
          <span className="flex flex-wrap items-center gap-3">
            {vehiculo?.marca} {vehiculo?.modelo}
            <span data-estado-orden>
              <InsigniaEstado estado={orden.estado} />
            </span>
          </span>
        }
        descripcion={orden.pedidoCliente}
        accion={
          <Link
            href={`/panel/ordenes/${orden.id}/comprobante`}
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-background px-4 text-sm font-semibold hover:bg-muted [&_svg]:size-4"
          >
            <FileText />
            {orden.estado === "entregada" ? "Comprobante" : "Ver detalle para imprimir"}
          </Link>
        }
      />
      {error && (
        <div className="mb-5">
          <Aviso tipo="error">{error}</Aviso>
        </div>
      )}

      {/* Línea de avance de la orden por sus estados */}
      <ol className="mb-5 flex gap-1.5 overflow-x-auto rounded-2xl border border-border bg-card p-3">
        {PASOS.map((paso, i) => (
          <li
            key={paso}
            className={`flex min-w-[110px] flex-1 flex-col gap-1 rounded-xl px-3 py-2 text-xs ${
              i === pasoActual
                ? "bg-primary text-primary-foreground"
                : i < pasoActual
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground"
            }`}
          >
            <span className="font-semibold">{i + 1}</span>
            {NOMBRE_ESTADO[paso]}
          </li>
        ))}
      </ol>

      <div className="grid gap-5 lg:grid-cols-3">
        <Tarjeta titulo="Datos de la orden">
          <dl className="space-y-4 text-sm">
            <div className="flex gap-3">
              <Car className="mt-0.5 size-4 text-primary" />
              <div>
                <dt className="text-muted-foreground">Vehículo</dt>
                <dd className="font-medium">
                  <Link
                    href={`/panel/vehiculos/${orden.vehiculoId}`}
                    className="hover:text-primary hover:underline"
                  >
                    <span className="font-mono">{vehiculo?.matricula}</span> · {vehiculo?.marca}{" "}
                    {vehiculo?.modelo}
                  </Link>
                  {orden.kilometrajeIngreso != null && (
                    <span className="block text-muted-foreground">
                      Ingresó con {orden.kilometrajeIngreso.toLocaleString("es-UY")} km
                    </span>
                  )}
                </dd>
              </div>
            </div>
            <div className="flex gap-3">
              <UserRound className="mt-0.5 size-4 text-primary" />
              <div>
                <dt className="text-muted-foreground">Cliente</dt>
                <dd className="font-medium">
                  {cliente?.nombre} · {cliente?.telefono}
                </dd>
              </div>
            </div>
            <div className="flex gap-3">
              <Wrench className="mt-0.5 size-4 text-primary" />
              <div>
                <dt className="text-muted-foreground">Mecánico</dt>
                <dd className="font-medium">{nombreUsuario(datos, orden.mecanicoId)}</dd>
              </div>
            </div>
            {orden.verificadaPor && (
              <div className="flex gap-3">
                <CircleCheck className="mt-0.5 size-4 text-success" />
                <div>
                  <dt className="text-muted-foreground">Verificada por</dt>
                  <dd className="font-medium">{nombreUsuario(datos, orden.verificadaPor)}</dd>
                </div>
              </div>
            )}
          </dl>
        </Tarjeta>

        <Tarjeta titulo="Próximo paso" className="lg:col-span-2">
          {accionesDisponibles(orden).length === 0 ? (
            <p className="text-sm text-muted-foreground">La orden está cerrada.</p>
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
                  const esRechazo = t.hacia === "en_proceso" && orden.estado === "en_revision";
                  return (
                    <Boton
                      key={t.hacia}
                      variante={esRechazo ? "peligro" : "principal"}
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
              <p className="text-xs text-muted-foreground">
                Estás probando como {usuario.nombre}. Si el sistema no deja hacer el cambio, explica
                el motivo.
              </p>
            </div>
          )}
        </Tarjeta>
      </div>

      <Tarjeta titulo="Trabajo realizado" className="mt-5">
        {orden.lineas.length === 0 ? (
          <p className="text-sm text-muted-foreground">Todavía no hay líneas cargadas.</p>
        ) : (
          <Tabla encabezados={["Tipo", "Descripción", "Detalle", "Importe", ""]}>
            {orden.lineas.map((l) => (
              <tr key={l.id}>
                <td className={claseCelda}>
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                      l.tipo === "mano_de_obra"
                        ? "bg-primary/10 text-primary"
                        : "bg-secondary text-secondary-foreground"
                    }`}
                  >
                    {l.tipo === "mano_de_obra" ? "Mano de obra" : "Repuesto"}
                  </span>
                </td>
                <td className={`${claseCelda} font-medium`}>{l.descripcion}</td>
                <td className={`${claseCelda} text-muted-foreground`}>
                  {l.tipo === "mano_de_obra"
                    ? `${l.horas} h × ${formatearPesos(l.tarifaHora)} · ${nombreUsuario(datos, l.mecanicoId)}`
                    : `${l.cantidad} × ${formatearPesos(l.precioUnitario)}`}
                </td>
                <td className={`${claseCelda} text-right font-semibold`}>
                  {formatearPesos(importeLinea(l))}
                </td>
                <td className={`${claseCelda} text-right`}>
                  {editable && (
                    <Boton
                      tamano="chico"
                      variante="fantasma"
                      aria-label="Quitar"
                      onClick={() => quitarLinea(orden.id, l.id)}
                    >
                      <Trash2 />
                      Quitar
                    </Boton>
                  )}
                </td>
              </tr>
            ))}
          </Tabla>
        )}
        <dl className="mt-5 ml-auto grid max-w-xs grid-cols-2 gap-1.5 rounded-xl bg-muted p-4 text-sm">
          <dt className="text-muted-foreground">Mano de obra</dt>
          <dd className="text-right">{formatearPesos(totales.manoDeObra)}</dd>
          <dt className="text-muted-foreground">Repuestos</dt>
          <dd className="text-right">{formatearPesos(totales.repuestos)}</dd>
          <dt className="border-t border-border pt-1.5 font-semibold">Total</dt>
          <dd className="border-t border-border pt-1.5 text-right text-base font-semibold text-primary">
            {formatearPesos(totales.total)}
          </dd>
        </dl>

        {editable && (
          <form
            onSubmit={cargarLinea}
            noValidate
            className="mt-6 grid gap-4 border-t border-border pt-5 sm:grid-cols-4 sm:items-end"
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
                {datos.insumos.length > 0 && (
                  <div className="sm:col-span-4">
                    <Campo etiqueta="Del catálogo (opcional: también se puede cargar a mano)">
                      <select
                        className={claseEntrada}
                        value={linea.insumoId}
                        onChange={(e) => {
                          // Se copia el precio vigente del catálogo a la línea (RN14)
                          const insumo = datos.insumos.find((i) => i.id === e.target.value);
                          setLinea({
                            ...linea,
                            insumoId: e.target.value,
                            descripcion: insumo ? insumo.nombre : linea.descripcion,
                            precioUnitario: insumo ? String(insumo.precio) : linea.precioUnitario,
                          });
                        }}
                      >
                        <option value="">Repuesto que no está en el catálogo</option>
                        {datos.insumos.map((i) => (
                          <option key={i.id} value={i.id}>
                            {i.codigo} · {i.nombre} · {formatearPesos(i.precio)}
                          </option>
                        ))}
                      </select>
                    </Campo>
                  </div>
                )}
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
            <div className="flex justify-end sm:col-span-4">
              <Boton type="submit">
                <Plus />
                Agregar línea
              </Boton>
            </div>
          </form>
        )}
      </Tarjeta>

      <TarjetaCobros orden={orden} notificar={notificar} />

      <Tarjeta titulo="Historial de la orden" className="mt-5">
        <ol className="relative space-y-4 border-l border-border pl-5 text-sm">
          {orden.historial.map((c, i) => (
            <li key={i} className="relative">
              <span className="absolute top-1.5 -left-[25px] size-2.5 rounded-full bg-primary ring-4 ring-card" />
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <InsigniaEstado estado={c.hacia} />
                <span className="font-medium">por {nombreUsuario(datos, c.usuarioId)}</span>
                <span className="text-muted-foreground">
                  {new Date(c.fecha).toLocaleString("es-UY")}
                </span>
              </div>
              {c.comentario && <p className="mt-1 text-muted-foreground">«{c.comentario}»</p>}
              <p className="mt-1 text-xs text-muted-foreground">
                Aviso al cliente: {c.aviso === "enviado" ? "enviado" : "pendiente de envío"}
                {vehiculo && cliente && (
                  <>
                    {" · "}
                    <button
                      onClick={() => setAvisoAbierto(avisoAbierto === i ? null : i)}
                      className="font-medium text-primary hover:underline"
                    >
                      {avisoAbierto === i ? "Ocultar aviso" : "Ver aviso"}
                    </button>
                  </>
                )}
              </p>
              {avisoAbierto === i && vehiculo && cliente && (
                <VistaAviso {...armarAviso(c.hacia, orden, vehiculo, cliente)} />
              )}
            </li>
          ))}
        </ol>
      </Tarjeta>
      {notificacion}
    </div>
  );
}

// Vista previa del correo que recibe el cliente con cada cambio de estado (RF12). El envío
// se conecta con Resend junto con la base; mientras tanto el aviso queda pendiente.
function VistaAviso({ para, asunto, cuerpo }: { para: string; asunto: string; cuerpo: string }) {
  return (
    <div className="mt-2 max-w-xl rounded-xl border border-border bg-background p-4 text-sm">
      <p className="text-xs text-muted-foreground">
        Para: <span className="text-foreground">{para}</span>
      </p>
      <p className="text-xs text-muted-foreground">
        Asunto: <span className="font-medium text-foreground">{asunto}</span>
      </p>
      <p className="mt-3 whitespace-pre-line">{cuerpo}</p>
    </div>
  );
}

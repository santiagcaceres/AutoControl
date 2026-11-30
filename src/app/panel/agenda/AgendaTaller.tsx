"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarPlus, ChevronLeft, ChevronRight, Settings, X } from "lucide-react";
import type { Horario } from "@/lib/dominio/tipos";
import {
  NOMBRE_DIA,
  NOMBRE_ESTADO_TURNO,
  franjasDelDia,
  lunesDe,
  sumarDias,
} from "@/lib/dominio/agenda";
import { puede } from "@/lib/dominio/permisos";
import {
  agendarTurno,
  cambiarEstadoTurno,
  guardarHorario,
  registrarIngreso,
  useDatos,
  usuarioActual,
} from "@/lib/datos/almacen";
import {
  Aviso,
  Boton,
  Campo,
  EncabezadoPagina,
  Tarjeta,
  claseEntrada,
  fechaDeHoy,
  formatearFecha,
  useEnNavegador,
  useNotificacion,
} from "@/components/ui";

const DURACIONES = [30, 60, 90, 120, 180];

// Agenda semanal de turnos (RF19) y horarios de atención (RF18)
export default function AgendaTaller() {
  const router = useRouter();
  const datos = useDatos();
  const rol = usuarioActual(datos).rol;
  const enNavegador = useEnNavegador();
  const [semana, setSemana] = useState("");
  const [formulario, setFormulario] = useState({
    fecha: "",
    hora: "",
    duracionMin: 60,
    vehiculoId: "",
    motivo: "",
  });
  const [abierto, setAbierto] = useState(false);
  const [configurando, setConfigurando] = useState(false);
  const [error, setError] = useState("");
  const { notificar, notificacion } = useNotificacion();

  if (!enNavegador) return null;
  const gestionar = puede(rol, "turnos.gestionar");
  const lunes = semana || lunesDe(fechaDeHoy());
  const dias = Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i)).filter(
    (f) => datos.horario.dias[new Date(f + "T12:00:00Z").getUTCDay()] !== null
  );
  const franjas = dias.map((f) => franjasDelDia(f, datos.horario, datos.turnos));
  const horas = [...new Set(franjas.flat().map((f) => f.hora))].sort();
  const turnosSemana = datos.turnos
    .filter((t) => t.fecha >= lunes && t.fecha <= sumarDias(lunes, 6))
    .sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora));
  const vehiculo = (id: string) => datos.vehiculos.find((v) => v.id === id);
  const cliente = (id: string) => datos.clientes.find((c) => c.id === id);

  function elegirFranja(fecha: string, hora: string) {
    if (!gestionar) return;
    setFormulario({ ...formulario, fecha, hora });
    setAbierto(true);
    setError("");
  }

  function agendar(evento: React.FormEvent) {
    evento.preventDefault();
    try {
      agendarTurno(formulario);
      notificar("Turno agendado");
      setAbierto(false);
      setFormulario({ fecha: "", hora: "", duracionMin: 60, vehiculoId: "", motivo: "" });
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }

  function ingreso(turnoId: string) {
    try {
      const orden = registrarIngreso(turnoId);
      router.push(`/panel/ordenes/${orden.id}`);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <div>
      <EncabezadoPagina
        antetitulo="Agenda del taller"
        titulo="Turnos de la semana"
        descripcion="Las franjas libres y ocupadas según el horario de atención y los puestos de trabajo del taller."
        accion={
          <span className="flex flex-wrap gap-2">
            {puede(rol, "horarios.configurar") && (
              <Boton variante="secundario" onClick={() => setConfigurando(!configurando)}>
                <Settings />
                Horarios
              </Boton>
            )}
            {gestionar && !abierto && (
              <Boton onClick={() => setAbierto(true)}>
                <CalendarPlus />
                Nuevo turno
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

      {configurando && (
        <ConfiguracionHorario
          horario={datos.horario}
          cerrar={() => setConfigurando(false)}
          guardar={(h) => {
            try {
              guardarHorario(h);
              notificar("Horarios guardados correctamente");
              setConfigurando(false);
              setError("");
            } catch (e) {
              setError((e as Error).message);
            }
          }}
        />
      )}

      {abierto && (
        <Tarjeta
          titulo="Nuevo turno"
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
          <form onSubmit={agendar} noValidate className="grid gap-4 sm:grid-cols-3">
            <Campo etiqueta="Vehículo *">
              <select
                className={claseEntrada}
                value={formulario.vehiculoId}
                onChange={(e) => setFormulario({ ...formulario, vehiculoId: e.target.value })}
              >
                <option value="">Elegí el vehículo</option>
                {datos.vehiculos.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.matricula} · {v.marca} {v.modelo} · {cliente(v.clienteId)?.nombre}
                  </option>
                ))}
              </select>
            </Campo>
            <Campo etiqueta="Fecha *">
              <input
                type="date"
                className={claseEntrada}
                value={formulario.fecha}
                onChange={(e) => setFormulario({ ...formulario, fecha: e.target.value })}
              />
            </Campo>
            <div className="grid grid-cols-2 gap-4">
              <Campo etiqueta="Hora *">
                <input
                  type="time"
                  step={1800}
                  className={claseEntrada}
                  value={formulario.hora}
                  onChange={(e) => setFormulario({ ...formulario, hora: e.target.value })}
                />
              </Campo>
              <Campo etiqueta="Duración">
                <select
                  className={claseEntrada}
                  value={formulario.duracionMin}
                  onChange={(e) =>
                    setFormulario({ ...formulario, duracionMin: Number(e.target.value) })
                  }
                >
                  {DURACIONES.map((d) => (
                    <option key={d} value={d}>
                      {d < 60 ? `${d} min` : `${d / 60} h`}
                    </option>
                  ))}
                </select>
              </Campo>
            </div>
            <div className="sm:col-span-2">
              <Campo etiqueta="Motivo *">
                <input
                  className={claseEntrada}
                  value={formulario.motivo}
                  onChange={(e) => setFormulario({ ...formulario, motivo: e.target.value })}
                />
              </Campo>
            </div>
            <div className="flex items-end justify-end">
              <Boton
                type="submit"
                tamano="grande"
                disabled={
                  !formulario.vehiculoId ||
                  !formulario.fecha ||
                  !formulario.hora ||
                  !formulario.motivo.trim()
                }
              >
                Agendar turno
              </Boton>
            </div>
          </form>
        </Tarjeta>
      )}

      <Tarjeta>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Boton
              variante="secundario"
              tamano="chico"
              aria-label="Semana anterior"
              onClick={() => setSemana(sumarDias(lunes, -7))}
            >
              <ChevronLeft />
            </Boton>
            <Boton variante="secundario" tamano="chico" onClick={() => setSemana("")}>
              Esta semana
            </Boton>
            <Boton
              variante="secundario"
              tamano="chico"
              aria-label="Semana siguiente"
              onClick={() => setSemana(sumarDias(lunes, 7))}
            >
              <ChevronRight />
            </Boton>
            <span className="ml-2 text-sm font-medium">Semana del {formatearFecha(lunes)}</span>
          </div>
          <span className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="size-3 rounded bg-success/15" /> Libre
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-3 rounded bg-warning/25" /> Con lugar
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-3 rounded bg-primary" /> Completo
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-3 rounded bg-muted" /> Pausa
            </span>
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-separate border-spacing-1 text-xs">
            <thead>
              <tr>
                <th className="w-14" />
                {dias.map((f) => (
                  <th key={f} className="px-2 py-2 text-left font-semibold">
                    {NOMBRE_DIA[new Date(f + "T12:00:00Z").getUTCDay()]}
                    <span className="block font-normal text-muted-foreground">
                      {formatearFecha(f)}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {horas.map((hora) => (
                <tr key={hora}>
                  <td className="pr-2 text-right text-muted-foreground">{hora}</td>
                  {dias.map((f, i) => {
                    const franja = franjas[i].find((x) => x.hora === hora);
                    if (!franja) return <td key={f} />;
                    const estilo = franja.enPausa
                      ? "bg-muted text-muted-foreground"
                      : franja.ocupada === 0
                        ? "bg-success/15 text-success hover:bg-success/25"
                        : franja.libre
                          ? "bg-warning/25 text-warning hover:bg-warning/35"
                          : "bg-primary text-primary-foreground";
                    return (
                      <td key={f}>
                        <button
                          disabled={!franja.libre || !gestionar}
                          onClick={() => elegirFranja(f, hora)}
                          className={`h-8 w-full rounded-md font-medium disabled:cursor-default ${estilo}`}
                          title={
                            franja.enPausa
                              ? "Pausa"
                              : `${franja.ocupada} de ${datos.horario.puestos} puestos ocupados`
                          }
                        >
                          {franja.enPausa
                            ? "Pausa"
                            : franja.ocupada > 0
                              ? `${franja.ocupada}/${datos.horario.puestos}`
                              : ""}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Tarjeta>

      <Tarjeta titulo={`Turnos de la semana (${turnosSemana.length})`} className="mt-5">
        {turnosSemana.length === 0 ? (
          <p className="text-sm text-muted-foreground">No hay turnos esta semana.</p>
        ) : (
          <ul className="divide-y divide-border">
            {turnosSemana.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
                <span className="w-36 font-semibold">
                  {NOMBRE_DIA[new Date(t.fecha + "T12:00:00Z").getUTCDay()].slice(0, 3)}{" "}
                  {formatearFecha(t.fecha)} · {t.hora}
                </span>
                <span className="font-mono">{vehiculo(t.vehiculoId)?.matricula}</span>
                <span>{cliente(t.clienteId)?.nombre}</span>
                <span className="min-w-0 flex-1 text-muted-foreground">
                  {t.motivo} ·{" "}
                  {t.duracionMin < 60 ? `${t.duracionMin} min` : `${t.duracionMin / 60} h`}
                </span>
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                    t.estado === "agendado"
                      ? "bg-primary/10 text-primary"
                      : t.estado === "atendido"
                        ? "bg-success/10 text-success"
                        : "bg-muted text-muted-foreground"
                  }`}
                >
                  {NOMBRE_ESTADO_TURNO[t.estado]}
                </span>
                {t.estado === "agendado" && gestionar && (
                  <span className="flex gap-1">
                    <Boton tamano="chico" onClick={() => ingreso(t.id)}>
                      Registrar ingreso
                    </Boton>
                    <Boton
                      tamano="chico"
                      variante="fantasma"
                      onClick={() => cambiarEstadoTurno(t.id, "sin_asistencia")}
                    >
                      No vino
                    </Boton>
                    <Boton
                      tamano="chico"
                      variante="fantasma"
                      onClick={() => cambiarEstadoTurno(t.id, "cancelado")}
                    >
                      Cancelar
                    </Boton>
                  </span>
                )}
                {t.ordenId && (
                  <Link
                    href={`/panel/ordenes/${t.ordenId}`}
                    className="text-xs font-medium text-primary hover:underline"
                  >
                    Ver orden
                  </Link>
                )}
              </li>
            ))}
          </ul>
        )}
      </Tarjeta>
      {notificacion}
    </div>
  );
}

// Configuración de los horarios de atención (RF18). Solo administración.
function ConfiguracionHorario({
  horario,
  guardar,
  cerrar,
}: {
  horario: Horario;
  guardar: (h: Horario) => void;
  cerrar: () => void;
}) {
  const [borrador, setBorrador] = useState<Horario>(horario);
  const [feriado, setFeriado] = useState("");
  const orden = [1, 2, 3, 4, 5, 6, 0];

  return (
    <Tarjeta
      titulo="Horarios de atención"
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
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-2">
          <p className="text-sm font-medium">Días de atención</p>
          {orden.map((d) => {
            const dia = borrador.dias[d];
            return (
              <div key={d} className="flex items-center gap-3 text-sm">
                <label className="flex w-32 items-center gap-2">
                  <input
                    type="checkbox"
                    checked={dia !== null}
                    onChange={(e) => {
                      const dias = [...borrador.dias];
                      dias[d] = e.target.checked ? { abre: "08:00", cierra: "18:00" } : null;
                      setBorrador({ ...borrador, dias });
                    }}
                  />
                  {NOMBRE_DIA[d]}
                </label>
                {dia && (
                  <>
                    <input
                      type="time"
                      aria-label={`Apertura del ${NOMBRE_DIA[d]}`}
                      className={`${claseEntrada} h-9 w-28`}
                      value={dia.abre}
                      onChange={(e) => {
                        const dias = [...borrador.dias];
                        dias[d] = { ...dia, abre: e.target.value };
                        setBorrador({ ...borrador, dias });
                      }}
                    />
                    a
                    <input
                      type="time"
                      aria-label={`Cierre del ${NOMBRE_DIA[d]}`}
                      className={`${claseEntrada} h-9 w-28`}
                      value={dia.cierra}
                      onChange={(e) => {
                        const dias = [...borrador.dias];
                        dias[d] = { ...dia, cierra: e.target.value };
                        setBorrador({ ...borrador, dias });
                      }}
                    />
                  </>
                )}
              </div>
            );
          })}
        </div>
        <div className="space-y-4">
          <label className="flex items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={borrador.pausa !== null}
              onChange={(e) =>
                setBorrador({
                  ...borrador,
                  pausa: e.target.checked ? { inicio: "12:00", fin: "13:00" } : null,
                })
              }
            />
            El taller tiene pausa al mediodía
          </label>
          {borrador.pausa && (
            <div className="flex items-center gap-3 text-sm">
              <input
                type="time"
                aria-label="Inicio de la pausa"
                className={`${claseEntrada} h-9 w-28`}
                value={borrador.pausa.inicio}
                onChange={(e) =>
                  setBorrador({
                    ...borrador,
                    pausa: { ...borrador.pausa!, inicio: e.target.value },
                  })
                }
              />
              a
              <input
                type="time"
                aria-label="Fin de la pausa"
                className={`${claseEntrada} h-9 w-28`}
                value={borrador.pausa.fin}
                onChange={(e) =>
                  setBorrador({ ...borrador, pausa: { ...borrador.pausa!, fin: e.target.value } })
                }
              />
            </div>
          )}
          <Campo etiqueta="Puestos de trabajo (turnos simultáneos)">
            <input
              type="number"
              min={1}
              className={`${claseEntrada} w-32`}
              value={borrador.puestos}
              onChange={(e) => setBorrador({ ...borrador, puestos: Number(e.target.value) })}
            />
          </Campo>
          <div>
            <p className="mb-2 text-sm font-medium">Días no laborables</p>
            <div className="flex gap-2">
              <input
                type="date"
                aria-label="Día no laborable"
                className={`${claseEntrada} h-9 w-44`}
                value={feriado}
                onChange={(e) => setFeriado(e.target.value)}
              />
              <Boton
                variante="secundario"
                disabled={!feriado}
                onClick={() => {
                  if (!borrador.noLaborables.includes(feriado)) {
                    setBorrador({
                      ...borrador,
                      noLaborables: [...borrador.noLaborables, feriado].sort(),
                    });
                  }
                  setFeriado("");
                }}
              >
                Agregar
              </Boton>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {borrador.noLaborables.map((f) => (
                <span
                  key={f}
                  className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs"
                >
                  {formatearFecha(f)}
                  <button
                    aria-label={`Quitar ${f}`}
                    onClick={() =>
                      setBorrador({
                        ...borrador,
                        noLaborables: borrador.noLaborables.filter((x) => x !== f),
                      })
                    }
                  >
                    <X className="size-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="mt-5 flex justify-end gap-3">
        <Boton variante="secundario" onClick={cerrar}>
          Cancelar
        </Boton>
        <Boton onClick={() => guardar(borrador)}>Guardar horarios</Boton>
      </div>
    </Tarjeta>
  );
}

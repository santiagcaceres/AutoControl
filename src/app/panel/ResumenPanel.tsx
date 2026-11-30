"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CalendarClock,
  Car,
  CircleCheck,
  ClipboardCheck,
  ClipboardList,
  HandCoins,
  Inbox,
  Sparkles,
  Trash2,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { ORDEN_ESTADOS } from "@/lib/dominio/estados";
import { formatearPesos } from "@/lib/dominio/totales";
import { metricasPanel } from "@/lib/dominio/panel";
import {
  borrarTodo,
  cargarDatosDeEjemplo,
  nombreUsuario,
  useDatos,
  usuarioActual,
} from "@/lib/datos/almacen";
import {
  Boton,
  EncabezadoPagina,
  InsigniaEstado,
  Tarjeta,
  fechaDeHoy,
  formatearFecha,
  useEnNavegador,
} from "@/components/ui";
import { puede } from "@/lib/dominio/permisos";

export default function ResumenPanel() {
  const datos = useDatos();
  const { ordenes, clientes, vehiculos } = datos;
  const usuario = usuarioActual(datos);
  const [confirmarBorrado, setConfirmarBorrado] = useState(false);
  // La fecha de hoy solo se lee en el navegador; en la generación previa no hay datos que medir
  const hoy = useEnNavegador() ? fechaDeHoy() : "";

  // El mecánico no usa el panel: su lugar de trabajo es la bandeja (Tabla 19)
  if (!puede(usuario.rol, "panel.ver")) {
    return (
      <div>
        <EncabezadoPagina
          antetitulo="Resumen del taller"
          titulo={`Hola, ${usuario.nombre.split(" ")[0]}`}
          descripcion="El panel del taller es para administración y recepción."
        />
        <Tarjeta>
          <p className="text-sm text-muted-foreground">
            Tus trabajos y los que esperan mecánico están en la{" "}
            <Link href="/panel/bandeja" className="font-medium text-primary hover:underline">
              Bandeja
            </Link>
            .
          </p>
        </Tarjeta>
      </div>
    );
  }

  const m = metricasPanel(datos, hoy);
  const abiertas = ordenes.filter((o) => o.estado !== "entregada");
  const vehiculo = (id: string) => vehiculos.find((v) => v.id === id);
  const cliente = (id: string) => clientes.find((c) => c.id === id);
  const economico = puede(usuario.rol, "panel.economico");

  const indicadores = [
    { titulo: "Órdenes activas", valor: m.activas, icono: ClipboardList },
    { titulo: "Vehículos en el taller", valor: m.vehiculosEnTaller, icono: Car },
    { titulo: "Esperando mecánico", valor: m.esperandoMecanico, icono: Inbox },
    { titulo: "Para verificar", valor: m.paraVerificar, icono: CircleCheck },
    { titulo: "Listas para entregar", valor: m.listasParaEntregar, icono: ClipboardCheck },
    { titulo: "Entregadas en el mes", valor: m.entregadasMes, icono: CalendarClock },
  ];
  // Los importes solo los ve administración (RF20)
  const economicos = [
    { titulo: "Cobrado en el mes", valor: m.cobradoMes, icono: Wallet },
    { titulo: "Facturado en el mes", valor: m.facturadoMes, icono: TrendingUp },
    { titulo: "Saldo por cobrar", valor: m.porCobrar, icono: HandCoins },
  ];

  return (
    <div>
      <EncabezadoPagina
        antetitulo="Resumen del taller"
        titulo={`Hola, ${usuario.nombre.split(" ")[0]}`}
        descripcion="Todo lo importante de tu operación, en un solo lugar."
      />

      {ordenes.length === 0 && clientes.length === 0 && (
        <div className="mb-5 flex flex-col items-start justify-between gap-4 rounded-2xl border border-primary/20 bg-primary/5 p-5 sm:flex-row sm:items-center">
          <div>
            <p className="font-semibold">Empezá a probar</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Todavía no hay datos. Cargalos a mano desde Clientes, o cargá tres clientes con sus
              vehículos y órdenes de ejemplo para recorrer el sistema.
            </p>
          </div>
          <Boton onClick={() => cargarDatosDeEjemplo()}>
            <Sparkles />
            Cargar datos de ejemplo
          </Boton>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3 xl:grid-cols-6">
        {indicadores.map(({ titulo, valor, icono: Icono }) => (
          <div key={titulo} className="flex flex-col rounded-2xl border border-border bg-card p-5">
            <Icono className="size-5 text-primary" />
            <p className="mt-4 mb-1 text-sm text-muted-foreground">{titulo}</p>
            <p className="mt-auto text-2xl font-semibold">{valor}</p>
          </div>
        ))}
      </div>

      {economico && (
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {economicos.map(({ titulo, valor, icono: Icono }) => (
            <div
              key={titulo}
              className="flex items-center gap-4 rounded-2xl bg-primary p-5 text-primary-foreground"
            >
              <Icono className="size-6 shrink-0 opacity-80" />
              <div>
                <p className="text-sm text-primary-foreground/75">{titulo}</p>
                <p className="mt-0.5 text-2xl font-semibold">{formatearPesos(valor)}</p>
              </div>
            </div>
          ))}
          <p className="text-xs text-muted-foreground sm:col-span-3">
            {hoy && (
              <>
                Del {formatearFecha(m.desde)} al {formatearFecha(hoy)}.{" "}
              </>
            )}
            Cada cifra se informa por separado; el detalle con los gastos está en el{" "}
            <Link href="/panel/balance" className="font-medium text-primary hover:underline">
              Balance
            </Link>
            .
          </p>
        </div>
      )}

      <div className="mt-5 grid gap-5 lg:grid-cols-[2fr_1fr]">
        <Tarjeta
          titulo="Órdenes en curso"
          acciones={
            <Link
              href="/panel/ordenes"
              className="text-sm font-medium text-primary hover:underline"
            >
              Ver todas
            </Link>
          }
        >
          {abiertas.length === 0 ? (
            <p className="text-sm text-muted-foreground">No hay órdenes en curso.</p>
          ) : (
            <ul className="divide-y divide-border">
              {abiertas
                .sort((a, b) => a.numero - b.numero)
                .map((o) => (
                  <li
                    key={o.id}
                    className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3 text-sm"
                  >
                    <Link
                      href={`/panel/ordenes/${o.id}`}
                      className="font-semibold text-primary hover:underline"
                    >
                      Orden {o.numero}
                    </Link>
                    <span className="font-mono text-xs">{vehiculo(o.vehiculoId)?.matricula}</span>
                    <span className="min-w-0 flex-1 truncate text-muted-foreground">
                      {o.pedidoCliente}
                    </span>
                    <span className="text-muted-foreground">
                      {nombreUsuario(datos, o.mecanicoId)}
                    </span>
                    <InsigniaEstado estado={o.estado} />
                  </li>
                ))}
            </ul>
          )}
        </Tarjeta>

        <div className="space-y-5">
          <Tarjeta
            titulo="Turnos de hoy"
            acciones={
              <Link
                href="/panel/agenda"
                className="text-sm font-medium text-primary hover:underline"
              >
                Agenda
              </Link>
            }
          >
            {m.turnosHoy.length === 0 ? (
              <p className="text-sm text-muted-foreground">No hay turnos agendados para hoy.</p>
            ) : (
              <ul className="divide-y divide-border text-sm">
                {m.turnosHoy.map((t) => (
                  <li key={t.id} className="flex gap-3 py-2.5">
                    <span className="font-semibold text-primary">{t.hora}</span>
                    <span className="min-w-0 flex-1">
                      <span className="font-mono text-xs">{vehiculo(t.vehiculoId)?.matricula}</span>{" "}
                      {cliente(t.clienteId)?.nombre}
                      <span className="block truncate text-muted-foreground">{t.motivo}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Tarjeta>
          <Tarjeta titulo="Órdenes por estado">
            <ul className="space-y-3">
              {ORDEN_ESTADOS.filter((e) => e !== "agendada").map((estado) => (
                <li key={estado} className="flex items-center justify-between text-sm">
                  <InsigniaEstado estado={estado} />
                  <span className="font-semibold">
                    {ordenes.filter((o) => o.estado === estado).length}
                  </span>
                </li>
              ))}
            </ul>
          </Tarjeta>
        </div>
      </div>

      {(ordenes.length > 0 || clientes.length > 0) && (
        <div className="mt-6 flex justify-end">
          {confirmarBorrado ? (
            <span className="inline-flex flex-wrap items-center gap-2 text-sm">
              ¿Borrar todos los datos de prueba de este navegador?
              <Boton
                variante="peligro"
                onClick={() => {
                  borrarTodo();
                  setConfirmarBorrado(false);
                }}
              >
                Sí, borrar
              </Boton>
              <Boton variante="secundario" onClick={() => setConfirmarBorrado(false)}>
                No
              </Boton>
            </span>
          ) : (
            <Boton variante="fantasma" onClick={() => setConfirmarBorrado(true)}>
              <Trash2 />
              Borrar los datos de prueba
            </Boton>
          )}
        </div>
      )}
    </div>
  );
}

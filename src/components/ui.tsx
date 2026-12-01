"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { CircleAlert, CircleCheck, Search } from "lucide-react";
import type { EstadoOrden } from "@/lib/dominio/tipos";
import { NOMBRE_ESTADO } from "@/lib/dominio/estados";

// Componentes de la interfaz que se repiten en todas las pantallas

type VarianteBoton = "principal" | "secundario" | "peligro" | "fantasma";

const estilosBoton: Record<VarianteBoton, string> = {
  principal: "border-transparent bg-primary text-primary-foreground hover:bg-primary/85",
  secundario: "border-border bg-background text-foreground hover:bg-muted",
  peligro: "border-destructive/25 bg-background text-destructive hover:bg-destructive/10",
  fantasma: "border-transparent text-muted-foreground hover:bg-muted hover:text-foreground",
};

export function Boton({
  variante = "principal",
  tamano = "normal",
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variante?: VarianteBoton;
  tamano?: "chico" | "normal" | "grande";
}) {
  const alto = { chico: "h-8 px-2.5", normal: "h-9 px-3", grande: "h-11 px-4" }[tamano];
  return (
    <button
      {...props}
      className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/40 active:translate-y-px disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0 ${alto} ${estilosBoton[variante]} ${className}`}
    />
  );
}

export const claseEntrada =
  "h-11 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground outline-none focus:border-primary focus:ring-3 focus:ring-primary/10";

export function Campo({
  etiqueta,
  error,
  children,
}: {
  etiqueta: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-2 text-sm font-medium text-foreground">
      {etiqueta}
      {children}
      {error && <span className="text-sm font-normal text-destructive">{error}</span>}
    </label>
  );
}

// Encabezado de cada pantalla: una línea chica en mayúsculas, el título y una descripción
export function EncabezadoPagina({
  antetitulo,
  titulo,
  descripcion,
  accion,
}: {
  antetitulo?: string;
  titulo: React.ReactNode;
  descripcion?: React.ReactNode;
  accion?: React.ReactNode;
}) {
  return (
    <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {antetitulo && (
          <p className="mb-2 text-xs font-semibold tracking-[0.18em] text-primary uppercase">
            {antetitulo}
          </p>
        )}
        <h1 className="text-3xl font-semibold tracking-tight text-foreground lg:text-4xl">
          {titulo}
        </h1>
        {descripcion && (
          <p className="mt-2 text-sm leading-6 text-muted-foreground">{descripcion}</p>
        )}
      </div>
      {accion}
    </div>
  );
}

export function Tarjeta({
  titulo,
  children,
  acciones,
  className = "",
}: {
  titulo?: string;
  children: React.ReactNode;
  acciones?: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-2xl border border-border bg-card p-6 shadow-sm ${className}`}>
      {(titulo || acciones) && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          {titulo && <h2 className="text-lg font-semibold tracking-tight">{titulo}</h2>}
          {acciones}
        </div>
      )}
      {children}
    </section>
  );
}

export function Buscador({
  valor,
  alCambiar,
  placeholder,
  etiqueta,
}: {
  valor: string;
  alCambiar: (v: string) => void;
  placeholder: string;
  etiqueta: string;
}) {
  return (
    <div className="relative min-w-0 flex-1 sm:max-w-sm">
      <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
      <input
        aria-label={etiqueta}
        value={valor}
        onChange={(e) => alCambiar(e.target.value)}
        placeholder={placeholder}
        className="h-10 w-full rounded-xl border border-input bg-background pr-4 pl-10 text-sm text-foreground outline-none focus:border-primary focus:ring-3 focus:ring-primary/10"
      />
    </div>
  );
}

// Cada estado de la orden con su color: espera en amarillo, trabajo en azul, control en celeste y cierre en verde
const coloresEstado: Record<EstadoOrden, string> = {
  agendada: "bg-muted text-muted-foreground",
  recibida: "bg-secondary text-secondary-foreground",
  pendiente_asignacion: "bg-warning/15 text-warning",
  asignada: "bg-primary/10 text-primary",
  en_proceso: "bg-primary/10 text-primary",
  en_revision: "bg-accent/60 text-accent-foreground",
  verificada: "bg-success/10 text-success",
  entregada: "bg-muted text-muted-foreground",
};

export function InsigniaEstado({ estado }: { estado: EstadoOrden }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${coloresEstado[estado]}`}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {NOMBRE_ESTADO[estado]}
    </span>
  );
}

export function Aviso({ tipo, children }: { tipo: "error" | "info"; children: React.ReactNode }) {
  const estilo =
    tipo === "error" ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary";
  const Icono = tipo === "error" ? CircleAlert : CircleCheck;
  return (
    <p
      role={tipo === "error" ? "alert" : "status"}
      className={`flex items-center gap-2 rounded-xl p-3 text-sm ${estilo}`}
    >
      <Icono className="size-4 shrink-0" />
      {children}
    </p>
  );
}

// Aviso flotante que se va solo, para confirmar que algo se guardó
export function useNotificacion() {
  const [texto, setTexto] = useState("");
  useEffect(() => {
    if (!texto) return;
    const temporizador = window.setTimeout(() => setTexto(""), 2400);
    return () => window.clearTimeout(temporizador);
  }, [texto]);
  const elemento = texto ? (
    <div
      role="status"
      className="fixed right-5 bottom-5 z-50 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-lg"
    >
      {texto}
    </div>
  ) : null;
  return { notificar: setTexto, notificacion: elemento };
}

// Contenedor de tablas con el mismo borde y encabezado en todas las pantallas
export function Tabla({
  encabezados,
  children,
}: {
  encabezados: string[];
  children: React.ReactNode;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-border text-xs tracking-wider text-muted-foreground uppercase">
            {encabezados.map((e, i) => (
              <th key={i} className="px-3 py-3 font-semibold first:pl-0 last:pr-0">
                {e}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">{children}</tbody>
      </table>
    </div>
  );
}

export const claseCelda = "px-3 py-3 first:pl-0 last:pr-0";

// Indica si el componente ya está en el navegador. Sirve para no usar la fecha de hoy
// mientras Next.js genera la página de antemano.
const sinSuscripcion = () => () => {};
export function useEnNavegador() {
  return useSyncExternalStore(
    sinSuscripcion,
    () => true,
    () => false
  );
}

export const fechaDeHoy = () => new Date().toISOString().slice(0, 10);
export const inicioDeMes = () => fechaDeHoy().slice(0, 8) + "01";
export const formatearFecha = (aaaammdd: string) =>
  new Date(aaaammdd + "T12:00:00").toLocaleDateString("es-UY");

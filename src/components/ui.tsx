import type { EstadoOrden } from "@/lib/dominio/tipos";
import { NOMBRE_ESTADO } from "@/lib/dominio/estados";

// Componentes chicos de la interfaz que se repiten en varias pantallas

export function Boton({
  variante = "principal",
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variante?: "principal" | "secundario" | "peligro";
}) {
  const estilos = {
    principal: "bg-[#12263f] text-white hover:opacity-90",
    secundario: "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50",
    peligro: "border border-red-200 bg-white text-red-700 hover:bg-red-50",
  };
  return (
    <button
      {...props}
      className={`rounded-md px-3 py-1.5 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50 ${estilos[variante]} ${className}`}
    />
  );
}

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
    <label className="block">
      <span className="block text-sm font-medium text-slate-700">{etiqueta}</span>
      <span className="mt-1 block">{children}</span>
      {error && <span className="mt-1 block text-sm text-red-600">{error}</span>}
    </label>
  );
}

export const claseEntrada =
  "w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-500";

export function Tarjeta({
  titulo,
  children,
  acciones,
}: {
  titulo?: string;
  children: React.ReactNode;
  acciones?: React.ReactNode;
}) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      {(titulo || acciones) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          {titulo && <h2 className="text-base font-semibold">{titulo}</h2>}
          {acciones}
        </div>
      )}
      {children}
    </section>
  );
}

const coloresEstado: Record<EstadoOrden, string> = {
  agendada: "bg-slate-100 text-slate-700",
  recibida: "bg-sky-100 text-sky-800",
  pendiente_asignacion: "bg-amber-100 text-amber-800",
  asignada: "bg-indigo-100 text-indigo-800",
  en_proceso: "bg-blue-100 text-blue-800",
  en_revision: "bg-orange-100 text-orange-800",
  verificada: "bg-emerald-100 text-emerald-800",
  entregada: "bg-slate-200 text-slate-600",
};

export function InsigniaEstado({ estado }: { estado: EstadoOrden }) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${coloresEstado[estado]}`}
    >
      {NOMBRE_ESTADO[estado]}
    </span>
  );
}

export function Aviso({ tipo, children }: { tipo: "error" | "info"; children: React.ReactNode }) {
  const estilo =
    tipo === "error"
      ? "border-red-200 bg-red-50 text-red-700"
      : "border-sky-200 bg-sky-50 text-sky-800";
  return <p className={`rounded-md border px-3 py-2 text-sm ${estilo}`}>{children}</p>;
}

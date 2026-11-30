"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  Car,
  ChartColumn,
  ClipboardList,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Receipt,
  ShieldCheck,
  UserCog,
  UsersRound,
  X,
} from "lucide-react";
import { useDatos, usuarioActual } from "@/lib/datos/almacen";
import { type Permiso, puede } from "@/lib/dominio/permisos";
import { NOMBRE_ROL } from "@/lib/dominio/usuarios";
import { salir } from "@/app/login/acciones";
import Marca from "./Marca";
import SelectorUsuario from "./SelectorUsuario";

// Secciones del menú. Las que tienen permiso solo se muestran a los roles que lo tienen (Tabla 19).
const secciones: {
  href: string;
  texto: string;
  icono: typeof LayoutDashboard;
  permiso?: Permiso;
}[] = [
  { href: "/panel", texto: "Resumen", icono: LayoutDashboard, permiso: "panel.ver" },
  { href: "/panel/ordenes", texto: "Órdenes", icono: ClipboardList },
  { href: "/panel/bandeja", texto: "Bandeja", icono: Inbox },
  { href: "/panel/agenda", texto: "Agenda", icono: CalendarDays },
  { href: "/panel/clientes", texto: "Clientes", icono: UsersRound },
  { href: "/panel/vehiculos", texto: "Vehículos", icono: Car },
  { href: "/panel/insumos", texto: "Insumos", icono: Package },
  { href: "/panel/gastos", texto: "Gastos", icono: Receipt, permiso: "gastos.ver" },
  { href: "/panel/balance", texto: "Balance", icono: ChartColumn, permiso: "gastos.ver" },
  { href: "/panel/usuarios", texto: "Usuarios", icono: UserCog, permiso: "usuarios.gestionar" },
];

// Lista de secciones. Es la única parte del menú que lee la dirección actual, por eso va dentro de Suspense.
function Secciones({ cerrar, conRuta }: { cerrar?: () => void; conRuta: boolean }) {
  const datos = useDatos();
  const { ordenes } = datos;
  const rol = usuarioActual(datos).rol;
  const esperando = ordenes.filter((o) => o.estado === "pendiente_asignacion").length;
  const abiertas = ordenes.filter((o) => o.estado !== "entregada").length;
  return (
    <nav className="mt-10 flex flex-col gap-1.5" aria-label="Navegación principal">
      {secciones
        .filter((s) => !s.permiso || puede(rol, s.permiso))
        .map(({ href, texto, icono: Icono }) => (
          <EnlaceSeccion
            key={href}
            href={href}
            texto={texto}
            Icono={Icono}
            cerrar={cerrar}
            conRuta={conRuta}
            contador={
              href === "/panel/ordenes" ? abiertas : href === "/panel/bandeja" ? esperando : 0
            }
          />
        ))}
    </nav>
  );
}

function RutaActiva({
  href,
  children,
}: {
  href: string;
  children: (activa: boolean) => React.ReactNode;
}) {
  const ruta = usePathname();
  const activa = href === "/panel" ? ruta === "/panel" : ruta.startsWith(href);
  return <>{children(activa)}</>;
}

function EnlaceSeccion({
  href,
  texto,
  Icono,
  cerrar,
  contador,
  conRuta,
}: {
  href: string;
  texto: string;
  Icono: (typeof secciones)[number]["icono"];
  cerrar?: () => void;
  contador: number;
  conRuta: boolean;
}) {
  const enlace = (activa: boolean) => (
    <Link
      href={href}
      onClick={cerrar}
      className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium ${
        activa
          ? "bg-primary text-primary-foreground"
          : "text-muted-foreground hover:bg-muted hover:text-foreground"
      }`}
    >
      <Icono className="size-[18px]" />
      {texto}
      {contador > 0 && (
        <span
          className={`ml-auto rounded-full px-2 py-0.5 text-[10px] font-bold ${
            activa ? "bg-primary-foreground/20" : "bg-primary/10 text-primary"
          }`}
        >
          {contador}
        </span>
      )}
    </Link>
  );
  return conRuta ? <RutaActiva href={href}>{enlace}</RutaActiva> : enlace(false);
}

function MenuLateral({ cerrar }: { cerrar?: () => void }) {
  return (
    <aside className="flex h-full w-72 flex-col border-r border-border bg-card px-5 py-5">
      <div className="flex items-center gap-3 px-2">
        <Marca etiqueta="Gestión" />
        {cerrar && (
          <button
            onClick={cerrar}
            aria-label="Cerrar menú"
            className="ml-auto rounded-lg p-2 text-muted-foreground md:hidden"
          >
            <X className="size-5" />
          </button>
        )}
      </div>
      <Suspense fallback={<Secciones cerrar={cerrar} conRuta={false} />}>
        <Secciones cerrar={cerrar} conRuta />
      </Suspense>
      <form action={salir} className="mt-5">
        <button
          type="submit"
          className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <LogOut className="size-[18px]" />
          Cerrar sesión
        </button>
      </form>
      <div className="mt-auto rounded-2xl bg-primary p-4 text-primary-foreground">
        <ShieldCheck className="mb-3 size-4" />
        <p className="text-sm font-semibold">Tu taller, más ordenado</p>
        <p className="mt-1 text-xs leading-5 text-primary-foreground/70">
          Cada orden con su responsable, de la recepción a la entrega.
        </p>
      </div>
    </aside>
  );
}

function iniciales(nombre: string) {
  return nombre
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

// Estructura de todas las pantallas del panel: menú a la izquierda y encabezado arriba.
// `usuario` es el correo de la sesión, que se lee en el servidor.
export default function EstructuraPanel({
  usuario,
  children,
}: {
  usuario: React.ReactNode;
  children: React.ReactNode;
}) {
  const [menuAbierto, setMenuAbierto] = useState(false);
  const datos = useDatos();
  const actual = usuarioActual(datos);

  return (
    <div className="min-h-screen bg-background text-foreground print:min-h-0 print:bg-white">
      <div className="fixed inset-y-0 left-0 z-40 hidden md:block print:hidden">
        <MenuLateral />
      </div>
      {menuAbierto && (
        <div className="fixed inset-0 z-40 bg-background/80 md:hidden">
          <MenuLateral cerrar={() => setMenuAbierto(false)} />
        </div>
      )}
      <div className="min-w-0 flex-1 md:pl-72 print:pl-0">
        <header className="sticky top-0 z-30 flex print:hidden h-16 items-center gap-3 border-b border-border bg-background/90 px-5 backdrop-blur md:px-8">
          <button
            onClick={() => setMenuAbierto(true)}
            aria-label="Abrir menú"
            className="rounded-lg p-2 text-muted-foreground md:hidden"
          >
            <Menu className="size-5" />
          </button>
          <span className="hidden rounded-full bg-warning/15 px-2.5 py-1 text-xs font-semibold text-warning lg:inline">
            Modo de demostración · los datos quedan en este navegador
          </span>
          <div className="ml-auto flex items-center gap-3">
            <SelectorUsuario />
            <span className="hidden text-sm text-muted-foreground xl:inline">{usuario}</span>
            <span
              title={`${actual.nombre} · ${NOMBRE_ROL[actual.rol]}`}
              className="flex size-9 items-center justify-center rounded-full bg-accent text-xs font-bold text-accent-foreground"
            >
              {iniciales(actual.nombre)}
            </span>
          </div>
        </header>
        <main className="mx-auto max-w-7xl p-5 md:p-8 print:max-w-none print:p-0">{children}</main>
      </div>
    </div>
  );
}

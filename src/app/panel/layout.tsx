import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { obtenerCorreoSesion } from "@/lib/sesion";
import { salir } from "../login/acciones";

// Lee la sesión. Va dentro de Suspense porque depende de las cookies de cada pedido.
async function UsuarioConectado() {
  const correo = await obtenerCorreoSesion();
  // El proxy ya redirige, pero lo vuelvo a controlar acá por las dudas
  if (!correo) {
    redirect("/login");
  }
  return <span className="text-sm text-slate-500">{correo}</span>;
}

const enlaces = [
  { href: "/panel", texto: "Inicio" },
  { href: "/panel/ordenes", texto: "Órdenes" },
  { href: "/panel/bandeja", texto: "Bandeja" },
  { href: "/panel/clientes", texto: "Clientes" },
  { href: "/panel/vehiculos", texto: "Vehículos" },
];

export default function LayoutPanel({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <Link href="/panel" className="text-lg font-semibold">
            Autocontrol
          </Link>
          <nav className="flex flex-wrap gap-4 text-sm">
            {enlaces.map((enlace) => (
              <Link
                key={enlace.href}
                href={enlace.href}
                className="text-slate-600 hover:text-slate-900"
              >
                {enlace.texto}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-3">
            <Suspense fallback={<span className="text-sm text-slate-400">...</span>}>
              <UsuarioConectado />
            </Suspense>
            <form action={salir}>
              <button
                type="submit"
                className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm hover:bg-slate-50"
              >
                Salir
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">{children}</main>
    </div>
  );
}

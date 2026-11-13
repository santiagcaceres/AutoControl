import { Suspense } from "react";
import { redirect } from "next/navigation";
import { crearClienteServidor } from "@/lib/supabase/servidor";
import { salir } from "../login/acciones";

export const metadata = {
  title: "Panel | Autocontrol",
};

// Lee la sesión del usuario. Va aparte para poder envolverlo en Suspense,
// porque depende de las cookies de cada pedido.
async function DatosDeSesion() {
  const supabase = await crearClienteServidor();
  const { data } = supabase ? await supabase.auth.getUser() : { data: null };

  // El proxy ya redirige, pero lo vuelvo a controlar acá por las dudas
  if (!data?.user) {
    redirect("/login");
  }

  return (
    <p className="mt-4 text-sm text-slate-600">
      Sesión iniciada como {data.user.email}
    </p>
  );
}

export default function PaginaPanel() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Panel</h1>
        <form action={salir}>
          <button
            type="submit"
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm hover:bg-slate-50"
          >
            Salir
          </button>
        </form>
      </div>

      <Suspense fallback={<p className="mt-4 text-sm text-slate-400">Cargando...</p>}>
        <DatosDeSesion />
      </Suspense>

      <p className="mt-2 text-sm text-slate-500">
        Acá van a ir las órdenes de trabajo, los clientes y los vehículos.
      </p>
    </main>
  );
}

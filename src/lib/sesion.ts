import { cookies } from "next/headers";
import { crearClienteServidor } from "@/lib/supabase/servidor";
import { COOKIE_DEMO, leerSesionDemo } from "@/lib/demo/sesion";

// Devuelve el correo de quien inició sesión, venga de Supabase o del modo de demostración.
export async function obtenerCorreoSesion(): Promise<string | null> {
  const supabase = await crearClienteServidor();
  if (supabase) {
    const { data } = await supabase.auth.getUser();
    return data.user?.email ?? null;
  }
  const almacen = await cookies();
  return leerSesionDemo(almacen.get(COOKIE_DEMO)?.value);
}

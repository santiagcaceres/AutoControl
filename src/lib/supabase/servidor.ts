import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { obtenerConfiguracion } from "./configuracion";

// Cliente de Supabase para usar del lado del servidor (acciones y páginas).
export async function crearClienteServidor() {
  const configuracion = obtenerConfiguracion();
  if (!configuracion) {
    return null;
  }

  const almacenCookies = await cookies();

  return createServerClient(configuracion.url, configuracion.clave, {
    cookies: {
      getAll() {
        return almacenCookies.getAll();
      },
      setAll(cookiesParaGuardar) {
        try {
          cookiesParaGuardar.forEach(({ name, value, options }) =>
            almacenCookies.set(name, value, options)
          );
        } catch {
          // Si se llama desde un componente de servidor no se pueden escribir cookies.
          // No pasa nada, el proxy ya se encarga de refrescar la sesión.
        }
      },
    },
  });
}

import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { obtenerConfiguracion } from "@/lib/supabase/configuracion";

// Protege las rutas internas: sin sesión iniciada se vuelve al login.
export async function proxy(pedido: NextRequest) {
  const ruta = pedido.nextUrl.pathname;
  const irAlLogin = () => NextResponse.redirect(new URL("/login", pedido.url));

  const configuracion = obtenerConfiguracion();

  // Sin base de datos configurada no puede haber sesiones.
  if (!configuracion) {
    return ruta.startsWith("/panel") ? irAlLogin() : NextResponse.next();
  }

  let respuesta = NextResponse.next({ request: pedido });

  const supabase = createServerClient(configuracion.url, configuracion.clave, {
    cookies: {
      getAll() {
        return pedido.cookies.getAll();
      },
      setAll(cookiesParaGuardar) {
        cookiesParaGuardar.forEach(({ name, value }) =>
          pedido.cookies.set(name, value)
        );
        respuesta = NextResponse.next({ request: pedido });
        cookiesParaGuardar.forEach(({ name, value, options }) =>
          respuesta.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && ruta.startsWith("/panel")) {
    return irAlLogin();
  }

  if (user && ruta === "/login") {
    return NextResponse.redirect(new URL("/panel", pedido.url));
  }

  return respuesta;
}

export const config = {
  matcher: ["/panel/:path*", "/login"],
};

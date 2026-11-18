import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { obtenerConfiguracion } from "@/lib/supabase/configuracion";
import { COOKIE_DEMO, leerSesionDemo } from "@/lib/demo/sesion";

// Protege las rutas internas: sin sesión iniciada se vuelve al login.
export async function proxy(pedido: NextRequest) {
  const ruta = pedido.nextUrl.pathname;
  const irAlLogin = () => NextResponse.redirect(new URL("/login", pedido.url));

  const configuracion = obtenerConfiguracion();

  // Sin base de datos configurada solo vale la sesión del usuario de prueba
  if (!configuracion) {
    const correo = await leerSesionDemo(pedido.cookies.get(COOKIE_DEMO)?.value);
    if (!correo && ruta.startsWith("/panel")) {
      return irAlLogin();
    }
    if (correo && ruta === "/login") {
      return NextResponse.redirect(new URL("/panel", pedido.url));
    }
    return NextResponse.next();
  }

  let respuesta = NextResponse.next({ request: pedido });

  const supabase = createServerClient(configuracion.url, configuracion.clave, {
    cookies: {
      getAll() {
        return pedido.cookies.getAll();
      },
      setAll(cookiesParaGuardar) {
        cookiesParaGuardar.forEach(({ name, value }) => pedido.cookies.set(name, value));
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

"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { esquemaLogin } from "@/lib/validaciones/login";
import { crearClienteServidor } from "@/lib/supabase/servidor";
import { COOKIE_DEMO, credencialesDemo, crearValorCookie } from "@/lib/demo/sesion";

export type ResultadoLogin = {
  error?: string;
};

const MENSAJE_INCORRECTO = "Correo o contraseña incorrectos";

export async function ingresar(datos: {
  correo: string;
  contrasena: string;
}): Promise<ResultadoLogin> {
  // Vuelvo a validar en el servidor, no alcanza con lo que se validó en el navegador
  const resultado = esquemaLogin.safeParse(datos);
  if (!resultado.success) {
    return { error: "Los datos ingresados no son válidos" };
  }

  const supabase = await crearClienteServidor();

  if (!supabase) {
    // Sin base de datos: solo se puede entrar con el usuario de prueba
    const demo = credencialesDemo();
    if (!demo) {
      return { error: "El servicio de ingreso todavía no está disponible" };
    }
    const coincide =
      resultado.data.correo.toLowerCase() === demo.correo &&
      resultado.data.contrasena === demo.contrasena;
    if (!coincide) {
      return { error: MENSAJE_INCORRECTO };
    }
    const almacen = await cookies();
    almacen.set(COOKIE_DEMO, await crearValorCookie(demo.correo, demo.secreto), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 8,
    });
    redirect("/panel");
  }

  const { error } = await supabase.auth.signInWithPassword({
    email: resultado.data.correo,
    password: resultado.data.contrasena,
  });

  if (error) {
    // El mensaje es el mismo para correo o contraseña incorrectos, así no se
    // revela cuál de los dos datos falló (criterio de aceptación de H1).
    return { error: MENSAJE_INCORRECTO };
  }

  // TODO: contar los intentos fallidos y bloquear 15 minutos a los 5 seguidos (RF1)

  redirect("/panel");
}

export async function salir() {
  const supabase = await crearClienteServidor();
  if (supabase) {
    await supabase.auth.signOut();
  }
  const almacen = await cookies();
  almacen.delete(COOKIE_DEMO);
  redirect("/login");
}

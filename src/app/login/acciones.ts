"use server";

import { redirect } from "next/navigation";
import { esquemaLogin } from "@/lib/validaciones/login";
import { crearClienteServidor } from "@/lib/supabase/servidor";

export type ResultadoLogin = {
  error?: string;
};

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
    return { error: "El servicio de ingreso todavía no está disponible" };
  }

  const { error } = await supabase.auth.signInWithPassword({
    email: resultado.data.correo,
    password: resultado.data.contrasena,
  });

  if (error) {
    // El mensaje es el mismo para correo o contraseña incorrectos, así no se
    // revela cuál de los dos datos falló (criterio de aceptación de H1).
    return { error: "Correo o contraseña incorrectos" };
  }

  // TODO: contar los intentos fallidos y bloquear 15 minutos a los 5 seguidos (RF1)

  redirect("/panel");
}

export async function salir() {
  const supabase = await crearClienteServidor();
  if (supabase) {
    await supabase.auth.signOut();
  }
  redirect("/login");
}

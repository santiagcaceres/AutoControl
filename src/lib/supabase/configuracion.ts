// Datos de conexión con Supabase. Salen de las variables de entorno.
export function obtenerConfiguracion() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const clave = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !clave) {
    return null;
  }
  return { url, clave };
}

// Mientras la base de datos no esté configurada la aplicación igual compila y se despliega,
// solo que el ingreso avisa que todavía no está disponible.
export function supabaseConfigurado() {
  return obtenerConfiguracion() !== null;
}

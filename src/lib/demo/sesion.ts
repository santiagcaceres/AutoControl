// Modo de demostración: mientras la base de datos está en espera, se puede ingresar con
// un usuario de prueba. Las credenciales y el secreto salen de variables de entorno, así
// no quedan escritos en el repositorio. Cuando se conecte Supabase este modo deja de usarse.

export const COOKIE_DEMO = "sesion_demo";

type CredencialesDemo = { correo: string; contrasena: string; secreto: string };

export function credencialesDemo(): CredencialesDemo | null {
  const correo = process.env.DEMO_CORREO;
  const contrasena = process.env.DEMO_CONTRASENA;
  const secreto = process.env.SESION_SECRETO;
  if (!correo || !contrasena || !secreto) {
    return null;
  }
  return { correo: correo.toLowerCase(), contrasena, secreto };
}

// Firma el correo con HMAC-SHA256 para que la cookie no se pueda fabricar a mano.
async function firmar(texto: string, secreto: string) {
  const codificador = new TextEncoder();
  const clave = await crypto.subtle.importKey(
    "raw",
    codificador.encode(secreto),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const firma = await crypto.subtle.sign("HMAC", clave, codificador.encode(texto));
  return Array.from(new Uint8Array(firma))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function crearValorCookie(correo: string, secreto: string) {
  return `${correo}.${await firmar(correo, secreto)}`;
}

// Devuelve el correo de la sesión si la cookie es válida, o null si no lo es.
export async function leerSesionDemo(valor: string | undefined) {
  const credenciales = credencialesDemo();
  if (!valor || !credenciales) {
    return null;
  }
  const corte = valor.lastIndexOf(".");
  if (corte < 0) {
    return null;
  }
  const correo = valor.slice(0, corte);
  const firma = valor.slice(corte + 1);
  const esperada = await firmar(correo, credenciales.secreto);
  if (firma !== esperada || correo !== credenciales.correo) {
    return null;
  }
  return correo;
}

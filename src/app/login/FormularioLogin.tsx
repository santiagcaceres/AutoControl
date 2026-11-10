"use client";

import { useState } from "react";
import { esquemaLogin } from "@/lib/validaciones/login";

type Errores = {
  correo?: string;
  contrasena?: string;
};

export default function FormularioLogin() {
  const [correo, setCorreo] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [errores, setErrores] = useState<Errores>({});
  const [mensaje, setMensaje] = useState("");

  function manejarEnvio(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setMensaje("");

    // Valido los datos antes de mandar nada
    const resultado = esquemaLogin.safeParse({ correo, contrasena });

    if (!resultado.success) {
      const nuevosErrores: Errores = {};
      for (const problema of resultado.error.issues) {
        const campo = problema.path[0] as keyof Errores;
        // me quedo con el primer error de cada campo
        if (!nuevosErrores[campo]) {
          nuevosErrores[campo] = problema.message;
        }
      }
      setErrores(nuevosErrores);
      return;
    }

    setErrores({});

    // TODO: conectar con Supabase Auth (signInWithPassword).
    // Falta también: bloqueo a los 5 intentos fallidos y redirigir al panel.
    setMensaje("Los datos son válidos, pero el ingreso todavía no está conectado.");
  }

  return (
    <form onSubmit={manejarEnvio} noValidate className="mt-6 space-y-4">
      <div>
        <label htmlFor="correo" className="block text-sm font-medium">
          Correo electrónico
        </label>
        <input
          id="correo"
          type="email"
          autoComplete="email"
          value={correo}
          onChange={(e) => setCorreo(e.target.value)}
          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
        />
        {errores.correo && (
          <p className="mt-1 text-sm text-red-600">{errores.correo}</p>
        )}
      </div>

      <div>
        <label htmlFor="contrasena" className="block text-sm font-medium">
          Contraseña
        </label>
        <input
          id="contrasena"
          type="password"
          autoComplete="current-password"
          value={contrasena}
          onChange={(e) => setContrasena(e.target.value)}
          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
        />
        {errores.contrasena && (
          <p className="mt-1 text-sm text-red-600">{errores.contrasena}</p>
        )}
      </div>

      <button
        type="submit"
        className="w-full rounded-md bg-[#12263f] px-3 py-2 text-sm font-medium text-white hover:opacity-90"
      >
        Ingresar
      </button>

      {mensaje && <p className="text-sm text-slate-600">{mensaje}</p>}
    </form>
  );
}

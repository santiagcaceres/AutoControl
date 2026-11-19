"use client";

import { useState } from "react";
import { esquemaLogin } from "@/lib/validaciones/login";
import { ingresar } from "./acciones";
import { ArrowRight } from "lucide-react";
import { Boton, claseEntrada } from "@/components/ui";

type Errores = {
  correo?: string;
  contrasena?: string;
};

export default function FormularioLogin() {
  const [correo, setCorreo] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [errores, setErrores] = useState<Errores>({});
  const [mensaje, setMensaje] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function manejarEnvio(evento: React.FormEvent<HTMLFormElement>) {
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

    setEnviando(true);
    const respuesta = await ingresar({ correo, contrasena });
    setEnviando(false);

    // Si salió bien la acción redirige al panel y no llega hasta acá
    if (respuesta?.error) {
      setMensaje(respuesta.error);
    }
  }

  return (
    <form onSubmit={manejarEnvio} noValidate className="mt-7 flex flex-col gap-4">
      <label htmlFor="correo" className="flex flex-col gap-2 text-sm font-medium text-foreground">
        Correo electrónico
        <input
          id="correo"
          type="email"
          autoComplete="email"
          placeholder="tu@taller.com"
          value={correo}
          onChange={(e) => setCorreo(e.target.value)}
          className={claseEntrada + " font-normal"}
        />
        {errores.correo && (
          <span className="text-sm font-normal text-destructive">{errores.correo}</span>
        )}
      </label>

      <label
        htmlFor="contrasena"
        className="flex flex-col gap-2 text-sm font-medium text-foreground"
      >
        Contraseña
        <input
          id="contrasena"
          type="password"
          autoComplete="current-password"
          placeholder="Tu contraseña"
          value={contrasena}
          onChange={(e) => setContrasena(e.target.value)}
          className={claseEntrada + " font-normal"}
        />
        {errores.contrasena && (
          <span className="text-sm font-normal text-destructive">{errores.contrasena}</span>
        )}
      </label>

      {mensaje && (
        <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
          {mensaje}
        </p>
      )}

      <Boton type="submit" tamano="grande" disabled={enviando} className="mt-2 w-full">
        {enviando ? "Ingresando..." : "Ingresar"}
        {!enviando && <ArrowRight />}
      </Boton>
    </form>
  );
}

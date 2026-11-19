import Link from "next/link";
import Marca from "@/components/Marca";
import { credencialesDemo } from "@/lib/demo/sesion";
import FormularioLogin from "./FormularioLogin";

export const metadata = {
  title: "Ingresar | Autocontrol",
};

export default function PaginaLogin() {
  // En el modo de demostración se muestran los datos del usuario de prueba
  const demo = credencialesDemo();

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-5 py-10">
      <div className="w-full max-w-md">
        <Link
          href="/"
          className="mb-8 inline-block text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          ← Volver al inicio
        </Link>
        <div className="rounded-3xl border border-border bg-card p-6 shadow-xl shadow-primary/5 sm:p-8">
          <Marca />
          <div className="mt-8">
            <p className="text-xs font-semibold tracking-[0.18em] text-primary uppercase">
              Acceso privado
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground">
              Ingresá a tu cuenta
            </h1>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Usá el correo y la contraseña de tu taller.
            </p>
          </div>

          <FormularioLogin />

          {demo && (
            <div className="mt-7 rounded-2xl bg-muted p-4">
              <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Usuario de prueba
              </p>
              <div className="mt-3 flex items-center justify-between gap-3 text-sm">
                <div>
                  <p>
                    <b>Correo:</b> {demo.correo}
                  </p>
                  <p>
                    <b>Contraseña:</b> {demo.contrasena}
                  </p>
                </div>
                <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                  Demo
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

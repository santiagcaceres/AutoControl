import { Suspense } from "react";
import { redirect } from "next/navigation";
import { obtenerCorreoSesion } from "@/lib/sesion";
import EstructuraPanel from "@/components/EstructuraPanel";

// Lee la sesión. Va dentro de Suspense porque depende de las cookies de cada pedido.
async function UsuarioConectado() {
  const correo = await obtenerCorreoSesion();
  // El proxy ya redirige, pero lo vuelvo a controlar acá por las dudas
  if (!correo) {
    redirect("/login");
  }
  return <>{correo}</>;
}

export default function LayoutPanel({ children }: { children: React.ReactNode }) {
  return (
    <EstructuraPanel
      usuario={
        <Suspense fallback="...">
          <UsuarioConectado />
        </Suspense>
      }
    >
      {children}
    </EstructuraPanel>
  );
}

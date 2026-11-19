import { Suspense } from "react";
import FichaOrden from "./FichaOrden";

export const metadata = { title: "Orden de trabajo | Autocontrol" };

// La ficha lee el número de orden de la dirección, por eso va dentro de Suspense
export default function PaginaOrden() {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Cargando la orden...</p>}>
      <FichaOrden />
    </Suspense>
  );
}

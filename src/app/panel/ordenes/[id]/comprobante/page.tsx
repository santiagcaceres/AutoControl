import { Suspense } from "react";
import ComprobanteOrden from "./ComprobanteOrden";

export const metadata = { title: "Comprobante de la orden | Autocontrol" };

// Igual que la ficha, lee el número de orden de la dirección
export default function PaginaComprobante() {
  return (
    <Suspense
      fallback={<p className="text-sm text-muted-foreground">Cargando el comprobante...</p>}
    >
      <ComprobanteOrden />
    </Suspense>
  );
}

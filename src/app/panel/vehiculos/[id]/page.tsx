import { Suspense } from "react";
import FichaVehiculo from "./FichaVehiculo";

export const metadata = { title: "Ficha del vehículo | Autocontrol" };

// La ficha lee el vehículo de la dirección, por eso va dentro de Suspense
export default function PaginaVehiculo() {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Cargando el vehículo...</p>}>
      <FichaVehiculo />
    </Suspense>
  );
}

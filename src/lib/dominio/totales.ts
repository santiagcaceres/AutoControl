import type { LineaOrden } from "./tipos";

// Redondeo a dos decimales, para no arrastrar errores de los números con coma
export function redondear(valor: number) {
  return Math.round((valor + Number.EPSILON) * 100) / 100;
}

export function importeLinea(linea: LineaOrden) {
  if (linea.tipo === "mano_de_obra") {
    return redondear(linea.horas * linea.tarifaHora);
  }
  return redondear(linea.cantidad * linea.precioUnitario);
}

// Total de la orden separado en mano de obra y repuestos (RF10)
export function calcularTotales(lineas: LineaOrden[]) {
  let manoDeObra = 0;
  let repuestos = 0;
  for (const linea of lineas) {
    if (linea.tipo === "mano_de_obra") {
      manoDeObra += importeLinea(linea);
    } else {
      repuestos += importeLinea(linea);
    }
  }
  return {
    manoDeObra: redondear(manoDeObra),
    repuestos: redondear(repuestos),
    total: redondear(manoDeObra + repuestos),
  };
}

export function formatearPesos(valor: number) {
  return new Intl.NumberFormat("es-UY", { style: "currency", currency: "UYU" }).format(valor);
}

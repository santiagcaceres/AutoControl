"use client";

import { useState } from "react";
import { Banknote, ClipboardCheck, Package, Printer, Receipt, TrendingUp } from "lucide-react";
import { NOMBRE_CATEGORIA, calcularBalance } from "@/lib/dominio/balance";
import { formatearPesos } from "@/lib/dominio/totales";
import { puede } from "@/lib/dominio/permisos";
import { useDatos, usuarioActual } from "@/lib/datos/almacen";
import {
  Aviso,
  Boton,
  Campo,
  EncabezadoPagina,
  Tabla,
  Tarjeta,
  claseCelda,
  claseEntrada,
  fechaDeHoy,
  inicioDeMes,
  useEnNavegador,
} from "@/components/ui";

// Balance del período (RF16) con las definiciones de RN12 y RN16
export default function BalancePeriodo() {
  const datos = useDatos();
  const enNavegador = useEnNavegador();
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");

  if (!puede(usuarioActual(datos).rol, "gastos.ver")) {
    return <Aviso tipo="error">Tu rol no tiene acceso al balance del taller.</Aviso>;
  }
  if (!enNavegador) return null;

  // Por defecto, el mes en curso
  const inicio = desde || inicioDeMes();
  const fin = hasta || fechaDeHoy();
  const b = calcularBalance(datos, inicio, fin);

  const cifras = [
    {
      titulo: "Ingreso cobrado",
      detalle: "Cobros registrados en el período",
      valor: b.cobrado,
      icono: Banknote,
    },
    {
      titulo: "Total facturado",
      detalle: "Órdenes entregadas en el período",
      valor: b.facturado,
      icono: ClipboardCheck,
    },
    {
      titulo: "Gastos registrados",
      detalle: "Gastos con fecha en el período",
      valor: b.gastos,
      icono: Receipt,
    },
    {
      titulo: "Resultado",
      detalle: "Ingreso cobrado menos gastos",
      valor: b.resultado,
      icono: TrendingUp,
    },
  ];

  return (
    <div>
      <EncabezadoPagina
        antetitulo="Balance"
        titulo="Balance del período"
        descripcion="Cada cifra se informa por separado: lo cobrado, lo facturado, lo gastado y el resultado no se suman entre sí."
        accion={
          <Boton variante="secundario" onClick={() => window.print()}>
            <Printer />
            Imprimir informe
          </Boton>
        }
      />

      <Tarjeta className="mb-5">
        <div className="grid gap-4 sm:grid-cols-[1fr_1fr_2fr] sm:items-end">
          <Campo etiqueta="Desde">
            <input
              type="date"
              className={claseEntrada}
              value={inicio}
              onChange={(e) => setDesde(e.target.value)}
            />
          </Campo>
          <Campo etiqueta="Hasta">
            <input
              type="date"
              className={claseEntrada}
              value={fin}
              onChange={(e) => setHasta(e.target.value)}
            />
          </Campo>
          <p className="text-sm text-muted-foreground">
            Los cobros cuentan en la fecha en que se registran (criterio de caja), y las anulaciones
            restan.
          </p>
        </div>
      </Tarjeta>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cifras.map(({ titulo, detalle, valor, icono: Icono }) => (
          <div key={titulo} className="rounded-2xl border border-border bg-card p-5">
            <Icono className="size-5 text-primary" />
            <p className="mt-4 text-sm text-muted-foreground">{titulo}</p>
            <p
              className={`mt-1 text-2xl font-semibold ${titulo === "Resultado" && valor < 0 ? "text-destructive" : ""}`}
            >
              {formatearPesos(valor)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">{detalle}</p>
          </div>
        ))}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Tarjeta titulo="Consumo de insumos">
          <p className="mb-4 text-sm text-muted-foreground">
            Repuestos usados en las órdenes del período, a su precio en cada orden. Se informa como
            consumo y no se resta como gasto, porque el gasto se registra al comprar.
          </p>
          {b.consumoPorInsumo.length === 0 ? (
            <div className="flex flex-col items-center py-6 text-center text-sm text-muted-foreground">
              <Package className="mb-3 size-7 text-primary/40" />
              Sin consumo en el período.
            </div>
          ) : (
            <Tabla encabezados={["Repuesto", "Cantidad", "Importe"]}>
              {b.consumoPorInsumo.map((c) => (
                <tr key={c.descripcion}>
                  <td className={claseCelda}>{c.descripcion}</td>
                  <td className={claseCelda}>{c.cantidad}</td>
                  <td className={`${claseCelda} text-right font-semibold`}>
                    {formatearPesos(c.importe)}
                  </td>
                </tr>
              ))}
              <tr>
                <td className={`${claseCelda} font-semibold`} colSpan={2}>
                  Total consumido
                </td>
                <td className={`${claseCelda} text-right font-semibold text-primary`}>
                  {formatearPesos(b.consumo)}
                </td>
              </tr>
            </Tabla>
          )}
        </Tarjeta>

        <Tarjeta titulo="Gastos por categoría">
          {b.gastosPorCategoria.length === 0 ? (
            <p className="text-sm text-muted-foreground">Sin gastos en el período.</p>
          ) : (
            <ul className="space-y-3">
              {b.gastosPorCategoria.map((g) => (
                <li key={g.categoria}>
                  <div className="flex justify-between text-sm">
                    <span>{NOMBRE_CATEGORIA[g.categoria]}</span>
                    <span className="font-semibold">{formatearPesos(g.importe)}</span>
                  </div>
                  <div className="mt-1.5 h-2 rounded-full bg-muted">
                    <div
                      className="h-2 rounded-full bg-primary"
                      style={{ width: `${Math.max(4, (g.importe / b.gastos) * 100)}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Tarjeta>
      </div>
    </div>
  );
}

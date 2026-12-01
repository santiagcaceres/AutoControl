"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Printer } from "lucide-react";
import { NOMBRE_ESTADO } from "@/lib/dominio/estados";
import { calcularTotales, formatearPesos, importeLinea } from "@/lib/dominio/totales";
import { NOMBRE_MEDIO, cobrosDeOrden, saldoPendiente, totalCobrado } from "@/lib/dominio/cobros";
import { fechaEntrega } from "@/lib/dominio/balance";
import { nombreUsuario, useDatos } from "@/lib/datos/almacen";
import { Boton, formatearFecha } from "@/components/ui";
import Marca from "@/components/Marca";

const claseTh = "border-b-2 border-foreground/80 py-2 text-left text-xs font-semibold uppercase";
const claseTd = "border-b border-border py-2 align-top";

// Comprobante interno de la orden (RF22): lo que se hizo, lo que se cobró y lo que queda por
// pagar. No es una factura: la facturación electrónica queda fuera del alcance.
export default function ComprobanteOrden() {
  const { id } = useParams<{ id: string }>();
  const datos = useDatos();
  const orden = datos.ordenes.find((o) => o.id === id);

  if (!orden) {
    return (
      <p className="text-muted-foreground">
        No se encontró la orden.{" "}
        <Link href="/panel/ordenes" className="font-medium text-primary hover:underline">
          Volver a las órdenes
        </Link>
      </p>
    );
  }

  const vehiculo = datos.vehiculos.find((v) => v.id === orden.vehiculoId);
  const cliente = datos.clientes.find((c) => c.id === vehiculo?.clienteId);
  const totales = calcularTotales(orden.lineas);
  const cobros = cobrosDeOrden(datos.cobros, orden.id);
  const cobrado = totalCobrado(datos.cobros, orden.id);
  const saldo = saldoPendiente(orden, datos.cobros);
  const entregada = fechaEntrega(orden);
  const titulo = orden.estado === "entregada" ? "Comprobante de entrega" : "Detalle de la orden";

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href={`/panel/ordenes/${orden.id}`}
          className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Volver a la orden
        </Link>
        <Boton onClick={() => window.print()}>
          <Printer />
          Imprimir
        </Boton>
      </div>

      <article className="rounded-2xl border border-border bg-white p-8 text-sm text-foreground shadow-sm print:rounded-none print:border-0 print:p-0 print:shadow-none">
        <header className="flex flex-wrap items-start justify-between gap-6 border-b-2 border-primary pb-5">
          <div>
            <Marca etiqueta="Taller de prueba" />
            <p className="mt-2 text-xs text-muted-foreground">Modo de demostración</p>
          </div>
          <div className="text-right">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">{titulo}</p>
            <p className="text-2xl font-bold">Orden #{orden.numero}</p>
            <p className="text-xs text-muted-foreground">
              Abierta el {formatearFecha(orden.creadaEn.slice(0, 10))}
              {entregada && <> · Entregada el {formatearFecha(entregada)}</>}
            </p>
            {orden.estado !== "entregada" && (
              <p className="mt-1 text-xs font-semibold">Estado: {NOMBRE_ESTADO[orden.estado]}</p>
            )}
          </div>
        </header>

        <section className="grid gap-6 py-5 sm:grid-cols-2">
          <div>
            <h2 className="mb-1 text-xs font-semibold uppercase text-muted-foreground">Cliente</h2>
            <p className="font-semibold">{cliente?.nombre ?? "—"}</p>
            {cliente && (
              <p className="text-muted-foreground">
                Documento {cliente.documento} · Tel. {cliente.telefono}
                <br />
                {cliente.correo}
              </p>
            )}
          </div>
          <div>
            <h2 className="mb-1 text-xs font-semibold uppercase text-muted-foreground">Vehículo</h2>
            <p className="font-semibold">
              <span className="font-mono">{vehiculo?.matricula}</span> · {vehiculo?.marca}{" "}
              {vehiculo?.modelo} {vehiculo?.anio}
            </p>
            {vehiculo && (
              <p className="text-muted-foreground">
                {(orden.kilometrajeIngreso ?? vehiculo.kilometraje).toLocaleString("es-UY")} km
                {orden.kilometrajeIngreso != null && " al ingresar"}
              </p>
            )}
          </div>
          <div className="sm:col-span-2">
            <h2 className="mb-1 text-xs font-semibold uppercase text-muted-foreground">
              Pedido del cliente
            </h2>
            <p>{orden.pedidoCliente}</p>
            <p className="mt-1 text-muted-foreground">
              Mecánico responsable: {nombreUsuario(datos, orden.mecanicoId)}
              {orden.verificadaPor && <> · Verificó: {nombreUsuario(datos, orden.verificadaPor)}</>}
            </p>
          </div>
        </section>

        <table className="w-full">
          <thead>
            <tr>
              <th className={claseTh}>Detalle</th>
              <th className={`${claseTh} text-right`}>Cantidad</th>
              <th className={`${claseTh} text-right`}>Precio</th>
              <th className={`${claseTh} text-right`}>Importe</th>
            </tr>
          </thead>
          <tbody>
            {orden.lineas.length === 0 && (
              <tr>
                <td colSpan={4} className={`${claseTd} text-muted-foreground`}>
                  Todavía no se cargaron trabajos ni repuestos.
                </td>
              </tr>
            )}
            {orden.lineas.map((l) => (
              <tr key={l.id}>
                <td className={claseTd}>
                  {l.descripcion}
                  <span className="block text-xs text-muted-foreground">
                    {l.tipo === "mano_de_obra" ? "Mano de obra" : "Repuesto"}
                  </span>
                </td>
                <td className={`${claseTd} text-right`}>
                  {l.tipo === "mano_de_obra" ? `${l.horas} h` : l.cantidad}
                </td>
                <td className={`${claseTd} text-right`}>
                  {formatearPesos(l.tipo === "mano_de_obra" ? l.tarifaHora : l.precioUnitario)}
                </td>
                <td className={`${claseTd} text-right font-medium`}>
                  {formatearPesos(importeLinea(l))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-5 flex flex-wrap justify-between gap-6">
          <div className="min-w-[220px] flex-1">
            {cobros.length > 0 && (
              <>
                <h2 className="mb-1 text-xs font-semibold uppercase text-muted-foreground">
                  Pagos
                </h2>
                <ul className="space-y-0.5">
                  {cobros.map((c) => (
                    <li key={c.id} className="flex justify-between gap-4">
                      <span>
                        {formatearFecha(c.fecha)} · {NOMBRE_MEDIO[c.medio]}
                        {c.importe < 0 && " (anulación)"}
                      </span>
                      <span>{formatearPesos(c.importe)}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
          <dl className="w-64 space-y-1">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Mano de obra</dt>
              <dd>{formatearPesos(totales.manoDeObra)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Repuestos</dt>
              <dd>{formatearPesos(totales.repuestos)}</dd>
            </div>
            <div className="flex justify-between border-t-2 border-foreground/80 pt-1 text-base font-bold">
              <dt>Total</dt>
              <dd>{formatearPesos(totales.total)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Pagado</dt>
              <dd>{formatearPesos(cobrado)}</dd>
            </div>
            <div className="flex justify-between font-semibold">
              <dt>Saldo</dt>
              <dd>{saldo > 0 ? formatearPesos(saldo) : "Cancelado"}</dd>
            </div>
          </dl>
        </div>

        {orden.estado === "entregada" && (
          <div className="mt-14 grid grid-cols-2 gap-10 text-center text-xs text-muted-foreground">
            <p className="border-t border-foreground/60 pt-2">Firma del cliente</p>
            <p className="border-t border-foreground/60 pt-2">Aclaración</p>
          </div>
        )}

        <footer className="mt-10 border-t border-border pt-3 text-center text-xs text-muted-foreground">
          Documento interno del taller. No es un comprobante fiscal.
        </footer>
      </article>
    </div>
  );
}

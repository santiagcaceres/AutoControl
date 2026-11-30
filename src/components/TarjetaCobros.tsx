"use client";

import { useState } from "react";
import { Ban, Banknote } from "lucide-react";
import type { MedioPago, OrdenTrabajo } from "@/lib/dominio/tipos";
import {
  NOMBRE_MEDIO,
  cobrosDeOrden,
  estaAnulado,
  saldoPendiente,
  totalCobrado,
} from "@/lib/dominio/cobros";
import { calcularTotales, formatearPesos } from "@/lib/dominio/totales";
import { puede } from "@/lib/dominio/permisos";
import {
  anularCobro,
  nombreUsuario,
  registrarCobro,
  useDatos,
  usuarioActual,
} from "@/lib/datos/almacen";
import { Aviso, Boton, Campo, Tabla, Tarjeta, claseCelda, claseEntrada } from "./ui";

const hoy = () => new Date().toISOString().slice(0, 10);

// Cobros de la orden y su saldo (RF14). El mecánico no la ve (RN23).
export default function TarjetaCobros({
  orden,
  notificar,
}: {
  orden: OrdenTrabajo;
  notificar: (t: string) => void;
}) {
  const datos = useDatos();
  const rol = usuarioActual(datos).rol;
  const cobros = cobrosDeOrden(datos.cobros, orden.id).sort((a, b) =>
    a.creadoEn.localeCompare(b.creadoEn)
  );
  const total = calcularTotales(orden.lineas).total;
  const saldo = saldoPendiente(orden, datos.cobros);
  const [fecha, setFecha] = useState("");
  const [importe, setImporte] = useState("");
  const [medio, setMedio] = useState<MedioPago>("efectivo");
  const [aAnular, setAAnular] = useState<string | null>(null);
  const [motivo, setMotivo] = useState("");
  const [error, setError] = useState("");

  if (!puede(rol, "cobros.ver")) return null;
  const sePuedeCobrar =
    (orden.estado === "verificada" || orden.estado === "entregada") && saldo > 0;

  function cobrar(evento: React.FormEvent) {
    evento.preventDefault();
    try {
      registrarCobro(orden.id, { fecha: fecha || hoy(), importe: Number(importe || saldo), medio });
      setImporte("");
      setError("");
      notificar("Cobro registrado");
    } catch (e) {
      setError((e as Error).message);
    }
  }

  function anular(id: string) {
    try {
      anularCobro(id, motivo);
      setAAnular(null);
      setMotivo("");
      setError("");
      notificar("Cobro anulado");
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <Tarjeta titulo="Cobros" className="mt-5">
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl bg-muted p-4">
          <p className="text-xs text-muted-foreground">Total de la orden</p>
          <p className="mt-1 text-lg font-semibold">{formatearPesos(total)}</p>
        </div>
        <div className="rounded-xl bg-muted p-4">
          <p className="text-xs text-muted-foreground">Cobrado</p>
          <p className="mt-1 text-lg font-semibold">
            {formatearPesos(totalCobrado(datos.cobros, orden.id))}
          </p>
        </div>
        <div
          className={`rounded-xl p-4 ${saldo === 0 && total > 0 ? "bg-success/10 text-success" : "bg-warning/15 text-warning"}`}
        >
          <p className="text-xs">Saldo pendiente</p>
          <p className="mt-1 text-lg font-semibold">
            {saldo === 0 && total > 0 ? "Cancelada" : formatearPesos(saldo)}
          </p>
        </div>
      </div>
      {error && (
        <div className="mb-4">
          <Aviso tipo="error">{error}</Aviso>
        </div>
      )}

      {cobros.length > 0 && (
        <Tabla encabezados={["Fecha", "Medio", "Registró", "Importe", ""]}>
          {cobros.map((c) => {
            const anulado = estaAnulado(c, datos.cobros);
            return (
              <tr key={c.id} className={anulado ? "text-muted-foreground line-through" : ""}>
                <td className={claseCelda}>
                  {new Date(c.fecha + "T12:00:00").toLocaleDateString("es-UY")}
                </td>
                <td className={claseCelda}>
                  {c.anulaA ? (
                    <span className="font-medium text-destructive no-underline">
                      Anulación · {c.motivo}
                    </span>
                  ) : (
                    NOMBRE_MEDIO[c.medio]
                  )}
                </td>
                <td className={claseCelda}>{nombreUsuario(datos, c.usuarioId)}</td>
                <td className={`${claseCelda} text-right font-semibold`}>
                  {formatearPesos(c.importe)}
                </td>
                <td className={`${claseCelda} text-right`}>
                  {!c.anulaA &&
                    !anulado &&
                    puede(rol, "cobros.anular") &&
                    (aAnular === c.id ? (
                      <span className="inline-flex items-center gap-2">
                        <input
                          aria-label="Motivo de la anulación"
                          placeholder="Motivo"
                          className={`${claseEntrada} h-8 w-40`}
                          value={motivo}
                          onChange={(e) => setMotivo(e.target.value)}
                        />
                        <Boton tamano="chico" variante="peligro" onClick={() => anular(c.id)}>
                          Anular
                        </Boton>
                      </span>
                    ) : (
                      <Boton tamano="chico" variante="fantasma" onClick={() => setAAnular(c.id)}>
                        <Ban />
                        Anular
                      </Boton>
                    ))}
                </td>
              </tr>
            );
          })}
        </Tabla>
      )}

      {sePuedeCobrar && puede(rol, "cobros.registrar") ? (
        <form
          onSubmit={cobrar}
          noValidate
          className="mt-5 grid gap-4 border-t border-border pt-5 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end"
        >
          <Campo etiqueta="Fecha">
            <input
              type="date"
              className={claseEntrada}
              value={fecha || hoy()}
              onChange={(e) => setFecha(e.target.value)}
            />
          </Campo>
          <Campo etiqueta="Importe">
            <input
              inputMode="decimal"
              placeholder={String(saldo)}
              className={claseEntrada}
              value={importe}
              onChange={(e) => setImporte(e.target.value)}
            />
          </Campo>
          <Campo etiqueta="Medio de pago">
            <select
              className={claseEntrada}
              value={medio}
              onChange={(e) => setMedio(e.target.value as MedioPago)}
            >
              {Object.entries(NOMBRE_MEDIO).map(([valor, nombre]) => (
                <option key={valor} value={valor}>
                  {nombre}
                </option>
              ))}
            </select>
          </Campo>
          <Boton type="submit" tamano="grande">
            <Banknote />
            Registrar cobro
          </Boton>
        </form>
      ) : (
        orden.estado !== "verificada" &&
        orden.estado !== "entregada" && (
          <p className="text-sm text-muted-foreground">La orden se cobra cuando está verificada.</p>
        )
      )}
    </Tarjeta>
  );
}

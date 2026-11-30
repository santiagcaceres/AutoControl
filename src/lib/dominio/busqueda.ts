import type { Cliente, EstadoOrden, OrdenTrabajo, Vehiculo } from "./tipos";

export type FiltroOrdenes = {
  texto: string;
  estado: EstadoOrden | "";
  // Fechas de apertura, como AAAA-MM-DD; vacías si no se filtra por fecha
  desde: string;
  hasta: string;
};

export const SIN_FILTRO: FiltroOrdenes = { texto: "", estado: "", desde: "", hasta: "" };

// Búsqueda y filtrado de órdenes (RF21). El texto se busca en el número de orden, la matrícula,
// el cliente, el pedido y los trabajos cargados, sin distinguir mayúsculas ni tildes.
export function filtrarOrdenes(
  ordenes: OrdenTrabajo[],
  filtro: FiltroOrdenes,
  vehiculos: Vehiculo[],
  clientes: Cliente[]
) {
  const normalizar = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const texto = normalizar(filtro.texto.trim());
  return ordenes
    .filter((o) => !filtro.estado || o.estado === filtro.estado)
    .filter((o) => {
      const fecha = o.creadaEn.slice(0, 10);
      return (!filtro.desde || fecha >= filtro.desde) && (!filtro.hasta || fecha <= filtro.hasta);
    })
    .filter((o) => {
      if (!texto) return true;
      const vehiculo = vehiculos.find((v) => v.id === o.vehiculoId);
      const cliente = clientes.find((c) => c.id === vehiculo?.clienteId);
      const campos = [
        String(o.numero),
        vehiculo?.matricula ?? "",
        cliente?.nombre ?? "",
        o.pedidoCliente,
        ...o.lineas.map((l) => l.descripcion),
      ];
      return campos.some((c) => normalizar(c).includes(texto));
    })
    .sort((a, b) => b.numero - a.numero);
}

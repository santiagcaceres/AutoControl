"use client";

import { useSyncExternalStore } from "react";
import type {
  Cliente,
  Cobro,
  EstadoOrden,
  Insumo,
  MedioPago,
  LineaOrden,
  OrdenTrabajo,
  Usuario,
  Vehiculo,
} from "@/lib/dominio/tipos";
import { admiteLineas, aplicarTransicion } from "@/lib/dominio/estados";
import { controlarAnulacion, controlarCobro } from "@/lib/dominio/cobros";
import { puede } from "@/lib/dominio/permisos";

// Almacenamiento del modo de demostración. Mientras la base de datos está en espera, los datos
// se guardan en el navegador de quien prueba (localStorage). Cada función de este archivo tiene
// su equivalente en las acciones del servidor que van a leer y escribir en Supabase.

export const TALLER_DEMO = "taller-demo";

export const USUARIOS: Usuario[] = [
  { id: "u-admin", nombre: "Usuario de prueba", rol: "administrador" },
  { id: "u-recepcion", nombre: "Laura Méndez", rol: "recepcionista" },
  { id: "u-juan", nombre: "Juan Pérez", rol: "mecanico" },
  { id: "u-diego", nombre: "Diego Silva", rol: "mecanico" },
];

export type Datos = {
  clientes: Cliente[];
  vehiculos: Vehiculo[];
  ordenes: OrdenTrabajo[];
  insumos: Insumo[];
  cobros: Cobro[];
  usuarioActualId: string;
};

const CLAVE = "autocontrol_demo_v1";
const VACIO: Datos = {
  clientes: [],
  vehiculos: [],
  ordenes: [],
  insumos: [],
  cobros: [],
  usuarioActualId: "u-admin",
};

let cache: Datos | null = null;
const suscriptores = new Set<() => void>();

function leer(): Datos {
  if (cache) return cache;
  try {
    const texto = window.localStorage.getItem(CLAVE);
    cache = texto ? { ...VACIO, ...JSON.parse(texto) } : VACIO;
  } catch {
    // Navegador sin almacenamiento disponible: se trabaja solo en memoria
    cache = VACIO;
  }
  return cache as Datos;
}

function guardar(nuevos: Datos) {
  cache = nuevos;
  try {
    window.localStorage.setItem(CLAVE, JSON.stringify(nuevos));
  } catch {
    // Si no se puede guardar, los datos duran hasta recargar la página
  }
  suscriptores.forEach((avisar) => avisar());
}

function suscribir(avisar: () => void) {
  suscriptores.add(avisar);
  return () => suscriptores.delete(avisar);
}

export function useDatos(): Datos {
  return useSyncExternalStore(suscribir, leer, () => VACIO);
}

export function usuarioActual(datos: Datos) {
  return USUARIOS.find((u) => u.id === datos.usuarioActualId) ?? USUARIOS[0];
}

export function nombreUsuario(id: string | null) {
  return USUARIOS.find((u) => u.id === id)?.nombre ?? "—";
}

const ahora = () => new Date().toISOString();
const nuevoId = () => crypto.randomUUID();

// ---------- Usuario con el que se está probando ----------
export function cambiarUsuarioActual(id: string) {
  guardar({ ...leer(), usuarioActualId: id });
}

// ---------- Clientes ----------
export function guardarCliente(datos: Omit<Cliente, "id" | "tallerId" | "creadoEn">, id?: string) {
  const actual = leer();
  const repetido = actual.clientes.find((c) => c.documento === datos.documento && c.id !== id);
  if (repetido) {
    throw new Error("Ya hay un cliente con ese documento");
  }
  if (id) {
    guardar({
      ...actual,
      clientes: actual.clientes.map((c) => (c.id === id ? { ...c, ...datos } : c)),
    });
    return;
  }
  const cliente: Cliente = { ...datos, id: nuevoId(), tallerId: TALLER_DEMO, creadoEn: ahora() };
  guardar({ ...actual, clientes: [...actual.clientes, cliente] });
}

export function eliminarCliente(id: string) {
  const actual = leer();
  if (actual.vehiculos.some((v) => v.clienteId === id)) {
    throw new Error("No se puede eliminar un cliente que tiene vehículos");
  }
  guardar({ ...actual, clientes: actual.clientes.filter((c) => c.id !== id) });
}

// ---------- Vehículos ----------
export function guardarVehiculo(
  datos: Omit<Vehiculo, "id" | "tallerId" | "creadoEn">,
  id?: string
) {
  const actual = leer();
  const repetido = actual.vehiculos.find((v) => v.matricula === datos.matricula && v.id !== id);
  if (repetido) {
    throw new Error("Ya hay un vehículo con esa matrícula");
  }
  if (id) {
    guardar({
      ...actual,
      vehiculos: actual.vehiculos.map((v) => (v.id === id ? { ...v, ...datos } : v)),
    });
    return;
  }
  const vehiculo: Vehiculo = { ...datos, id: nuevoId(), tallerId: TALLER_DEMO, creadoEn: ahora() };
  guardar({ ...actual, vehiculos: [...actual.vehiculos, vehiculo] });
}

export function eliminarVehiculo(id: string) {
  const actual = leer();
  if (actual.ordenes.some((o) => o.vehiculoId === id)) {
    throw new Error("No se puede eliminar un vehículo que tiene órdenes de trabajo");
  }
  guardar({ ...actual, vehiculos: actual.vehiculos.filter((v) => v.id !== id) });
}

// ---------- Catálogo de insumos ----------
export function guardarInsumo(datos: Omit<Insumo, "id" | "tallerId" | "creadoEn">, id?: string) {
  const actual = leer();
  // El código no se repite dentro del taller (RN13)
  const repetido = actual.insumos.find((i) => i.codigo === datos.codigo && i.id !== id);
  if (repetido) {
    throw new Error("Ya hay un insumo con ese código");
  }
  if (id) {
    guardar({
      ...actual,
      insumos: actual.insumos.map((i) => (i.id === id ? { ...i, ...datos } : i)),
    });
    return;
  }
  const insumo: Insumo = { ...datos, id: nuevoId(), tallerId: TALLER_DEMO, creadoEn: ahora() };
  guardar({ ...actual, insumos: [...actual.insumos, insumo] });
}

// Las órdenes guardan su propia copia del precio (RN14), así que borrar un insumo no las afecta
export function eliminarInsumo(id: string) {
  const actual = leer();
  guardar({ ...actual, insumos: actual.insumos.filter((i) => i.id !== id) });
}

// ---------- Órdenes de trabajo ----------
export function crearOrden(vehiculoId: string, pedidoCliente: string) {
  const actual = leer();
  const numero = actual.ordenes.reduce((max, o) => Math.max(max, o.numero), 0) + 1;
  const usuario = usuarioActual(actual);
  const orden: OrdenTrabajo = {
    id: nuevoId(),
    tallerId: TALLER_DEMO,
    numero,
    vehiculoId,
    pedidoCliente,
    estado: "recibida",
    mecanicoId: null,
    verificadaPor: null,
    lineas: [],
    historial: [
      { desde: null, hacia: "recibida", usuarioId: usuario.id, fecha: ahora(), aviso: "pendiente" },
    ],
    creadaEn: ahora(),
  };
  guardar({ ...actual, ordenes: [...actual.ordenes, orden] });
  return orden;
}

function reemplazarOrden(id: string, cambiar: (orden: OrdenTrabajo) => OrdenTrabajo) {
  const actual = leer();
  const orden = actual.ordenes.find((o) => o.id === id);
  if (!orden) throw new Error("La orden no existe");
  const nueva = cambiar(orden);
  guardar({ ...actual, ordenes: actual.ordenes.map((o) => (o.id === id ? nueva : o)) });
}

export function cambiarEstado(
  id: string,
  hacia: EstadoOrden,
  opciones: { mecanicoElegido?: string | null; comentario?: string } = {}
) {
  const usuario = usuarioActual(leer());
  reemplazarOrden(id, (orden) => aplicarTransicion(orden, hacia, usuario, opciones));
}

// Omit que respeta cada variante de la línea (mano de obra o repuesto)
export type LineaNueva = LineaOrden extends infer T
  ? T extends LineaOrden
    ? Omit<T, "id">
    : never
  : never;

export function agregarLinea(id: string, linea: LineaNueva) {
  reemplazarOrden(id, (orden) => {
    if (!admiteLineas(orden.estado)) {
      throw new Error("Solo se cargan líneas mientras la orden está asignada o en proceso");
    }
    return { ...orden, lineas: [...orden.lineas, { ...linea, id: nuevoId() } as LineaOrden] };
  });
}

export function quitarLinea(id: string, lineaId: string) {
  reemplazarOrden(id, (orden) => {
    if (!admiteLineas(orden.estado)) {
      throw new Error("La orden ya no admite cambios en sus líneas");
    }
    return { ...orden, lineas: orden.lineas.filter((l) => l.id !== lineaId) };
  });
}

// ---------- Cobros (RF14) ----------
export function registrarCobro(
  ordenId: string,
  datos: { fecha: string; importe: number; medio: MedioPago }
) {
  const actual = leer();
  const usuario = usuarioActual(actual);
  if (!puede(usuario.rol, "cobros.registrar")) {
    throw new Error("Tu rol no puede registrar cobros");
  }
  const orden = actual.ordenes.find((o) => o.id === ordenId);
  if (!orden) throw new Error("La orden no existe");
  const control = controlarCobro(orden, actual.cobros, datos.importe);
  if (!control.permitido) throw new Error(control.motivo);
  const cobro: Cobro = {
    ...datos,
    id: nuevoId(),
    tallerId: TALLER_DEMO,
    ordenId,
    usuarioId: usuario.id,
    creadoEn: ahora(),
    anulaA: null,
  };
  guardar({ ...actual, cobros: [...actual.cobros, cobro] });
}

// La anulación es un cobro de signo contrario que deja constancia de quién, cuándo y por qué (RN11)
export function anularCobro(cobroId: string, motivo: string) {
  const actual = leer();
  const usuario = usuarioActual(actual);
  if (!puede(usuario.rol, "cobros.anular")) {
    throw new Error("Solo administración puede anular cobros");
  }
  const cobro = actual.cobros.find((c) => c.id === cobroId);
  if (!cobro) throw new Error("El cobro no existe");
  const control = controlarAnulacion(cobro, actual.cobros, motivo);
  if (!control.permitido) throw new Error(control.motivo);
  const anulacion: Cobro = {
    id: nuevoId(),
    tallerId: TALLER_DEMO,
    ordenId: cobro.ordenId,
    fecha: ahora().slice(0, 10),
    importe: -cobro.importe,
    medio: cobro.medio,
    usuarioId: usuario.id,
    creadoEn: ahora(),
    anulaA: cobro.id,
    motivo: motivo.trim(),
  };
  guardar({ ...actual, cobros: [...actual.cobros, anulacion] });
}

// ---------- Datos de ejemplo, para probar sin cargar todo a mano ----------
export function cargarDatosDeEjemplo() {
  const c1 = nuevoId(),
    c2 = nuevoId(),
    c3 = nuevoId();
  const v1 = nuevoId(),
    v2 = nuevoId(),
    v3 = nuevoId();
  const fecha = ahora();
  const clientes: Cliente[] = [
    {
      id: c1,
      tallerId: TALLER_DEMO,
      nombre: "María Gómez",
      documento: "41234567",
      telefono: "099123456",
      correo: "maria.gomez@ejemplo.com",
      direccion: "Av. Italia 2345",
      creadoEn: fecha,
    },
    {
      id: c2,
      tallerId: TALLER_DEMO,
      nombre: "Pablo Fernández",
      documento: "38765432",
      telefono: "098765432",
      correo: "pablo.fernandez@ejemplo.com",
      direccion: "",
      creadoEn: fecha,
    },
    {
      id: c3,
      tallerId: TALLER_DEMO,
      nombre: "Lucía Rodríguez",
      documento: "45678901",
      telefono: "091234567",
      correo: "lucia.rodriguez@ejemplo.com",
      direccion: "Bv. Artigas 1100",
      creadoEn: fecha,
    },
  ];
  const vehiculos: Vehiculo[] = [
    {
      id: v1,
      tallerId: TALLER_DEMO,
      clienteId: c1,
      matricula: "SBC1234",
      marca: "Volkswagen",
      modelo: "Gol",
      anio: 2015,
      kilometraje: 120500,
      creadoEn: fecha,
    },
    {
      id: v2,
      tallerId: TALLER_DEMO,
      clienteId: c2,
      matricula: "SAB4321",
      marca: "Chevrolet",
      modelo: "Onix",
      anio: 2019,
      kilometraje: 64000,
      creadoEn: fecha,
    },
    {
      id: v3,
      tallerId: TALLER_DEMO,
      clienteId: c3,
      matricula: "STA9876",
      marca: "Fiat",
      modelo: "Cronos",
      anio: 2021,
      kilometraje: 38200,
      creadoEn: fecha,
    },
  ];
  const insumos: Insumo[] = [
    ["FRE-001", "Juego de pastillas de freno delanteras", 1850],
    ["FRE-002", "Líquido de frenos DOT4 500 ml", 430],
    ["ACE-001", "Aceite sintético 5W30 4 L", 2650],
    ["FIL-001", "Filtro de aceite", 520],
    ["FIL-002", "Filtro de aire", 690],
    ["BUJ-001", "Bujía de encendido", 380],
  ].map(([codigo, nombre, precio]) => ({
    id: nuevoId(),
    tallerId: TALLER_DEMO,
    codigo: codigo as string,
    nombre: nombre as string,
    precio: precio as number,
    creadoEn: fecha,
  }));
  guardar({ ...leer(), clientes, vehiculos, insumos, ordenes: [], cobros: [] });
  crearOrden(v1, "Ruido al frenar, revisar pastillas y discos");
  const o2 = crearOrden(v2, "Service de los 60.000 km");
  crearOrden(v3, "Luz de check encendida");
  cambiarEstado(o2.id, "pendiente_asignacion");
}

export function borrarTodo() {
  guardar({ ...VACIO, usuarioActualId: leer().usuarioActualId });
}

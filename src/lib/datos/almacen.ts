"use client";

import { useSyncExternalStore } from "react";
import type {
  Cliente,
  Cobro,
  EstadoOrden,
  EstadoTurno,
  Gasto,
  Horario,
  Insumo,
  MedioPago,
  LineaOrden,
  OrdenTrabajo,
  Turno,
  Usuario,
  Vehiculo,
} from "@/lib/dominio/tipos";
import { admiteLineas, aplicarTransicion } from "@/lib/dominio/estados";
import { controlarAnulacion, controlarCobro } from "@/lib/dominio/cobros";
import { puede } from "@/lib/dominio/permisos";
import { calcularTotales } from "@/lib/dominio/totales";
import { HORARIO_INICIAL, controlarTurno } from "@/lib/dominio/agenda";
import { USUARIOS_INICIALES, controlarUsuario } from "@/lib/dominio/usuarios";
import { controlarKilometraje } from "@/lib/dominio/historial";

// Almacenamiento del modo de demostración. Mientras la base de datos está en espera, los datos
// se guardan en el navegador de quien prueba (localStorage). Cada función de este archivo tiene
// su equivalente en las acciones del servidor que van a leer y escribir en Supabase.

export const TALLER_DEMO = "taller-demo";

export type Datos = {
  clientes: Cliente[];
  vehiculos: Vehiculo[];
  ordenes: OrdenTrabajo[];
  insumos: Insumo[];
  cobros: Cobro[];
  gastos: Gasto[];
  horario: Horario;
  turnos: Turno[];
  usuarios: Usuario[];
  usuarioActualId: string;
};

const CLAVE = "autocontrol_demo_v1";
const VACIO: Datos = {
  clientes: [],
  vehiculos: [],
  ordenes: [],
  insumos: [],
  cobros: [],
  gastos: [],
  horario: HORARIO_INICIAL,
  turnos: [],
  usuarios: USUARIOS_INICIALES,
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

// Si el usuario con el que se probaba quedó desactivado, se vuelve a un administrador activo
export function usuarioActual(datos: Datos) {
  const { usuarios } = datos;
  return (
    usuarios.find((u) => u.id === datos.usuarioActualId && u.activo) ??
    usuarios.find((u) => u.activo && u.rol === "administrador") ??
    usuarios[0]
  );
}

export function nombreUsuario(datos: Datos, id: string | null) {
  return datos.usuarios.find((u) => u.id === id)?.nombre ?? "—";
}

const ahora = () => new Date().toISOString();
const nuevoId = () => crypto.randomUUID();

// ---------- Usuario con el que se está probando ----------
export function cambiarUsuarioActual(id: string) {
  guardar({ ...leer(), usuarioActualId: id });
}

// ---------- Usuarios y roles (RF2) ----------
export function guardarUsuario(datos: Pick<Usuario, "nombre" | "correo" | "rol">, id?: string) {
  const actual = leer();
  if (!puede(usuarioActual(actual).rol, "usuarios.gestionar")) {
    throw new Error("Solo administración gestiona los usuarios");
  }
  const existente = actual.usuarios.find((u) => u.id === id);
  const control = controlarUsuario(
    { ...datos, id, activo: existente?.activo ?? true },
    actual.usuarios
  );
  if (!control.permitido) throw new Error(control.motivo);
  if (existente) {
    guardar({
      ...actual,
      usuarios: actual.usuarios.map((u) => (u.id === id ? { ...u, ...datos } : u)),
    });
    return;
  }
  guardar({ ...actual, usuarios: [...actual.usuarios, { ...datos, id: nuevoId(), activo: true }] });
}

export function cambiarActivoUsuario(id: string, activo: boolean) {
  const actual = leer();
  if (!puede(usuarioActual(actual).rol, "usuarios.gestionar")) {
    throw new Error("Solo administración gestiona los usuarios");
  }
  const usuario = actual.usuarios.find((u) => u.id === id);
  if (!usuario) throw new Error("El usuario no existe");
  const control = controlarUsuario({ ...usuario, activo }, actual.usuarios);
  if (!control.permitido) throw new Error(control.motivo);
  guardar({
    ...actual,
    usuarios: actual.usuarios.map((u) => (u.id === id ? { ...u, activo } : u)),
  });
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
// Si no se indica el kilometraje de ingreso, se toma el último registrado del vehículo
export function crearOrden(
  vehiculoId: string,
  pedidoCliente: string,
  agendadaEn?: string,
  kilometraje?: number
) {
  const actual = leer();
  const vehiculo = actual.vehiculos.find((v) => v.id === vehiculoId);
  if (!vehiculo) throw new Error("El vehículo no existe");
  const kilometrajeIngreso = kilometraje ?? vehiculo.kilometraje;
  const control = controlarKilometraje(kilometrajeIngreso, vehiculo.kilometraje);
  if (!control.permitido) throw new Error(control.motivo);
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
    // Con turno previo la orden pasa por Agendada; sin turno se abre directamente en Recibida (RN2)
    historial: [
      ...(agendadaEn
        ? [
            {
              desde: null,
              hacia: "agendada" as const,
              usuarioId: usuario.id,
              fecha: agendadaEn,
              aviso: "pendiente" as const,
            },
          ]
        : []),
      {
        desde: agendadaEn ? ("agendada" as const) : null,
        hacia: "recibida",
        usuarioId: usuario.id,
        fecha: ahora(),
        aviso: "pendiente",
      },
    ],
    creadaEn: ahora(),
    kilometrajeIngreso,
  };
  // El vehículo queda con el kilometraje con el que entró
  guardar({
    ...actual,
    vehiculos: actual.vehiculos.map((v) =>
      v.id === vehiculoId ? { ...v, kilometraje: kilometrajeIngreso } : v
    ),
    ordenes: [...actual.ordenes, orden],
  });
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

// ---------- Gastos del taller (RF15) ----------
export function guardarGasto(
  datos: Omit<Gasto, "id" | "tallerId" | "usuarioId" | "creadoEn">,
  id?: string
) {
  const actual = leer();
  const usuario = usuarioActual(actual);
  if (!puede(usuario.rol, "gastos.editar")) {
    throw new Error("Solo administración registra y modifica gastos");
  }
  if (id) {
    guardar({
      ...actual,
      gastos: actual.gastos.map((g) => (g.id === id ? { ...g, ...datos } : g)),
    });
    return;
  }
  const gasto: Gasto = {
    ...datos,
    id: nuevoId(),
    tallerId: TALLER_DEMO,
    usuarioId: usuario.id,
    creadoEn: ahora(),
  };
  guardar({ ...actual, gastos: [...actual.gastos, gasto] });
}

// ---------- Horarios y agenda de turnos (RF18, RF19) ----------
export function guardarHorario(horario: Horario) {
  const actual = leer();
  if (!puede(usuarioActual(actual).rol, "horarios.configurar")) {
    throw new Error("Solo administración configura los horarios");
  }
  if (!(horario.puestos >= 1))
    throw new Error("El taller tiene que tener al menos un puesto de trabajo");
  for (const dia of horario.dias) {
    if (dia && dia.abre >= dia.cierra)
      throw new Error("La hora de cierre tiene que ser posterior a la de apertura");
  }
  if (horario.pausa && horario.pausa.inicio >= horario.pausa.fin) {
    throw new Error("El fin de la pausa tiene que ser posterior a su inicio");
  }
  guardar({ ...actual, horario });
}

export function agendarTurno(
  datos: Pick<Turno, "fecha" | "hora" | "duracionMin" | "vehiculoId" | "motivo">
) {
  const actual = leer();
  if (!puede(usuarioActual(actual).rol, "turnos.gestionar")) {
    throw new Error("Tu rol no puede agendar turnos");
  }
  const vehiculo = actual.vehiculos.find((v) => v.id === datos.vehiculoId);
  if (!vehiculo) throw new Error("Elegí el vehículo");
  const control = controlarTurno(datos, actual.horario, actual.turnos);
  if (!control.permitido) throw new Error(control.motivo);
  const turno: Turno = {
    ...datos,
    id: nuevoId(),
    tallerId: TALLER_DEMO,
    clienteId: vehiculo.clienteId,
    estado: "agendado",
    ordenId: null,
    creadoEn: ahora(),
  };
  guardar({ ...actual, turnos: [...actual.turnos, turno] });
}

export function cambiarEstadoTurno(id: string, estado: Exclude<EstadoTurno, "atendido">) {
  const actual = leer();
  if (!puede(usuarioActual(actual).rol, "turnos.gestionar")) {
    throw new Error("Tu rol no puede modificar turnos");
  }
  guardar({
    ...actual,
    turnos: actual.turnos.map((t) =>
      t.id === id && t.estado === "agendado" ? { ...t, estado } : t
    ),
  });
}

// Al llegar el vehículo se abre la orden y el turno queda vinculado a ella, como Atendido (RN21)
export function registrarIngreso(turnoId: string) {
  const actual = leer();
  const turno = actual.turnos.find((t) => t.id === turnoId);
  if (!turno || turno.estado !== "agendado") throw new Error("El turno no está agendado");
  const usuario = usuarioActual(actual);
  if (!puede(usuario.rol, "ordenes.abrir")) throw new Error("Tu rol no puede abrir órdenes");
  const orden = crearOrden(turno.vehiculoId, turno.motivo, turno.creadoEn);
  const despues = leer();
  guardar({
    ...despues,
    turnos: despues.turnos.map((t) =>
      t.id === turnoId ? { ...t, estado: "atendido", ordenId: orden.id } : t
    ),
  });
  return orden;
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
  // Una orden ya cerrada y cobrada, para que el historial, los cobros y el balance tengan datos
  const hace = (dias: number) => new Date(Date.now() - dias * 86400000).toISOString();
  const usuarioPorId = (id: string) =>
    USUARIOS_INICIALES.find((u) => u.id === id) ?? USUARIOS_INICIALES[0];
  let cerrada: OrdenTrabajo = {
    id: nuevoId(),
    tallerId: TALLER_DEMO,
    numero: 1,
    vehiculoId: v2,
    pedidoCliente: "Cambio de aceite y filtros",
    estado: "recibida",
    mecanicoId: null,
    verificadaPor: null,
    lineas: [],
    historial: [
      {
        desde: null,
        hacia: "recibida",
        usuarioId: "u-recepcion",
        fecha: hace(6),
        aviso: "pendiente",
      },
    ],
    creadaEn: hace(6),
    kilometrajeIngreso: 61800,
  };
  const paso = (hacia: EstadoOrden, usuarioId: string, dias: number) => {
    cerrada = aplicarTransicion(cerrada, hacia, usuarioPorId(usuarioId), { fecha: hace(dias) });
  };
  paso("pendiente_asignacion", "u-recepcion", 6);
  paso("asignada", "u-juan", 6);
  paso("en_proceso", "u-juan", 6);
  const [aceite, filtro] = [insumos[2], insumos[3]];
  cerrada = {
    ...cerrada,
    lineas: [
      {
        id: nuevoId(),
        tipo: "mano_de_obra",
        descripcion: "Cambio de aceite y filtros",
        horas: 1,
        tarifaHora: 1200,
        mecanicoId: "u-juan",
      },
      {
        id: nuevoId(),
        tipo: "repuesto",
        descripcion: aceite.nombre,
        cantidad: 1,
        precioUnitario: aceite.precio,
        insumoId: aceite.id,
      },
      {
        id: nuevoId(),
        tipo: "repuesto",
        descripcion: filtro.nombre,
        cantidad: 1,
        precioUnitario: filtro.precio,
        insumoId: filtro.id,
      },
    ],
  };
  paso("en_revision", "u-juan", 5);
  paso("verificada", "u-recepcion", 5);
  paso("entregada", "u-recepcion", 5);
  const cobros: Cobro[] = [
    {
      id: nuevoId(),
      tallerId: TALLER_DEMO,
      ordenId: cerrada.id,
      fecha: hace(5).slice(0, 10),
      importe: calcularTotales(cerrada.lineas).total,
      medio: "debito",
      usuarioId: "u-recepcion",
      creadoEn: hace(5),
      anulaA: null,
    },
  ];
  const gastos: Gasto[] = (
    [
      [8, "Alquiler del local", "alquiler", 18000],
      [4, "Compra de aceite y filtros al proveedor", "repuestos", 9400],
      [2, "Factura de luz", "servicios", 3150],
    ] as [number, string, Gasto["categoria"], number][]
  ).map(([dias, concepto, categoria, importe]) => ({
    id: nuevoId(),
    tallerId: TALLER_DEMO,
    fecha: hace(dias).slice(0, 10),
    concepto,
    categoria,
    importe,
    usuarioId: "u-admin",
    creadoEn: hace(dias),
  }));
  // Dos turnos para los próximos días hábiles a las 9:00 y a las 14:00
  const turnos: Turno[] = [];
  const horario = leer().horario;
  for (let dias = 1, cargados = 0; cargados < 2 && dias < 14; dias++) {
    const fechaTurno = new Date(Date.now() + dias * 86400000).toISOString().slice(0, 10);
    const hora = cargados === 0 ? "09:00" : "14:00";
    const datosTurno = { fecha: fechaTurno, hora, duracionMin: 60 };
    if (controlarTurno(datosTurno, horario, turnos).permitido) {
      turnos.push({
        ...datosTurno,
        id: nuevoId(),
        tallerId: TALLER_DEMO,
        clienteId: cargados === 0 ? c3 : c1,
        vehiculoId: cargados === 0 ? v3 : v1,
        motivo: cargados === 0 ? "Revisión de la luz de check" : "Alineación y balanceo",
        estado: "agendado",
        ordenId: null,
        creadoEn: fecha,
      });
      cargados++;
    }
  }
  // Los usuarios de ejemplo que figuran en estas órdenes tienen que existir
  const usuarios = leer().usuarios;
  const faltantes = USUARIOS_INICIALES.filter((i) => !usuarios.some((u) => u.id === i.id));
  guardar({
    ...leer(),
    clientes,
    vehiculos,
    insumos,
    ordenes: [cerrada],
    cobros,
    gastos,
    turnos,
    usuarios: [...usuarios, ...faltantes],
  });
  crearOrden(v1, "Ruido al frenar, revisar pastillas y discos");
  const o2 = crearOrden(v2, "Service de los 60.000 km");
  crearOrden(v3, "Luz de check encendida");
  cambiarEstado(o2.id, "pendiente_asignacion");
}

// Borra los datos del taller; los usuarios y el horario se mantienen
export function borrarTodo() {
  const { usuarios, horario, usuarioActualId } = leer();
  guardar({ ...VACIO, usuarios, horario, usuarioActualId });
}

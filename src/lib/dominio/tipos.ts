// Tipos del dominio del taller. Siguen el modelo conceptual del anteproyecto (sección 2.9).

export type Rol = "administrador" | "recepcionista" | "mecanico";

export type Usuario = {
  id: string;
  nombre: string;
  correo: string;
  rol: Rol;
  // Los usuarios no se borran: se desactivan, para que su nombre siga en las órdenes que trabajaron
  activo: boolean;
};

export type Cliente = {
  id: string;
  tallerId: string;
  nombre: string;
  documento: string;
  telefono: string;
  correo: string;
  direccion: string;
  creadoEn: string;
};

export type Vehiculo = {
  id: string;
  tallerId: string;
  clienteId: string;
  matricula: string;
  marca: string;
  modelo: string;
  anio: number;
  kilometraje: number;
  creadoEn: string;
};

// Los ocho estados del ciclo de la orden (Ilustración 4 del anteproyecto)
export type EstadoOrden =
  | "agendada"
  | "recibida"
  | "pendiente_asignacion"
  | "asignada"
  | "en_proceso"
  | "en_revision"
  | "verificada"
  | "entregada";

export type LineaOrden =
  | {
      id: string;
      tipo: "mano_de_obra";
      descripcion: string;
      horas: number;
      tarifaHora: number;
      mecanicoId: string;
    }
  | {
      id: string;
      tipo: "repuesto";
      descripcion: string;
      cantidad: number;
      precioUnitario: number;
      // Insumo del catálogo del que salió la línea; vacío si se cargó a mano (RN15)
      insumoId?: string | null;
    };

// Insumo del catálogo del taller (RN13). No lleva existencias (RN17).
export type Insumo = {
  id: string;
  tallerId: string;
  codigo: string;
  nombre: string;
  precio: number;
  creadoEn: string;
};

export type CambioDeEstado = {
  desde: EstadoOrden | null;
  hacia: EstadoOrden;
  usuarioId: string;
  fecha: string;
  comentario?: string;
  // El aviso por correo al cliente se conecta con Resend más adelante (RF12)
  aviso: "pendiente" | "enviado";
};

export type OrdenTrabajo = {
  id: string;
  tallerId: string;
  numero: number;
  vehiculoId: string;
  pedidoCliente: string;
  estado: EstadoOrden;
  mecanicoId: string | null;
  verificadaPor: string | null;
  lineas: LineaOrden[];
  historial: CambioDeEstado[];
  creadaEn: string;
  // Kilometraje con el que entró el vehículo (RF6). Las órdenes guardadas antes no lo tienen.
  kilometrajeIngreso?: number | null;
};

export type MedioPago = "efectivo" | "debito" | "credito" | "transferencia";

// Cobro sobre una orden (RF14). Un cobro no se borra: se anula con otro de signo contrario (RN11).
export type Cobro = {
  id: string;
  tallerId: string;
  ordenId: string;
  fecha: string; // AAAA-MM-DD
  importe: number; // negativo en las anulaciones
  medio: MedioPago;
  usuarioId: string;
  creadoEn: string;
  anulaA: string | null;
  motivo?: string;
};

export type CategoriaGasto =
  "repuestos" | "alquiler" | "servicios" | "sueldos" | "herramientas" | "otros";

// Gasto del taller (RF15), incluidas las compras de repuestos
export type Gasto = {
  id: string;
  tallerId: string;
  fecha: string; // AAAA-MM-DD
  concepto: string;
  categoria: CategoriaGasto;
  importe: number;
  usuarioId: string;
  creadoEn: string;
};

// Horario de atención del taller (RF18). Los días van de 0 (domingo) a 6 (sábado).
export type HorarioDia = { abre: string; cierra: string } | null; // HH:MM; null = no se atiende
export type Horario = {
  dias: HorarioDia[];
  pausa: { inicio: string; fin: string } | null;
  puestos: number;
  noLaborables: string[]; // fechas AAAA-MM-DD
};

export type EstadoTurno = "agendado" | "atendido" | "cancelado" | "sin_asistencia";

// Turno de la agenda (RF19, RN19)
export type Turno = {
  id: string;
  tallerId: string;
  fecha: string; // AAAA-MM-DD
  hora: string; // HH:MM
  duracionMin: number;
  clienteId: string;
  vehiculoId: string;
  motivo: string;
  estado: EstadoTurno;
  ordenId: string | null;
  creadoEn: string;
};

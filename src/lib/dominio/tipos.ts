// Tipos del dominio del taller. Siguen el modelo conceptual del anteproyecto (sección 2.9).

export type Rol = "administrador" | "recepcionista" | "mecanico";

export type Usuario = {
  id: string;
  nombre: string;
  rol: Rol;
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
};

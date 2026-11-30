import type { EstadoOrden, OrdenTrabajo, Rol, Usuario } from "./tipos";

export const NOMBRE_ESTADO: Record<EstadoOrden, string> = {
  agendada: "Agendada",
  recibida: "Recibida",
  pendiente_asignacion: "Pendiente de asignación",
  asignada: "Asignada",
  en_proceso: "En proceso",
  en_revision: "En revisión",
  verificada: "Verificada",
  entregada: "Entregada",
};

export const ORDEN_ESTADOS: EstadoOrden[] = [
  "agendada",
  "recibida",
  "pendiente_asignacion",
  "asignada",
  "en_proceso",
  "en_revision",
  "verificada",
  "entregada",
];

type Transicion = {
  desde: EstadoOrden;
  hacia: EstadoOrden;
  accion: string;
  roles: Rol[];
};

// Transiciones permitidas y quién puede hacer cada una (Tabla 9 del anteproyecto)
export const TRANSICIONES: Transicion[] = [
  {
    desde: "agendada",
    hacia: "recibida",
    accion: "Registrar ingreso",
    roles: ["recepcionista", "administrador"],
  },
  {
    desde: "recibida",
    hacia: "pendiente_asignacion",
    accion: "Pasar a la bandeja",
    roles: ["recepcionista", "administrador"],
  },
  {
    desde: "pendiente_asignacion",
    hacia: "asignada",
    accion: "Asignar mecánico",
    roles: ["mecanico", "recepcionista", "administrador"],
  },
  { desde: "asignada", hacia: "en_proceso", accion: "Empezar el trabajo", roles: ["mecanico"] },
  {
    desde: "en_proceso",
    hacia: "en_revision",
    accion: "Marcar como terminado",
    roles: ["mecanico"],
  },
  // Solo administración o recepción controlan el trabajo terminado (RN26)
  {
    desde: "en_revision",
    hacia: "verificada",
    accion: "Aprobar el trabajo",
    roles: ["recepcionista", "administrador"],
  },
  {
    desde: "en_revision",
    hacia: "en_proceso",
    accion: "Rechazar y devolver al mecánico",
    roles: ["recepcionista", "administrador"],
  },
  {
    desde: "verificada",
    hacia: "entregada",
    accion: "Entregar el vehículo",
    roles: ["recepcionista", "administrador"],
  },
];

export type ResultadoTransicion = { permitido: true } | { permitido: false; motivo: string };

// Controla todas las reglas antes de cambiar el estado de una orden
export function puedeTransicionar(
  orden: OrdenTrabajo,
  hacia: EstadoOrden,
  usuario: Usuario,
  mecanicoElegido?: string | null
): ResultadoTransicion {
  const transicion = TRANSICIONES.find((t) => t.desde === orden.estado && t.hacia === hacia);
  if (!transicion) {
    return {
      permitido: false,
      motivo: "La orden no puede pasar a ese estado desde el estado actual",
    };
  }
  // Quien verifica no puede ser el mismo mecánico que hizo el trabajo
  if (orden.estado === "en_revision" && usuario.id === orden.mecanicoId) {
    return { permitido: false, motivo: "No podés verificar un trabajo que hiciste vos" };
  }

  if (!transicion.roles.includes(usuario.rol)) {
    return { permitido: false, motivo: "Tu rol no puede hacer este cambio" };
  }

  // El mecánico solo trabaja sobre las órdenes que tiene asignadas
  if (["en_proceso", "en_revision"].includes(hacia) && orden.estado !== "en_revision") {
    if (usuario.rol === "mecanico" && orden.mecanicoId !== usuario.id) {
      return { permitido: false, motivo: "La orden está asignada a otro mecánico" };
    }
  }

  if (hacia === "asignada") {
    // Un mecánico solo se puede tomar la orden a sí mismo
    const mecanico = usuario.rol === "mecanico" ? usuario.id : mecanicoElegido;
    if (!mecanico) {
      return { permitido: false, motivo: "Hay que elegir el mecánico" };
    }
  }

  if (hacia === "en_revision" && orden.lineas.length === 0) {
    return {
      permitido: false,
      motivo: "No se puede terminar una orden sin ninguna línea registrada",
    };
  }

  return { permitido: true };
}

export function accionesDisponibles(orden: OrdenTrabajo) {
  return TRANSICIONES.filter((t) => t.desde === orden.estado);
}

// Aplica el cambio y lo deja registrado en el historial. Devuelve una orden nueva.
export function aplicarTransicion(
  orden: OrdenTrabajo,
  hacia: EstadoOrden,
  usuario: Usuario,
  opciones: { mecanicoElegido?: string | null; comentario?: string; fecha?: string } = {}
): OrdenTrabajo {
  const control = puedeTransicionar(orden, hacia, usuario, opciones.mecanicoElegido);
  if (!control.permitido) {
    throw new Error(control.motivo);
  }
  const mecanicoId =
    hacia === "asignada"
      ? usuario.rol === "mecanico"
        ? usuario.id
        : (opciones.mecanicoElegido ?? null)
      : orden.mecanicoId;

  return {
    ...orden,
    estado: hacia,
    mecanicoId,
    verificadaPor: hacia === "verificada" ? usuario.id : orden.verificadaPor,
    historial: [
      ...orden.historial,
      {
        desde: orden.estado,
        hacia,
        usuarioId: usuario.id,
        fecha: opciones.fecha ?? new Date().toISOString(),
        comentario: opciones.comentario,
        aviso: "pendiente",
      },
    ],
  };
}

// Una orden se puede editar (agregar o quitar líneas) solo mientras se está trabajando
export function admiteLineas(estado: EstadoOrden) {
  return estado === "asignada" || estado === "en_proceso";
}

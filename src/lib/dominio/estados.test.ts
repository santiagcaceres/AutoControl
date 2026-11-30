import { describe, expect, it } from "vitest";
import { aplicarTransicion, puedeTransicionar } from "./estados";
import type { OrdenTrabajo, Usuario } from "./tipos";

const recepcionista: Usuario = {
  id: "u1",
  nombre: "Recepción",
  correo: "recepcion@a.uy",
  activo: true,
  rol: "recepcionista",
};
const juan: Usuario = {
  id: "u2",
  nombre: "Juan",
  correo: "juan@a.uy",
  activo: true,
  rol: "mecanico",
};
const diego: Usuario = {
  id: "u3",
  nombre: "Diego",
  correo: "diego@a.uy",
  activo: true,
  rol: "mecanico",
};

function ordenEn(estado: OrdenTrabajo["estado"], extra: Partial<OrdenTrabajo> = {}): OrdenTrabajo {
  return {
    id: "o1",
    tallerId: "t1",
    numero: 1,
    vehiculoId: "v1",
    pedidoCliente: "Ruido al frenar",
    estado,
    mecanicoId: null,
    verificadaPor: null,
    lineas: [],
    historial: [],
    creadaEn: "2026-11-18T10:00:00.000Z",
    ...extra,
  };
}

const linea = {
  id: "l1",
  tipo: "repuesto" as const,
  descripcion: "Pastillas",
  cantidad: 1,
  precioUnitario: 1500,
};

describe("ciclo de la orden de trabajo", () => {
  it("el mecánico puede tomar una orden de la bandeja y queda asignada a él", () => {
    const orden = aplicarTransicion(ordenEn("pendiente_asignacion"), "asignada", juan);
    expect(orden.estado).toBe("asignada");
    expect(orden.mecanicoId).toBe("u2");
    expect(orden.historial).toHaveLength(1);
    expect(orden.historial[0]).toMatchObject({
      desde: "pendiente_asignacion",
      hacia: "asignada",
      usuarioId: "u2",
    });
  });

  it("el recepcionista tiene que elegir a qué mecánico asigna", () => {
    expect(
      puedeTransicionar(ordenEn("pendiente_asignacion"), "asignada", recepcionista)
    ).toMatchObject({
      permitido: false,
    });
    const orden = aplicarTransicion(ordenEn("pendiente_asignacion"), "asignada", recepcionista, {
      mecanicoElegido: "u3",
    });
    expect(orden.mecanicoId).toBe("u3");
  });

  it("no deja saltear estados", () => {
    expect(puedeTransicionar(ordenEn("recibida"), "en_proceso", juan).permitido).toBe(false);
  });

  it("un mecánico no puede empezar una orden asignada a otro", () => {
    const orden = ordenEn("asignada", { mecanicoId: "u3" });
    expect(puedeTransicionar(orden, "en_proceso", juan)).toEqual({
      permitido: false,
      motivo: "La orden está asignada a otro mecánico",
    });
  });

  it("no se puede marcar terminada una orden sin líneas", () => {
    const orden = ordenEn("en_proceso", { mecanicoId: "u2" });
    expect(puedeTransicionar(orden, "en_revision", juan).permitido).toBe(false);
    const conLinea = { ...orden, lineas: [linea] };
    expect(puedeTransicionar(conLinea, "en_revision", juan).permitido).toBe(true);
  });

  it("quien verifica no puede ser el mecánico que hizo el trabajo", () => {
    const orden = ordenEn("en_revision", { mecanicoId: "u2", lineas: [linea] });
    expect(puedeTransicionar(orden, "verificada", juan)).toEqual({
      permitido: false,
      motivo: "No podés verificar un trabajo que hiciste vos",
    });
    const verificada = aplicarTransicion(orden, "verificada", recepcionista);
    expect(verificada.verificadaPor).toBe("u1");
  });

  it("otro mecánico tampoco puede verificar: lo controla administración o recepción (RN26)", () => {
    const orden = ordenEn("en_revision", { mecanicoId: "u2", lineas: [linea] });
    expect(puedeTransicionar(orden, "verificada", diego).permitido).toBe(false);
  });

  it("si la verificación rechaza el trabajo, la orden vuelve al mecánico", () => {
    const orden = ordenEn("en_revision", { mecanicoId: "u2", lineas: [linea] });
    const devuelta = aplicarTransicion(orden, "en_proceso", recepcionista, {
      comentario: "Falta ajustar",
    });
    expect(devuelta.estado).toBe("en_proceso");
    expect(devuelta.mecanicoId).toBe("u2");
    expect(devuelta.historial.at(-1)?.comentario).toBe("Falta ajustar");
  });

  it("solo recepción o administración entregan el vehículo", () => {
    const orden = ordenEn("verificada", { mecanicoId: "u2" });
    expect(puedeTransicionar(orden, "entregada", juan).permitido).toBe(false);
    expect(puedeTransicionar(orden, "entregada", recepcionista).permitido).toBe(true);
  });

  it("aplicar una transición no permitida lanza un error con el motivo", () => {
    expect(() => aplicarTransicion(ordenEn("recibida"), "entregada", recepcionista)).toThrow();
  });
});

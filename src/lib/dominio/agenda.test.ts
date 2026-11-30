import { describe, expect, it } from "vitest";
import { HORARIO_INICIAL, controlarTurno, franjasDelDia, lunesDe } from "./agenda";
import type { Turno } from "./tipos";

// 2026-11-30 es lunes; 2026-12-06 es domingo
const turno = (id: string, hora: string, estado: Turno["estado"] = "agendado"): Turno => ({
  id,
  tallerId: "t1",
  fecha: "2026-11-30",
  hora,
  duracionMin: 60,
  clienteId: "c1",
  vehiculoId: "v1",
  motivo: "Service",
  estado,
  ordenId: null,
  creadoEn: "",
});

describe("agenda de turnos (RN18, RN20)", () => {
  it("acepta un turno dentro del horario", () => {
    expect(
      controlarTurno({ fecha: "2026-11-30", hora: "09:00", duracionMin: 60 }, HORARIO_INICIAL, [])
        .permitido
    ).toBe(true);
  });

  it("rechaza un turno fuera del horario o en un día que no se atiende", () => {
    expect(
      controlarTurno({ fecha: "2026-11-30", hora: "17:30", duracionMin: 60 }, HORARIO_INICIAL, [])
        .permitido
    ).toBe(false);
    expect(
      controlarTurno({ fecha: "2026-12-06", hora: "09:00", duracionMin: 60 }, HORARIO_INICIAL, [])
    ).toEqual({
      permitido: false,
      motivo: "El taller no atiende los domingos",
    });
  });

  it("rechaza un turno que cae en la pausa del mediodía", () => {
    expect(
      controlarTurno({ fecha: "2026-11-30", hora: "11:30", duracionMin: 60 }, HORARIO_INICIAL, [])
        .permitido
    ).toBe(false);
  });

  it("rechaza un día marcado como no laborable", () => {
    const horario = { ...HORARIO_INICIAL, noLaborables: ["2026-11-30"] };
    expect(
      controlarTurno({ fecha: "2026-11-30", hora: "09:00", duracionMin: 60 }, horario, []).permitido
    ).toBe(false);
  });

  it("no deja más turnos simultáneos que puestos de trabajo (RN20)", () => {
    const ocupados = [turno("t1", "09:00"), turno("t2", "09:30")];
    expect(
      controlarTurno(
        { fecha: "2026-11-30", hora: "09:30", duracionMin: 30 },
        HORARIO_INICIAL,
        ocupados
      ).permitido
    ).toBe(false);
    // los turnos cancelados no ocupan lugar
    const conCancelado = [turno("t1", "09:00"), turno("t2", "09:30", "cancelado")];
    expect(
      controlarTurno(
        { fecha: "2026-11-30", hora: "09:30", duracionMin: 30 },
        HORARIO_INICIAL,
        conCancelado
      ).permitido
    ).toBe(true);
  });

  it("arma las franjas del día y marca la pausa y lo ocupado", () => {
    const franjas = franjasDelDia("2026-11-30", HORARIO_INICIAL, [
      turno("t1", "09:00"),
      turno("t2", "09:00"),
    ]);
    expect(franjas[0].hora).toBe("08:00");
    expect(franjas.find((f) => f.hora === "12:00")?.enPausa).toBe(true);
    expect(franjas.find((f) => f.hora === "09:00")?.libre).toBe(false);
    expect(franjas.find((f) => f.hora === "10:00")?.libre).toBe(true);
  });

  it("calcula el lunes de la semana", () => {
    expect(lunesDe("2026-12-03")).toBe("2026-11-30");
    expect(lunesDe("2026-12-06")).toBe("2026-11-30");
  });
});

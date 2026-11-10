import { z } from "zod";

// Reglas del formulario de ingreso (RF1).
export const esquemaLogin = z.object({
  correo: z
    .string()
    .trim()
    .min(1, "Ingresá tu correo")
    .email("El correo no tiene un formato válido"),
  contrasena: z
    .string()
    .min(1, "Ingresá tu contraseña")
    .min(8, "La contraseña tiene al menos 8 caracteres"),
});

export type DatosLogin = z.infer<typeof esquemaLogin>;

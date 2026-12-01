import { z } from "zod";

const textoObligatorio = (mensaje: string) => z.string().trim().min(1, mensaje);

// Cliente del taller (RF4). El correo es obligatorio porque los avisos se mandan por correo.
export const esquemaCliente = z.object({
  nombre: textoObligatorio("Ingresá el nombre"),
  documento: z
    .string()
    .trim()
    .regex(/^[0-9.\-]{6,12}$/, "El documento tiene entre 6 y 12 dígitos"),
  telefono: z
    .string()
    .trim()
    .regex(/^[0-9 +]{8,15}$/, "El teléfono no tiene un formato válido"),
  correo: z.string().trim().email("El correo no tiene un formato válido"),
  direccion: z.string().trim(),
});

// Vehículo (RF5). La matrícula se guarda en mayúsculas y sin espacios.
export const esquemaVehiculo = z.object({
  clienteId: textoObligatorio("Elegí el cliente"),
  matricula: z
    .string()
    .trim()
    .transform((m) => m.toUpperCase().replace(/\s+/g, ""))
    .pipe(z.string().regex(/^[A-Z]{3}[0-9]{3,4}$/, "La matrícula tiene 3 letras y 3 o 4 números")),
  marca: textoObligatorio("Ingresá la marca"),
  modelo: textoObligatorio("Ingresá el modelo"),
  anio: z.coerce
    .number()
    .int()
    .min(1950, "El año no es válido")
    .max(new Date().getFullYear() + 1, "El año no es válido"),
  kilometraje: z.coerce.number().int().min(0, "El kilometraje no puede ser negativo"),
});

// Apertura de la orden de trabajo (RF6)
export const esquemaOrden = z.object({
  vehiculoId: textoObligatorio("Elegí el vehículo"),
  pedidoCliente: textoObligatorio("Anotá qué pidió el cliente"),
  kilometraje: z.coerce
    .number({ message: "Ingresá el kilometraje" })
    .int("El kilometraje va sin decimales")
    .min(0, "El kilometraje no puede ser negativo"),
});

export const esquemaLineaManoDeObra = z.object({
  descripcion: textoObligatorio("Describí el trabajo"),
  horas: z.coerce
    .number()
    .positive("Las horas tienen que ser más de 0")
    .max(100, "Revisá las horas"),
  tarifaHora: z.coerce.number().positive("La tarifa tiene que ser más de 0"),
});

export const esquemaLineaRepuesto = z.object({
  descripcion: textoObligatorio("Describí el repuesto"),
  cantidad: z.coerce.number().positive("La cantidad tiene que ser más de 0"),
  precioUnitario: z.coerce.number().min(0, "El precio no puede ser negativo"),
});

// Insumo del catálogo (RF17). El código se guarda en mayúsculas.
export const esquemaInsumo = z.object({
  codigo: z
    .string()
    .trim()
    .transform((c) => c.toUpperCase())
    .pipe(
      z
        .string()
        .regex(/^[A-Z0-9-]{2,12}$/, "El código tiene entre 2 y 12 letras, números o guiones")
    ),
  nombre: textoObligatorio("Ingresá el nombre del insumo"),
  precio: z.coerce.number().min(0, "El precio no puede ser negativo"),
});

// Gasto del taller (RF15)
export const esquemaGasto = z.object({
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Elegí la fecha"),
  concepto: textoObligatorio("Anotá en qué se gastó"),
  categoria: z.enum(["repuestos", "alquiler", "servicios", "sueldos", "herramientas", "otros"]),
  importe: z.coerce.number().positive("El importe tiene que ser mayor que cero"),
});

// Devuelve el primer error de cada campo, para mostrarlo debajo del campo
export function erroresPorCampo(error: z.ZodError) {
  const errores: Record<string, string> = {};
  for (const problema of error.issues) {
    const campo = String(problema.path[0]);
    if (!errores[campo]) {
      errores[campo] = problema.message;
    }
  }
  return errores;
}

// Usuario del taller (RF2). El correo es con el que va a ingresar al sistema.
export const esquemaUsuario = z.object({
  nombre: textoObligatorio("Ingresá el nombre"),
  correo: z.string().trim().toLowerCase().email("El correo no tiene un formato válido"),
  rol: z.enum(["administrador", "recepcionista", "mecanico"], { message: "Elegí el rol" }),
});

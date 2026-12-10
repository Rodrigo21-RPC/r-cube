import { z } from "zod";
import { DEVICE_TYPES, REPAIR_STATUSES } from "./repair";

/** Esquemas de entrada compartidos por el Worker (validación) y la web (formularios). */

export const nameSchema = z.string().trim().min(2, "Escribe tu nombre (mínimo 2 letras).").max(80, "Máximo 80 caracteres.");
export const phoneSchema = z
  .string()
  .trim()
  .regex(/^9\d{8}$/, "Escribe un celular de 9 dígitos que empiece con 9.");
export const emailSchema = z.string().trim().toLowerCase().email("Escribe un correo válido.").max(120);
export const passwordSchema = z
  .string()
  .min(8, "Usa al menos 8 caracteres.")
  .max(128, "Máximo 128 caracteres.");

export const signUpSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  phone: phoneSchema,
  password: passwordSchema,
});

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Escribe tu contraseña."),
});

export const addressSchema = z.object({
  line: z.string().trim().max(160, "Máximo 160 caracteres."),
  district: z.string().trim().max(80, "Máximo 80 caracteres."),
  reference: z.string().trim().max(160, "Máximo 160 caracteres."),
});

/** Dirección guardada del cliente (HU-48, FR-016). */
export const savedAddressSchema = z.object({
  label: z.string().trim().min(2, "Escribe un nombre para la dirección (por ejemplo, Casa).").max(40, "Máximo 40 caracteres."),
  recipientName: z.string().trim().min(2, "Escribe el nombre de quien recibe.").max(80, "Máximo 80 caracteres."),
  phone: phoneSchema,
  line: z.string().trim().min(5, "Escribe la dirección de entrega.").max(160, "Máximo 160 caracteres."),
  district: z.string().trim().min(2, "Escribe el distrito.").max(80, "Máximo 80 caracteres."),
  reference: z.string().trim().max(160, "Máximo 160 caracteres.").optional().default(""),
});
export type SavedAddressInput = z.infer<typeof savedAddressSchema>;

export const profileSchema = z.object({
  name: nameSchema,
  phone: phoneSchema,
  address: addressSchema,
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Escribe tu contraseña actual."),
  newPassword: passwordSchema,
});

// ---------------------------------------------------------------- Servicio técnico (005)

const deviceName = (label: string) =>
  z.string().trim().min(2, `Escribe la ${label} (mínimo 2 caracteres).`).max(60, "Máximo 60 caracteres.");

/** Solicitud de reparación (HU-61, FR-001, FR-002). */
export const repairRequestSchema = z.object({
  deviceType: z.enum(DEVICE_TYPES, { error: "Elige el tipo de equipo." }),
  brand: deviceName("marca"),
  model: z.string().trim().min(2, "Escribe el modelo (mínimo 2 caracteres).").max(60, "Máximo 60 caracteres."),
  issue: z.string().trim().min(10, "Cuéntanos la falla con al menos 10 caracteres.").max(1000, "Máximo 1 000 caracteres."),
  accessories: z.string().trim().max(300, "Máximo 300 caracteres.").default(""),
  dni: z.string().trim().regex(/^\d{8}$/, "El DNI tiene 8 dígitos."),
  storeId: z.string({ error: "Elige el local donde dejarás el equipo." }).min(1, "Elige el local donde dejarás el equipo."),
});
export type RepairRequestInput = z.infer<typeof repairRequestSchema>;

/** Consulta sin sesión: código y DNI o correo (HU-62, FR-005). */
export const repairLookupSchema = z.object({
  code: z.string().trim().min(1, "Escribe el código de tu reparación.").max(20, "Revisa el código."),
  document: z.string().trim().min(1, "Escribe tu DNI o tu correo.").max(120, "Revisa el dato."),
});
export type RepairLookupInput = z.infer<typeof repairLookupSchema>;

/** Cambio de estado hecho por el taller (HU-63, FR-008, FR-009). */
export const repairStatusSchema = z.object({
  to: z.enum(REPAIR_STATUSES),
  expectedStatus: z.enum(REPAIR_STATUSES),
  note: z.string().trim().max(300, "Máximo 300 caracteres.").optional(),
});

/** Diagnóstico y cotización (HU-64, FR-010). */
export const repairQuoteSchema = z
  .object({
    diagnosis: z.string().trim().min(10, "Describe el diagnóstico con al menos 10 caracteres.").max(1000, "Máximo 1 000 caracteres."),
    parts: z
      .array(z.object({ productId: z.string().min(1), quantity: z.number().int().min(1, "Mínimo 1 unidad.").max(99, "Máximo 99 unidades.") }))
      .max(20, "Máximo 20 repuestos."),
    laborCents: z.number().int("Usa céntimos enteros.").min(0, "No puede ser negativo.").max(1_000_000, "Máximo S/ 10 000.00."),
    estimatedDays: z.number({ error: "Indica el plazo en días." }).int("Usa días completos.").min(1, "Mínimo 1 día.").max(60, "Máximo 60 días."),
  })
  .refine((q) => q.parts.length > 0 || q.laborCents > 0, { message: "Agrega al menos un repuesto o la mano de obra.", path: ["laborCents"] });
export type RepairQuoteInput = z.infer<typeof repairQuoteSchema>;

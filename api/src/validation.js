import { z } from "zod";

export const roles = ["ADMIN", "VET", "CLIENT"];
export const species = ["DOG", "CAT", "OTHER"];
export const text = (label, max = 120, min = 1) => z.string({ error: label + " es obligatorio." })
  .trim().min(min, label + " requiere al menos " + min + " caracteres.").max(max, label + " excede el límite.");
export const id = text("Identificador", 64);
const email = z.email("Escribe un correo válido.").max(254).transform((value) => value.toLowerCase());
export const password = z.string().min(8, "Usa una contraseña de al menos 8 caracteres.")
  .refine((value) => Buffer.byteLength(value, "utf8") <= 72, "La contraseña supera 72 bytes.");
const date = z.iso.date("Escribe una fecha válida.");
const todayInLima = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima", dateStyle: "short" }).format(new Date());
const currentDate = date.refine((value) => value <= todayInLima(), "La fecha no puede ser futura.");
const optionalDate = (schema) => schema.nullish().transform((value) => value ? new Date(value + "T00:00:00.000Z") : null);
export const login = z.strictObject({ email, password: z.string().min(1).refine((value) => Buffer.byteLength(value, "utf8") <= 72) });
export const registration = z.strictObject({ name: text("Nombre", 100, 2), email, password });
export const account = registration.extend({
  role: z.enum(roles),
  specialty: text("Especialidad", 100).optional(),
}).refine((data) => data.role !== "VET" || data.specialty, { path: ["specialty"], message: "La especialidad es obligatoria." });
export const accountUpdate = z.strictObject({
  name: text("Nombre", 100, 2),
  active: z.boolean(),
  specialty: text("Especialidad", 100).optional(),
});
export const pet = z.strictObject({
  name: text("Nombre", 60),
  species: z.enum(species),
  breed: text("Raza", 80).nullish(),
  birthDate: optionalDate(currentDate),
});
export const service = z.strictObject({
  name: text("Nombre", 80, 2),
  description: text("Descripción", 500, 5),
  priceCents: z.number().int().min(0).max(1000000),
  active: z.boolean().default(true),
});
export const slot = z.strictObject({
  vetId: id,
  startsAt: z.iso.datetime({ offset: true }).transform((value) => new Date(value))
    .refine((value) => value > new Date() && value.getTime() % 1800000 === 0,
      "El turno debe ser futuro y empezar en punto o a la media hora."),
});
export const slotUpdate = z.strictObject({ active: z.boolean() });
export const booking = z.strictObject({
  petId: id, serviceId: id, slotId: id, reason: text("Motivo", 500, 3),
});
export const record = z.strictObject({
  diagnosis: text("Diagnóstico", 2000, 3),
  treatment: text("Tratamiento", 2000, 3),
  notes: text("Notas", 2000).nullish(),
  published: z.boolean().default(false),
});
export const vaccination = z.strictObject({
  name: text("Vacuna", 120),
  batch: text("Lote", 80),
  appliedOn: optionalDate(currentDate).refine(Boolean, "Indica la fecha de aplicación."),
  nextDueOn: optionalDate(date),
}).refine((data) => !data.nextDueOn || data.nextDueOn > data.appliedOn, {
  path: ["nextDueOn"], message: "La próxima dosis debe ser posterior a la aplicación.",
});

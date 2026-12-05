import { z } from "zod";

export const contactTopics = ["GENERAL", "SERVICES", "APPOINTMENTS", "ACCOUNT", "SUGGESTIONS", "OTHER"] as const;
export const contactStatuses = ["PENDING", "IN_REVIEW", "RESOLVED"] as const;
export type ContactTopic = (typeof contactTopics)[number];
export type ContactStatus = (typeof contactStatuses)[number];
export const topicLabels: Record<ContactTopic, string> = {
  GENERAL: "Consulta general", SERVICES: "Información de servicios", APPOINTMENTS: "Reservas y citas",
  ACCOUNT: "Problemas con mi cuenta", SUGGESTIONS: "Sugerencias", OTHER: "Otro motivo",
};
export const statusLabels: Record<ContactStatus, string> = { PENDING: "Pendiente", IN_REVIEW: "En revisión", RESOLVED: "Resuelta" };

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Escribe tu nombre completo.").max(100, "Usa hasta 100 caracteres."),
  email: z.string().trim().pipe(z.email("Escribe un correo electrónico válido.").max(254)),
  phone: z.string().trim().max(30).refine((value) => !value || (/^\+?[\d ().-]+$/.test(value) && /^\d{7,15}$/.test(value.replace(/\D/g, ""))), "Escribe un teléfono válido.").transform((value) => value || null),
  topic: z.enum(contactTopics, "Selecciona un motivo."),
  message: z.string().trim().min(15, "Describe tu consulta con al menos 15 caracteres.").max(2000, "Usa hasta 2000 caracteres."),
  consent: z.literal(true, "Confirma el consentimiento para enviar el mensaje."),
});

export type Inquiry = { id: string; name: string; email: string; topic: ContactTopic; status: ContactStatus; receivedAt: string };
export type InquiryDetail = Inquiry & { phone: string | null; message: string; consentAt: string };

import { createHmac } from "node:crypto";
import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { config } from "./config.js";
import { db } from "./db.js";
import { HttpError, parse } from "./errors.js";
import { id, text } from "./validation.js";

export const contact = Router();
export const contactAdmin = Router();

const topic = z.enum(["GENERAL", "SERVICES", "APPOINTMENTS", "ACCOUNT", "SUGGESTIONS", "OTHER"]);
const status = z.enum(["PENDING", "IN_REVIEW", "RESOLVED"]);
const submission = z.strictObject({
  requestId: z.uuid(), name: text("Nombre completo", 100, 2),
  email: z.string().trim().pipe(z.email("Escribe un correo válido.").max(254)).transform((value) => value.toLowerCase()),
  phone: z.string().trim().max(30).refine((value) => /^\+?[\d ().-]+$/.test(value) && /^\d{7,15}$/.test(value.replace(/\D/g, "")), "Escribe un teléfono válido.").nullish(),
  topic, message: text("Mensaje", 2000, 15), consent: z.literal(true, "Confirma el consentimiento para enviar el mensaje."),
});
const filters = z.strictObject({
  q: z.string().trim().max(100).optional(), status: status.optional(), topic: topic.optional(),
  page: z.coerce.number().int().min(1).max(10000).default(1),
});
const duplicateWindow = 10 * 60 * 1000;
const limiter = rateLimit({
  windowMs: duplicateWindow, limit: 15, standardHeaders: "draft-8", legacyHeaders: false,
  message: { error: "Recibimos demasiados intentos. Vuelve a intentarlo en unos minutos." },
});

contact.post("/", limiter, async (req, res) => {
  const { requestId, name, email, phone, topic, message } = parse(submission, req.body);
  const values = { name, email, phone: phone || null, topic, message };
  const fingerprint = createHmac("sha256", config.JWT_SECRET).update(JSON.stringify({
    ...values, phone: values.phone?.replace(/\D/g, "") ?? null,
  })).digest("hex");
  const now = new Date();
  const window = Math.floor(now.getTime() / duplicateWindow);
  const acknowledged = async (tx) => {
    const request = await tx.contactInquiry.findUnique({ where: { requestId }, select: { fingerprint: true } });
    if (request && request.fingerprint !== fingerprint) throw new HttpError(409, "El identificador ya corresponde a otra consulta.");
    return request || tx.contactInquiry.findFirst({
      where: { fingerprint, receivedAt: { gte: new Date(now.getTime() - duplicateWindow) } }, select: { id: true },
    });
  };
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const duplicate = await db.$transaction(async (tx) => {
        if (await acknowledged(tx)) return true;
        await tx.contactInquiry.create({ data: { ...values, requestId, fingerprint, window, consentAt: now } });
        return false;
      }, { isolationLevel: "Serializable" });
      return res.status(duplicate ? 200 : 201).json({ received: true });
    } catch (error) {
      if (attempt === 2 || !["P2002", "P2034"].includes(error.code)) throw error;
    }
  }
});

const summary = { id: true, name: true, email: true, topic: true, status: true, receivedAt: true };
const details = { ...summary, phone: true, message: true, consentAt: true };

contactAdmin.get("/", async (req, res) => {
  const { q, status, topic, page } = parse(filters, req.query);
  const where = {
    status, topic,
    ...(q ? { OR: ["name", "email", "message"].map((field) => ({ [field]: { contains: q, mode: "insensitive" } })) } : {}),
  };
  const pageSize = 20;
  const [items, total] = await db.$transaction([
    db.contactInquiry.findMany({ where, select: summary, orderBy: [{ receivedAt: "desc" }, { id: "desc" }], skip: (page - 1) * pageSize, take: pageSize }),
    db.contactInquiry.count({ where }),
  ]);
  res.json({ items, total, page, pageSize });
});

contactAdmin.get("/:id", async (req, res) => {
  const inquiry = await db.contactInquiry.findUnique({ where: { id: parse(id, req.params.id) }, select: details });
  if (!inquiry) throw new HttpError(404, "Consulta no encontrada.");
  res.json(inquiry);
});

contactAdmin.put("/:id/status", async (req, res) => {
  const data = parse(z.strictObject({ status }), req.body);
  res.json(await db.contactInquiry.update({ where: { id: parse(id, req.params.id) }, data, select: details }));
});

import { Router } from "express";
import { z } from "zod";
import { db } from "./db.js";
import { HttpError, parse } from "./errors.js";
import { id, species, text } from "./validation.js";
import { photoSummary, sendPhoto } from "./private-photos.js";
import { appointmentDetails, availableSlots, dayMs, limaDay, limaStart, requireSlot, isolation } from "./scheduling.js";

export const operations = Router();
const date = z.iso.date();
const statuses = ["BOOKED", "COMPLETED", "CANCELLED"];
const search = z.string().trim().max(100).optional();
const pageField = z.coerce.number().int().min(1).max(10000).default(1);
const pageSize = 20;
const petSummary = {
  id: true, name: true, species: true, breed: true, otherSpecies: true, active: true, photo: photoSummary,
  owner: { select: { id: true, name: true, email: true } },
};
const queryDates = { from: date.optional(), to: date.optional() };
const oneDay = (time) => new Date(+time + dayMs);
const readWhereDates = ({ from, to }) => ({
  gte: from ? limaStart(from) : undefined, lt: to ? oneDay(limaStart(to)) : undefined,
});

operations.get("/appointments", async (req, res) => {
  const query = parse(z.strictObject({
    ...queryDates, status: z.enum(statuses).optional(), serviceId: id.optional(), vetId: id.optional(), page: pageField,
  }), req.query);
  if (query.from && query.to && query.from > query.to) throw new HttpError(400, "Revisa el rango de fechas.");
  const where = {
    status: query.status, serviceId: query.serviceId,
    slot: { vetId: query.vetId, startsAt: readWhereDates(query) },
  };
  const [items, total] = await Promise.all([
    db.appointment.findMany({ where, include: appointmentDetails, orderBy: [{ slot: { startsAt: "desc" } }, { id: "asc" }], skip: (query.page - 1) * pageSize, take: pageSize }),
    db.appointment.count({ where }),
  ]);
  res.json({ items, page: query.page, total, pageSize });
});

operations.get("/appointments/:id/availability", async (req, res) => {
  const visitId = parse(id, req.params.id);
  const query = parse(z.strictObject({ day: date, vetId: id.optional() }), req.query);
  const visit = await db.appointment.findUnique({ where: { id: visitId }, select: { status: true, petId: true, durationMinutes: true } });
  if (!visit) throw new HttpError(404, "Cita no encontrada.");
  if (visit.status !== "BOOKED") throw new HttpError(409, "Solo puedes mover una cita reservada.");
  const start = limaStart(query.day);
  const from = new Date(Math.max(Date.now(), +start - 1));
  res.json(await availableSlots(db, { from, until: oneDay(start), vetId: query.vetId, ...visit, excludeId: visitId }));
});

operations.put("/appointments/:id/assignment", async (req, res) => {
  const visitId = parse(id, req.params.id);
  const { slotId } = parse(z.strictObject({ slotId: id }), req.body);
  const updated = await db.$transaction(async (tx) => {
    const visit = await tx.appointment.findUnique({ where: { id: visitId }, include: { pet: { include: { owner: true } } } });
    if (!visit) throw new HttpError(404, "Cita no encontrada.");
    if (visit.status !== "BOOKED" || !visit.pet.active || !visit.pet.owner.active) {
      throw new HttpError(409, "La cita, la mascota y su titular deben estar activos para cambiar la asignación.");
    }
    await requireSlot(tx, { slotId, durationMinutes: visit.durationMinutes, petId: visit.petId, excludeId: visitId });
    return tx.appointment.update({ where: { id: visitId, status: "BOOKED" }, data: { slotId }, include: appointmentDetails });
  }, isolation);
  res.json(updated);
});

operations.get("/pets", async (req, res) => {
  const filters = z.strictObject({ q: search, ownerId: id.optional(), page: pageField, species: z.enum(species).optional(), active: z.enum(["true", "false"]).optional() });
  const { q, ownerId, page, species: kind, active } = parse(filters, req.query);
  const term = { contains: q, mode: "insensitive" };
  const where = {
    ownerId, species: kind, active: active === undefined ? undefined : active === "true",
    OR: q ? [{ name: term }, { owner: { name: term } }, { owner: { email: term } }] : undefined,
  };
  const [items, total] = await Promise.all([
    db.pet.findMany({ where, select: petSummary, orderBy: [{ name: "asc" }, { id: "asc" }], skip: (page - 1) * pageSize, take: pageSize }),
    db.pet.count({ where }),
  ]);
  res.json({ items, page, total, pageSize });
});

operations.get("/pets/:id/photo", async (req, res) => {
  const petId = parse(id, req.params.id);
  sendPhoto(res, await db.privatePhoto.findUnique({ where: { petId }, select: { content: true } }));
});

function summarize(rows, from, to) {
  const days = new Map();
  for (let time = +from; time <= +to; time += dayMs) {
    const day = limaDay(new Date(time));
    days.set(day, { day, BOOKED: 0, COMPLETED: 0, CANCELLED: 0 });
  }
  const totals = { BOOKED: 0, COMPLETED: 0, CANCELLED: 0 };
  const services = new Map();
  for (const item of rows) {
    days.get(limaDay(item.slot.startsAt))[item.status]++;
    totals[item.status]++;
    services.set(item.service.name, (services.get(item.service.name) || 0) + 1);
  }
  return { activity: Array.from(days.values()), totals, services: Array.from(services, ([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count) };
}

async function activity(from, to) {
  const rows = await db.appointment.findMany({
    where: { slot: { startsAt: { gte: from, lt: oneDay(to) } } },
    select: { status: true, slot: { select: { startsAt: true } }, service: { select: { name: true } } },
  });
  return summarize(rows, from, to);
}

operations.get("/overview", async (_req, res) => {
  const now = new Date();
  const today = limaStart(limaDay(now));
  const [appointmentsToday, vetsActive, clients, pets, upcoming, report] = await Promise.all([
    db.appointment.count({ where: { slot: { startsAt: { gte: today, lt: oneDay(today) } } } }),
    db.vetProfile.count({ where: { user: { active: true } } }),
    db.user.count({ where: { role: "CLIENT" } }),
    db.pet.count(),
    db.appointment.findMany({
      where: { status: "BOOKED", slot: { startsAt: { gte: now } } },
      include: appointmentDetails, orderBy: { slot: { startsAt: "asc" } }, take: 5,
    }),
    activity(new Date(+today - 6 * dayMs), today),
  ]);
  res.json({ appointmentsToday, vetsActive, clients, pets, upcoming, ...report });
});

operations.get("/reports", async (req, res) => {
  const query = parse(z.strictObject(queryDates), req.query);
  const to = limaStart(query.to || limaDay());
  const from = query.from ? limaStart(query.from) : new Date(+to - 29 * dayMs);
  if (from > to || +to - +from >= 93 * dayMs) throw new HttpError(400, "Selecciona un rango de hasta 93 días.");
  res.json(await activity(from, to));
});

const settings = z.strictObject({
  name: text("Nombre", 100, 2), email: z.email().max(254).nullable(),
  phone: text("Teléfono", 40).nullable(), address: text("Dirección", 250).nullable(), hours: text("Horario de atención", 400).nullable(),
});
const settingsFields = { name: true, email: true, phone: true, address: true, hours: true };
operations.get("/settings", async (_req, res) => {
  const value = await db.clinicSettings.findUnique({ where: { id: 1 }, select: settingsFields });
  res.json(value || { name: "PetHouse", email: null, phone: null, address: null, hours: null });
});
operations.put("/settings", async (req, res) => {
  const data = parse(settings, req.body);
  res.json(await db.clinicSettings.upsert({ where: { id: 1 }, create: data, update: data, select: settingsFields }));
});

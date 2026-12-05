import { Router } from "express";
import { z } from "zod";
import { db } from "./db.js";
import { HttpError, parse } from "./errors.js";
import { allow, hashPassword, publicUser } from "./security.js";
import { account, accountUpdate, id, service, slot, slotUpdate } from "./validation.js";
import { contactAdmin } from "./contact-routes.js";
import { operations } from "./admin-operations.js";
import { schedule } from "./admin-schedule.js";
import { changePassword, readProfile, saveProfile, authLimiter } from "./auth-routes.js";
import { appointmentsNear, dayMs, isolation, limaStart, overlaps, step } from "./scheduling.js";
import { photoSummary, sendPhoto } from "./private-photos.js";

export const admin = Router();
admin.use(allow("ADMIN"));
admin.use("/contacts", contactAdmin);
admin.use(operations, schedule);
admin.get("/profile", readProfile);
admin.put("/profile", saveProfile);
admin.put("/profile/password", authLimiter, changePassword);

const userWithVet = { ...publicUser, vet: true, phone: true, photo: photoSummary };

admin.get("/users", async (_req, res) => {
  res.json(await db.user.findMany({ select: userWithVet, orderBy: [{ role: "asc" }, { name: "asc" }] }));
});

admin.get("/users/:id/photo", async (req, res) => {
  const userId = parse(id, req.params.id);
  sendPhoto(res, await db.privatePhoto.findUnique({ where: { userId }, select: { content: true } }));
});

admin.post("/users", async (req, res) => {
  const { name, email, password, role, specialty } = parse(account, req.body);
  const data = { name, email, role, passwordHash: await hashPassword(password) };
  if (role === "VET") data.vet = { create: { specialty } };
  res.status(201).json(await db.user.create({ data, select: userWithVet }));
});

admin.put("/users/:id", async (req, res) => {
  const userId = parse(id, req.params.id);
  const { name, email, active, specialty } = parse(accountUpdate, req.body);
  if (!active && userId === req.user.id) throw new HttpError(409, "Tu propia cuenta debe permanecer activa.");
  const updated = await db.$transaction(async (tx) => {
    const user = await tx.user.findUnique({ where: { id: userId }, select: userWithVet });
    if (!user) throw new HttpError(404, "Cuenta no encontrada.");
    if (!active && user.role === "ADMIN" && await tx.user.count({ where: { role: "ADMIN", active: true } }) <= 1) {
      throw new HttpError(409, "Debe quedar al menos una cuenta administradora activa.");
    }
    if (!active && user.vet && await tx.appointment.count({
      where: { status: "BOOKED", slot: { vetId: user.vet.id } },
    })) throw new HttpError(409, "Cancela o atiende las citas pendientes antes de desactivar al veterinario.");
    if (email && email !== user.email && await tx.externalIdentity.findFirst({ where: { userId }, select: { userId: true } })) {
      throw new HttpError(409, "El correo de una cuenta vinculada a un proveedor externo se gestiona por su identidad original.");
    }
    const data = { name, email, active };
    if (user.vet && specialty) data.vet = { update: { specialty } };
    return tx.user.update({ where: { id: userId }, data, select: userWithVet });
  }, isolation);
  res.json(updated);
});

admin.get("/services", async (_req, res) => res.json(await db.service.findMany({ orderBy: { name: "asc" } })));

admin.post("/services", async (req, res) => {
  const data = parse(service, req.body);
  res.status(201).json(await db.service.create({ data }));
});

admin.put("/services/:id", async (req, res) => {
  const data = parse(service, req.body);
  res.json(await db.service.update({ where: { id: parse(id, req.params.id) }, data }));
});

const slotDetails = {
  vet: { select: { id: true, specialty: true, user: { select: { name: true } } } },
  appointments: { where: { status: "BOOKED" }, select: { id: true } },
};

admin.get("/slots", async (req, res) => {
  const { vetId, from, to } = parse(z.strictObject({
    vetId: id.optional(), from: z.iso.date().optional(), to: z.iso.date().optional(),
  }), req.query);
  if (from && to && from > to) throw new HttpError(400, "Revisa el rango de fechas.");
  const now = new Date();
  const start = from && limaStart(from) > now ? limaStart(from) : now;
  const through = to ? new Date(+limaStart(to) + dayMs) : new Date(+start + 7 * dayMs);
  if (+through - +start > 31 * dayMs) throw new HttpError(400, "Consulta hasta 31 días de turnos.");
  const slots = await db.slot.findMany({
    where: { vetId, startsAt: { gte: start, lt: through } }, include: slotDetails, orderBy: { startsAt: "asc" },
  });
  const visits = slots.length ? await appointmentsNear(db, +start, +through) : [];
  res.json(slots.map((slot) => ({ ...slot, appointments: visits
    .filter((visit) => visit.slot.vetId === slot.vetId && overlaps(visit, +slot.startsAt, +slot.startsAt + step))
    .map(({ id }) => ({ id })) })));
});

admin.post("/slots", async (req, res) => {
  const data = parse(slot, req.body);
  const created = await db.$transaction(async (tx) => {
    if (!await tx.vetProfile.findFirst({ where: { id: data.vetId, user: { active: true } } })) {
      throw new HttpError(404, "Veterinario activo no encontrado.");
    }
    return tx.slot.create({ data, include: slotDetails });
  }, isolation);
  res.status(201).json(created);
});

admin.put("/slots/:id", async (req, res) => {
  const slotId = parse(id, req.params.id);
  const { active } = parse(slotUpdate, req.body);
  const updated = await db.$transaction(async (tx) => {
    const current = await tx.slot.findUnique({ where: { id: slotId }, include: { vet: { include: { user: true } } } });
    if (!current) throw new HttpError(404, "Turno no encontrado.");
    if (current.startsAt <= new Date()) throw new HttpError(409, "El turno ya empezó.");
    if (active && !current.vet.user.active) throw new HttpError(409, "El veterinario está inactivo.");
    if (!active) {
      const from = +current.startsAt;
      const visits = await appointmentsNear(tx, from, from + step);
      if (visits.some((item) => item.slot.vetId === current.vetId && overlaps(item, from, from + step))) {
        throw new HttpError(409, "Reprograma o cancela la cita antes de cerrar el turno.");
      }
    }
    return tx.slot.update({ where: { id: slotId }, data: { active }, include: slotDetails });
  }, isolation);
  res.json(updated);
});

import { Router } from "express";
import { z } from "zod";
import { db } from "./db.js";
import { HttpError, parse } from "./errors.js";
import { allow } from "./security.js";
import { availabilityQuery, booking, id, pet, publication, record, vaccination } from "./validation.js";
import { appointmentDetails, availableSlots, isolation, requireSlot } from "./scheduling.js";
import { photoInput, photoSummary, preparePhoto, savePhoto, sendPhoto } from "./private-photos.js";

export const care = Router();
const client = allow("CLIENT");
const vet = allow("VET");
const cancellationLead = 2 * 60 * 60 * 1000;
const clientRecord = {
  id: true, diagnosis: true, treatment: true, instructions: true, updatedAt: true,
  vaccinations: { orderBy: { appliedOn: "desc" } },
};
const vetRecord = { ...clientRecord, notes: true, published: true };

function appointmentScope(user) {
  if (user.role === "CLIENT") return { pet: { ownerId: user.id } };
  if (user.role === "VET") return { slot: { vet: { userId: user.id } } };
  return {};
}

async function scopedAppointment(tx, appointmentId, user) {
  const appointment = await tx.appointment.findFirst({
    where: { id: appointmentId, ...appointmentScope(user) },
    include: { slot: true, record: true },
  });
  if (!appointment) throw new HttpError(404, "Cita no encontrada.");
  return appointment;
}

care.get("/vet/profile", vet, async (req, res) => {
  const profile = await db.vetProfile.findUnique({ where: { userId: req.user.id }, select: { specialty: true, user: { select: { passwordHash: true, createdAt: true } } } });
  if (!profile) throw new HttpError(404, "Tu cuenta no tiene un perfil veterinario autorizado.");
  res.json({ ...req.user, specialty: profile.specialty, hasLocalPassword: Boolean(profile.user.passwordHash), createdAt: profile.user.createdAt });
});

care.get("/vet/profile/photo", vet, async (req, res) => {
  sendPhoto(res, await db.privatePhoto.findUnique({ where: { userId: req.user.id }, select: { content: true } }));
});

care.put("/vet/profile/photo", vet, async (req, res) => {
  const { image } = parse(z.strictObject({ image: photoInput.refine((value) => value !== undefined, "Selecciona el cambio de fotografía.") }), req.body);
  const content = await preparePhoto(image);
  const userId = req.user.id;
  const photo = await db.$transaction(async (tx) => {
    if (!await tx.vetProfile.findUnique({ where: { userId }, select: { id: true } })) throw new HttpError(404, "Perfil veterinario no encontrado.");
    await savePhoto(tx, { userId }, content);
    return tx.privatePhoto.findUnique({ where: { userId }, select: { updatedAt: true } });
  });
  res.json({ photo });
});

care.get("/pets", allow("CLIENT", "VET"), async (req, res) => {
  const where = req.user.role === "CLIENT"
    ? { ownerId: req.user.id }
    : { appointments: { some: { status: { not: "CANCELLED" }, ...appointmentScope(req.user) } } };
  res.json(await db.pet.findMany({ where, orderBy: [{ active: "desc" }, { name: "asc" }],
    include: { owner: { select: { name: true } }, photo: photoSummary },
  }));
});

care.post("/pets", client, async (req, res) => {
  const { image, ...data } = parse(pet, req.body);
  const content = await preparePhoto(image);
  const saved = await db.pet.create({
    data: { ...data, ownerId: req.user.id, ...(content ? { photo: { create: { content } } } : {}) },
    include: { photo: photoSummary },
  });
  res.status(201).json(saved);
});

care.put("/pets/:id", client, async (req, res) => {
  const petId = parse(id, req.params.id);
  const { image, ...data } = parse(pet, req.body);
  if (data.species !== "OTHER") data.otherSpecies = null;
  if (data.birthDate) data.approximateAgeMonths = null;
  const content = await preparePhoto(image);
  const saved = await db.$transaction(async (tx) => {
    const updated = await tx.pet.update({ where: { id: petId, ownerId: req.user.id, active: true }, data });
    await savePhoto(tx, { petId }, content);
    return { ...updated, photo: await tx.privatePhoto.findUnique({ where: { petId }, select: { updatedAt: true } }) };
  });
  res.json(saved);
});

care.get("/pets/:id/photo", allow("CLIENT", "VET"), async (req, res) => {
  const petId = parse(id, req.params.id);
  const where = req.user.role === "CLIENT" ? { ownerId: req.user.id }
    : { appointments: { some: { status: { not: "CANCELLED" }, ...appointmentScope(req.user) } } };
  sendPhoto(res, await db.privatePhoto.findFirst({ where: { petId, pet: where }, select: { content: true } }));
});

care.delete("/pets/:id", client, async (req, res) => {
  const petId = parse(id, req.params.id);
  await db.$transaction(async (tx) => {
    const ownerId = req.user.id;
    if (!await tx.pet.findFirst({ where: { id: petId, ownerId, active: true } })) {
      throw new HttpError(404, "Mascota activa no encontrada.");
    }
    if (await tx.appointment.count({ where: { petId, status: "BOOKED", slot: { startsAt: { gte: new Date() } } } })) {
      throw new HttpError(409, "Resuelve las próximas citas antes de archivar la mascota.");
    }
    await tx.pet.update({ where: { id: petId }, data: { active: false } });
  }, isolation);
  res.status(204).end();
});

care.get("/slots", client, async (req, res) => {
  const { serviceId, petId } = parse(availabilityQuery, req.query);
  const [service, owned] = await Promise.all([
    serviceId && db.service.findFirst({ where: { id: serviceId, active: true }, select: { durationMinutes: true } }),
    petId && db.pet.findFirst({ where: { id: petId, ownerId: req.user.id, active: true }, select: { id: true } }),
  ]);
  if (serviceId && !service) throw new HttpError(404, "Servicio activo no encontrado.");
  if (petId && !owned) throw new HttpError(404, "Mascota activa no encontrada.");
  res.json(await availableSlots(db, { durationMinutes: service?.durationMinutes, petId }));
});

care.get("/appointments", async (req, res) => {
  const include = { ...appointmentDetails };
  if (req.user.role === "VET") include.record = { select: vetRecord };
  res.json(await db.appointment.findMany({
    where: appointmentScope(req.user), include, orderBy: { slot: { startsAt: "desc" } },
  }));
});

care.post("/appointments", client, async (req, res) => {
  const { expectedPriceCents, expectedDurationMinutes, ...data } = parse(booking, req.body);
  const appointment = await db.$transaction(async (tx) => {
    const ownedPet = await tx.pet.findFirst({ where: { id: data.petId, ownerId: req.user.id, active: true } });
    if (!ownedPet) throw new HttpError(404, "Mascota activa no encontrada.");
    const service = await tx.service.findFirst({ where: { id: data.serviceId, active: true }, select: { priceCents: true, durationMinutes: true } });
    if (!service) throw new HttpError(404, "Servicio activo no encontrado.");
    if (expectedPriceCents !== undefined && expectedPriceCents !== service.priceCents) {
      const message = "El precio del servicio cambió. Revisa el importe actualizado antes de confirmar.";
      throw new HttpError(409, message, [{ field: "priceCents", message }]);
    }
    if (expectedDurationMinutes !== undefined && expectedDurationMinutes !== service.durationMinutes) {
      const message = "La duración del servicio cambió. Selecciona un horario para la nueva duración.";
      throw new HttpError(409, message, [{ field: "durationMinutes", message }]);
    }
    await requireSlot(tx, { ...data, durationMinutes: service.durationMinutes });
    return tx.appointment.create({ data: { ...data, ...service }, include: appointmentDetails });
  }, isolation);
  res.status(201).json(appointment);
});

care.post("/appointments/:id/cancel", allow("CLIENT", "ADMIN"), async (req, res) => {
  const appointmentId = parse(id, req.params.id);
  await db.$transaction(async (tx) => {
    const appointment = await scopedAppointment(tx, appointmentId, req.user);
    if (appointment.status !== "BOOKED") throw new HttpError(409, "Solo puedes cancelar una cita reservada.");
    if (req.user.role === "CLIENT" && appointment.slot.startsAt.getTime() - Date.now() < cancellationLead) {
      throw new HttpError(409, "Cancela con al menos dos horas de anticipación. Contacta a la clínica si necesitas ayuda.");
    }
    await tx.appointment.update({ where: { id: appointmentId, status: "BOOKED" }, data: { status: "CANCELLED" } });
  }, isolation);
  res.status(204).end();
});

care.get("/history", allow("CLIENT", "VET"), async (req, res) => {
  const clientAccess = req.user.role === "CLIENT";
  const where = { status: "COMPLETED", ...appointmentScope(req.user) };
  where.record = clientAccess ? { is: { published: true } } : { isNot: null };
  res.json(await db.appointment.findMany({
    where, include: { ...appointmentDetails, record: { select: clientAccess ? clientRecord : vetRecord } },
    orderBy: { slot: { startsAt: "desc" } },
  }));
});

care.put("/appointments/:id/record", vet, async (req, res) => {
  const appointmentId = parse(id, req.params.id);
  const data = parse(record, req.body);
  const chart = await db.$transaction(async (tx) => {
    const appointment = await scopedAppointment(tx, appointmentId, req.user);
    if (appointment.status === "CANCELLED" || appointment.slot.startsAt > new Date()) {
      throw new HttpError(409, "El registro está disponible desde el inicio de una cita vigente.");
    }
    const updated = await tx.clinicalRecord.upsert({
      where: { appointmentId }, create: { ...data, appointmentId }, update: data, select: vetRecord,
    });
    if (appointment.status === "BOOKED") {
      await tx.appointment.update({ where: { id: appointmentId, status: "BOOKED" }, data: { status: "COMPLETED" } });
    }
    return updated;
  }, isolation);
  res.json(chart);
});

care.post("/appointments/:id/vaccinations", vet, async (req, res) => {
  const appointmentId = parse(id, req.params.id);
  const data = parse(vaccination, req.body);
  const appointment = await scopedAppointment(db, appointmentId, req.user);
  if (appointment.status !== "COMPLETED" || !appointment.record) throw new HttpError(409, "Guarda el historial de la consulta antes de registrar una vacuna.");
  res.status(201).json(await db.vaccination.create({ data: { ...data, recordId: appointment.record.id } }));
});

care.put("/appointments/:id/publication", vet, async (req, res) => {
  const appointmentId = parse(id, req.params.id);
  const { published } = parse(publication, req.body);
  const chart = await db.$transaction(async (tx) => {
    const appointment = await scopedAppointment(tx, appointmentId, req.user);
    if (appointment.status !== "COMPLETED" || !appointment.record) throw new HttpError(409, "Guarda la atención antes de cambiar su publicación.");
    return tx.clinicalRecord.update({ where: { appointmentId }, data: { published }, select: vetRecord });
  }, isolation);
  res.json(chart);
});

care.get("/dashboard", async (req, res) => {
  const scope = appointmentScope(req.user);
  const [booked, completed, cancelled] = await Promise.all(["BOOKED", "COMPLETED", "CANCELLED"].map((status) =>
    db.appointment.count({ where: { ...scope, status } }),
  ));
  const stats = { booked, completed, cancelled };
  if (req.user.role === "ADMIN") {
    const [users, veterinarians, pets] = await Promise.all([
      db.user.count({ where: { active: true } }),
      db.vetProfile.count({ where: { user: { active: true } } }),
      db.pet.count({ where: { active: true } }),
    ]);
    Object.assign(stats, { users, veterinarians, pets });
  } else if (req.user.role === "CLIENT") {
    stats.pets = await db.pet.count({ where: { active: true, ownerId: req.user.id } });
  }
  res.json(stats);
});

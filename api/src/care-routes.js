import { Router } from "express";
import { db } from "./db.js";
import { HttpError, parse } from "./errors.js";
import { allow } from "./security.js";
import { booking, id, pet, record, slotDurationMinutes, vaccination } from "./validation.js";

export const care = Router();
const client = allow("CLIENT");
const vet = allow("VET");
const isolation = { isolationLevel: "Serializable" };
const cancellationLead = 2 * 60 * 60 * 1000;
const vetSummary = { id: true, specialty: true, user: { select: { name: true } } };
const appointmentDetails = {
  pet: { select: { id: true, name: true, species: true, owner: { select: { name: true } } } },
  service: { select: { name: true } },
  slot: { select: { startsAt: true, vet: { select: vetSummary } } },
};
const clientRecord = {
  id: true, diagnosis: true, treatment: true, updatedAt: true,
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

care.get("/pets", allow("CLIENT", "VET"), async (req, res) => {
  const where = req.user.role === "CLIENT"
    ? { ownerId: req.user.id }
    : { appointments: { some: { status: { not: "CANCELLED" }, ...appointmentScope(req.user) } } };
  res.json(await db.pet.findMany({ where, orderBy: [{ active: "desc" }, { name: "asc" }],
    include: { owner: { select: { name: true } } },
  }));
});

care.post("/pets", client, async (req, res) => {
  const data = parse(pet, req.body);
  res.status(201).json(await db.pet.create({ data: { ...data, ownerId: req.user.id } }));
});

care.put("/pets/:id", client, async (req, res) => {
  const data = parse(pet, req.body);
  if (data.species !== "OTHER") data.otherSpecies = null;
  if (data.birthDate) data.approximateAgeMonths = null;
  res.json(await db.pet.update({
    where: { id: parse(id, req.params.id), ownerId: req.user.id, active: true }, data,
  }));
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

care.get("/slots", client, async (_req, res) => {
  const available = await db.slot.findMany({
    where: { active: true, startsAt: { gt: new Date() }, vet: { user: { active: true } },
      appointments: { none: { status: { in: ["BOOKED", "COMPLETED"] } } },
    },
    select: { id: true, startsAt: true, vet: { select: vetSummary } },
    orderBy: { startsAt: "asc" },
  });
  res.json(available.map((slot) => ({ ...slot, durationMinutes: slotDurationMinutes })));
});

care.get("/appointments", async (req, res) => {
  const include = { ...appointmentDetails };
  if (req.user.role === "VET") include.record = { select: vetRecord };
  res.json(await db.appointment.findMany({
    where: appointmentScope(req.user), include, orderBy: { slot: { startsAt: "desc" } },
  }));
});

care.post("/appointments", client, async (req, res) => {
  const { expectedPriceCents, ...data } = parse(booking, req.body);
  const appointment = await db.$transaction(async (tx) => {
    const ownedPet = await tx.pet.findFirst({ where: { id: data.petId, ownerId: req.user.id, active: true } });
    if (!ownedPet) throw new HttpError(404, "Mascota activa no encontrada.");
    const service = await tx.service.findFirst({ where: { id: data.serviceId, active: true }, select: { priceCents: true } });
    if (!service) throw new HttpError(404, "Servicio activo no encontrado.");
    if (expectedPriceCents !== undefined && expectedPriceCents !== service.priceCents) {
      const message = "El precio del servicio cambió. Revisa el importe actualizado antes de confirmar.";
      throw new HttpError(409, message, [{ field: "priceCents", message }]);
    }
    const slot = await tx.slot.findFirst({
      where: { id: data.slotId, active: true, startsAt: { gt: new Date() }, vet: { user: { active: true } } },
    });
    if (!slot) throw new HttpError(409, "El turno ya no está disponible.");
    if (await tx.appointment.findFirst({
      where: {
        status: { in: ["BOOKED", "COMPLETED"] },
        OR: [{ slotId: data.slotId }, { petId: data.petId, slot: { startsAt: slot.startsAt } }],
      },
    })) throw new HttpError(409, "El turno o la mascota ya tienen una cita en ese horario.");
    const created = await tx.appointment.create({ data, include: appointmentDetails });
    return { ...created, priceCents: service.priceCents, durationMinutes: slotDurationMinutes };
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
  if (!appointment.record) throw new HttpError(409, "Guarda el historial de la consulta antes de registrar una vacuna.");
  res.status(201).json(await db.vaccination.create({ data: { ...data, recordId: appointment.record.id } }));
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

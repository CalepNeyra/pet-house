import { HttpError } from "./errors.js";
import { slotDurationMinutes } from "./validation.js";

export const step = slotDurationMinutes * 60_000;
export const maxDuration = 180 * 60_000;
export const liveStatuses = ["BOOKED", "COMPLETED"];
export const isolation = { isolationLevel: "Serializable" };
export const vetSummary = { id: true, specialty: true, user: { select: { name: true } } };
export const appointmentDetails = {
  pet: { select: { id: true, name: true, species: true, photo: { select: { updatedAt: true } }, owner: { select: { name: true } } } },
  service: { select: { id: true, name: true } },
  slot: { select: { id: true, startsAt: true, vet: { select: vetSummary } } },
};
export const limaDay = (value = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima" }).format(value);
export const limaStart = (day) => new Date(day + "T05:00:00Z");
export const dayMs = 86_400_000;
export const endTime = (startsAt, minutes) => +startsAt + minutes * 60_000;
const slotKey = (vetId, startsAt) => vetId + ":" + +startsAt;

export async function appointmentsNear(db, from, to, where = {}) {
  return db.appointment.findMany({
    where: { ...where, status: { in: liveStatuses }, slot: { startsAt: { gt: new Date(from - maxDuration), lt: new Date(to) } } },
    select: { id: true, durationMinutes: true, petId: true, slot: { select: { vetId: true, startsAt: true } } },
  });
}

export function overlaps(visit, from, to) {
  const startsAt = +visit.slot.startsAt;
  return startsAt < to && endTime(startsAt, visit.durationMinutes) > from;
}

export async function availableSlots(db, { durationMinutes = slotDurationMinutes, from = new Date(), until, vetId, petId, excludeId } = {}) {
  const rows = await db.slot.findMany({
    where: { active: true, startsAt: { gt: from, lt: until ? new Date(+until + maxDuration) : undefined }, vetId,
      vet: { user: { active: true } } },
    select: { id: true, vetId: true, startsAt: true, vet: { select: vetSummary } },
    orderBy: { startsAt: "asc" },
  });
  if (!rows.length) return [];
  const schedule = new Set(rows.map((item) => slotKey(item.vetId, item.startsAt)));
  const visits = await appointmentsNear(db, +from, +rows.at(-1).startsAt + maxDuration, {
    id: excludeId ? { not: excludeId } : undefined,
  });
  const occupied = new Set();
  for (const item of visits) {
    for (let time = +item.slot.startsAt; time < endTime(item.slot.startsAt, item.durationMinutes); time += step) {
      occupied.add(slotKey(item.slot.vetId, time));
      if (item.petId === petId) occupied.add(slotKey(petId + ":pet", time));
    }
  }
  return rows.filter((item) => {
    if (until && item.startsAt >= until) return false;
    for (let time = +item.startsAt; time < endTime(item.startsAt, durationMinutes); time += step) {
      const key = slotKey(item.vetId, time);
      if (!schedule.has(key) || occupied.has(key) || (petId && occupied.has(slotKey(petId + ":pet", time)))) return false;
    }
    return true;
  }).map(({ vetId: _, ...item }) => ({ ...item, durationMinutes }));
}

export async function requireSlot(tx, { slotId, durationMinutes, petId, excludeId }) {
  const slot = await tx.slot.findFirst({
    where: { id: slotId, active: true, startsAt: { gt: new Date() }, vet: { user: { active: true } } },
  });
  if (!slot) throw new HttpError(409, "El turno ya no está disponible.");
  const from = +slot.startsAt;
  const to = endTime(slot.startsAt, durationMinutes);
  const [cells, visits] = await Promise.all([
    tx.slot.count({ where: { vetId: slot.vetId, active: true, startsAt: { gte: slot.startsAt, lt: new Date(to) } } }),
    appointmentsNear(tx, from, to, { id: excludeId ? { not: excludeId } : undefined }),
  ]);
  if (cells !== Math.ceil(durationMinutes / slotDurationMinutes)) throw new HttpError(409, "El horario no cubre la duración de la atención.");
  if (visits.some((item) => (item.petId === petId || item.slot.vetId === slot.vetId) && overlaps(item, from, to))) {
    throw new HttpError(409, "El turno o la mascota ya tienen una cita en ese horario.");
  }
  return slot;
}

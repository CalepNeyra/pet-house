import type { Appointment } from "./api";

const root = "/panel/cliente";
export const portalPaths = {
  home: root, pets: root + "/mascotas", addPet: root + "/mascotas/nueva", appointments: root + "/citas",
  booking: root + "/citas/reservar", history: root + "/historial", vaccines: root + "/vacunas", profile: root + "/perfil",
};
export const petPath = (id: string) => portalPaths.pets + "/" + encodeURIComponent(id);
export function clientBookingPath(petId?: string, serviceId?: string) {
  const params = new URLSearchParams({ reserva: "1" });
  if (petId) params.set("mascota", petId);
  if (serviceId) params.set("servicio", serviceId);
  return portalPaths.booking + "?" + params;
}

const limaDate = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima", dateStyle: "short" });
export const limaDay = (value: Date | string) => limaDate.format(new Date(value));
const starts = (visit: Appointment) => Date.parse(visit.slot.startsAt);
export const newestVisits = (visits: Appointment[]) => [...visits].sort((a, b) => starts(b) - starts(a));
export const upcomingVisits = (visits: Appointment[], now = Date.now()) => visits.filter((visit) => visit.status === "BOOKED" && starts(visit) > now).sort((a, b) => starts(a) - starts(b));
export const canCancelVisit = (visit: Appointment, now = Date.now()) => visit.status === "BOOKED" && starts(visit) - now >= 120 * 60_000;

export function visitGroups(visits: Appointment[], now = Date.now()) {
  return {
    upcoming: upcomingVisits(visits, now),
    past: newestVisits(visits.filter((visit) => visit.status === "COMPLETED" || (visit.status === "BOOKED" && starts(visit) <= now))),
    cancelled: newestVisits(visits.filter((visit) => visit.status === "CANCELLED")),
  };
}

export function vaccineEntries(history: Appointment[], today = limaDay(new Date())) {
  const entries = history.flatMap((visit) => (visit.record?.vaccinations ?? []).map((vaccine) => ({ vaccine, visit })))
    .sort((a, b) => b.vaccine.appliedOn.localeCompare(a.vaccine.appliedOn));
  const latestApplied = new Map<string, string>();
  return entries.map(({ vaccine, visit }) => {
    const key = JSON.stringify([visit.pet.id, vaccine.name.trim().toLocaleLowerCase("es-PE")]);
    const date = vaccine.appliedOn.slice(0, 10);
    const prior = latestApplied.get(key);
    if (!prior) latestApplied.set(key, date);
    const next = vaccine.nextDueOn?.slice(0, 10);
    const status = prior && prior > date ? "Registro anterior" : !next ? "Aplicada" : next < today ? "Vencida" : next === today ? "Para hoy" : "Programada";
    return { vaccine, visit, status };
  });
}

export function dashboardVaccines(history: Appointment[], activePetIds: ReadonlySet<string>, today = limaDay(new Date())) {
  const end = new Date(Date.parse(today) + 30 * 86_400_000).toISOString().slice(0, 10);
  const seen = new Set<string>();
  const reminders = vaccineEntries(history.filter((visit) => activePetIds.has(visit.pet.id)), today).filter(({ status, vaccine, visit }) => {
    const due = vaccine.nextDueOn?.slice(0, 10);
    if (!due || due > end || status === "Registro anterior") return false;
    const key = JSON.stringify([visit.pet.id, vaccine.name.trim().toLocaleLowerCase("es-PE"), due]);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  reminders.sort((a, b) => (a.vaccine.nextDueOn ?? "").localeCompare(b.vaccine.nextDueOn ?? ""));
  const pending = reminders.filter(({ status }) => status === "Vencida" || status === "Para hoy");
  return { pending, reminders };
}

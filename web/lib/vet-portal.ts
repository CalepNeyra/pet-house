import type { Appointment } from "./api";
import { limaDay } from "./client-portal";

const root = "/panel/veterinario";
export const vetPaths = {
  home: root, agenda: root + "/agenda", patients: root + "/pacientes", consultations: root + "/consultas",
  history: root + "/historial", vaccines: root + "/vacunacion", profile: root + "/perfil",
};
export const vetPatientPath = (id: string) => vetPaths.patients + "/" + encodeURIComponent(id);
export const vetConsultationPath = (id: string) => vetPaths.consultations + "/" + encodeURIComponent(id);
export const canAttend = (visit: Appointment, now = Date.now()) => visit.status !== "CANCELLED" && Date.parse(visit.slot.startsAt) <= now;

export function vetVisitGroups(visits: Appointment[], now = new Date()) {
  const today = limaDay(now);
  const ordered = [...visits].sort((a, b) => a.slot.startsAt.localeCompare(b.slot.startsAt));
  return {
    today: ordered.filter((item) => limaDay(item.slot.startsAt) === today),
    pending: ordered.filter((item) => item.status === "BOOKED" && canAttend(item, now.getTime())),
    attended: ordered.filter((item) => item.status === "COMPLETED").reverse(),
    upcoming: ordered.filter((item) => item.status === "BOOKED" && Date.parse(item.slot.startsAt) > now.getTime()),
  };
}

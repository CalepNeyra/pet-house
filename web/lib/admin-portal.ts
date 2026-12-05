import type { Appointment, Pet, Service } from "./api";

export const adminHome = "/panel/administracion";
export function adminPath(section: string) { return section ? adminHome + "/" + section : adminHome; }

export type AdminService = Service & { durationMinutes: number };
export type AdminVisit = Appointment & { durationMinutes: number; service: { id: string; name: string } };
export type AdminPet = Pick<Pet, "id" | "name" | "species" | "breed" | "otherSpecies" | "active" | "photo"> & { owner: { id: string; name: string; email: string } };
export type Page<T> = { items: T[]; page: number; total: number; pageSize: number };
export type Activity = Record<Appointment["status"], number> & { day: string };
export type Report = { activity: Activity[]; totals: Omit<Activity, "day">; services: { name: string; count: number }[] };
export type Overview = Report & { appointmentsToday: number; vetsActive: number; clients: number; pets: number; upcoming: AdminVisit[] };
export type Settings = { name: string; email: string | null; phone: string | null; address: string | null; hours: string | null };
export function query(filters: Record<string, string | number>) {
  return new URLSearchParams(Object.entries(filters).filter(([, value]) => value !== "").map(([key, value]) => [key, String(value)])).toString();
}

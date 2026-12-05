export type Role = "ADMIN" | "VET" | "CLIENT";
export type PhotoRef = { updatedAt: string };
export type User = { id: string; name: string; email: string; role: Role; active: boolean; photo?: PhotoRef | null };
export type Vet = { id: string; specialty: string; user: { name: string } };
export type AdminUser = User & { phone?: string | null; vet?: { id: string; specialty: string } | null };
export const species = ["DOG", "CAT", "RABBIT", "BIRD", "RODENT", "OTHER"] as const;
export type Species = (typeof species)[number];
export type Pet = {
  id: string; name: string; species: Species; breed: string | null; birthDate: string | null; active: boolean;
  otherSpecies?: string | null; sex?: "MALE" | "FEMALE" | null; approximateAgeMonths?: number | null;
  weightKg?: number | null; sterilized?: boolean | null; ownerNotes?: string | null; owner?: { name: string }; photo?: PhotoRef | null;
};
export type Service = { id: string; name: string; description: string; priceCents: number; active: boolean };
export type PublicService = Service & { durationMinutes: number };
export type Slot = { id: string; startsAt: string; vet: Vet; active?: boolean; appointments?: { id: string }[] };
export type Vaccine = { id: string; name: string; batch: string; appliedOn: string; nextDueOn: string | null };
export type Clinical = { id: string; diagnosis: string; treatment: string; instructions?: string | null; notes?: string | null; published?: boolean; updatedAt: string; vaccinations: Vaccine[] };
export type Appointment = {
  id: string; status: "BOOKED" | "CANCELLED" | "COMPLETED"; reason: string;
  pet: Pick<Pet, "id" | "name" | "species" | "photo"> & { owner: { name: string } };
  service: { name: string };
  slot: Pick<Slot, "startsAt" | "vet">;
  record?: Clinical | null;
};
export type BookingReceipt = Appointment & { priceCents: number; durationMinutes: number };
export type Stats = { booked: number; completed: number; cancelled: number; pets?: number; users?: number; veterinarians?: number };

export const rolePath: Record<Role, string> = { CLIENT: "cliente", VET: "veterinario", ADMIN: "administracion" };
export const roleLabel: Record<Role, string> = { CLIENT: "Cliente", VET: "Veterinario", ADMIN: "Administrador" };
export const speciesLabel: Record<Species, string> = { DOG: "Perro", CAT: "Gato", RABBIT: "Conejo", BIRD: "Ave", RODENT: "Roedor", OTHER: "Otra especie" };
export const statuses = { BOOKED: "Reservada", COMPLETED: "Atendida", CANCELLED: "Cancelada" };

export class ApiError extends Error {
  constructor(message: string, readonly status: number, readonly details?: { field: string; message: string }[]) { super(message); }
}

export async function api<T>(path: string, method = "GET", body?: unknown, signal?: AbortSignal): Promise<T> {
  let response: Response;
  try {
    response = await fetch("/api" + path, {
      method, signal, credentials: "same-origin", cache: "no-store",
      ...(body !== undefined ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError("No pudimos conectar con Pet House. Intenta de nuevo.", 0);
  }
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) {
    throw new ApiError(data?.error || "Pet House no está disponible en este momento.", response.status, Array.isArray(data?.details) ? data.details : undefined);
  }
  return data as T;
}

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "No se pudo completar la operación.";
}

const localDateTime = new Intl.DateTimeFormat("es-PE", {
  dateStyle: "medium", timeStyle: "short", timeZone: "America/Lima",
});
const calendarDate = new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeZone: "UTC" });
const soles = new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" });

export const showDateTime = (value: string) => localDateTime.format(new Date(value));
export const showDate = (value: string) => calendarDate.format(new Date(value));
export const showPrice = (cents: number) => soles.format(cents / 100);

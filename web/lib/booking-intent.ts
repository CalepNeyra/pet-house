import { rolePath, type Role } from "./api";

export type BookingIntent = { serviceId?: string };
export type BookingQuery = Record<string, string | string[] | undefined>;

export function readBookingIntent({ reserva, servicio }: BookingQuery): BookingIntent | null {
  if (reserva !== "1") return null;
  return typeof servicio === "string" && servicio.length > 0 && servicio.length <= 64 ? { serviceId: servicio } : {};
}

export function bookingAuthHref(path: "/ingresar" | "/registro", booking: BookingIntent | null) {
  return withBooking(path, booking);
}

export function panelAfterAuth(role: Role, booking: BookingIntent | null) {
  return withBooking("/panel/" + rolePath[role], role === "CLIENT" ? booking : null);
}

function withBooking(path: string, booking: BookingIntent | null) {
  if (!booking) return path;
  const params = new URLSearchParams({ reserva: "1" });
  if (booking.serviceId) params.set("servicio", booking.serviceId);
  return path + "?" + params;
}

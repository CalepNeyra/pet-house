import { notFound, redirect } from "next/navigation";
import { BookingFlow } from "@/components/client-portal/booking";
import { ClientHome, ClientAppointments, ClientClinical } from "@/components/client-portal/care";
import { ClientPets, ClientPet } from "@/components/client-portal/pets";
import { PetForm } from "@/components/client-portal/pet-form";
import { ClientProfile } from "@/components/client-portal/profile";
import { bookingAuthHref, readBookingIntent, type BookingQuery } from "@/lib/booking-intent";
import { clientBookingPath } from "@/lib/client-portal";
import { requirePortalRole } from "@/lib/server-session";

export default async function Page({ params, searchParams }: {
  params: Promise<{ section?: string[] }>; searchParams: Promise<BookingQuery>;
}) {
  const { section = [] } = await params;
  const query = await searchParams;
  const [area, id, action] = section;
  const booking = readBookingIntent(query) ?? (area === "citas" && id === "reservar" ? {} : null);
  await requirePortalRole("CLIENT", bookingAuthHref("/ingresar", booking));
  if (!area) {
    if (booking) redirect(clientBookingPath(undefined, booking.serviceId));
    return <ClientHome />;
  }
  if (area === "mascotas" && section.length <= 3) {
    if (!id) return <ClientPets />;
    if (id === "nueva" && !action) return <PetForm booking={booking} />;
    if (id !== "nueva" && action === "editar") return <PetForm key={id} petId={id} />;
    if (!action) return <ClientPet petId={id} />;
  }
  if (area === "citas" && !id) return <ClientAppointments />;
  if (area === "citas" && id === "reservar" && !action) {
    const serviceId = readBookingIntent(query)?.serviceId;
    const petId = typeof query.mascota === "string" ? query.mascota : undefined;
    return <BookingFlow key={JSON.stringify([serviceId, petId])} serviceId={serviceId} petId={petId} />;
  }
  if (!id && area === "historial") return <ClientClinical mode="history" />;
  if (!id && area === "vacunas") return <ClientClinical mode="vaccines" />;
  if (!id && area === "perfil") return <ClientProfile />;
  notFound();
}

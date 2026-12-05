import { AuthForm } from "@/components/auth-form";
import { readBookingIntent, type BookingQuery } from "@/lib/booking-intent";

export const metadata = { title: "Iniciar sesión" };

export default async function Page({ searchParams }: { searchParams: Promise<BookingQuery> }) {
  const query = await searchParams;
  return <AuthForm signup={false} booking={readBookingIntent(query)} oauthError={typeof query.oauth === "string" ? query.oauth : undefined} />;
}

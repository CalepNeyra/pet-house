"use client";

import Image from "next/image";
import { LoaderCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { BookingIntent } from "@/lib/booking-intent";

const providers = [
  { id: "google", label: "Google", logo: "/auth/google.png" },
  { id: "microsoft", label: "Microsoft", logo: "/auth/microsoft.svg" },
  { id: "facebook", label: "Facebook", logo: "/auth/facebook.png" },
] as const;

const errors: Record<string, string> = {
  expired: "La solicitud de acceso caducó. Vuelve a iniciar el proceso.",
  cancelled: "Cancelaste el acceso con el proveedor. Puedes intentarlo otra vez.",
  unavailable: "No pudimos completar el acceso con el proveedor. Intenta de nuevo o usa tu correo.",
  account: "Usa el método original de tu cuenta de PetHouse para acceder.",
  email: "El proveedor no compartió un correo válido para crear la cuenta. Revisa los permisos o regístrate con tu correo.",
};

export function OAuthOptions({ signup, booking, error }: { signup: boolean; booking: BookingIntent | null; error?: string }) {
  const [available, setAvailable] = useState<string[]>([]);
  const [pending, setPending] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    api<{ providers: string[]; origin: string | null }>("/auth/oauth/providers", "GET", undefined, controller.signal).then((result) => {
      if (result.origin === window.location.origin) setAvailable(result.providers);
    }).catch(() => {});
    const reset = () => setPending(null);
    window.addEventListener("pageshow", reset);
    return () => {
      controller.abort();
      window.removeEventListener("pageshow", reset);
    };
  }, []);

  const enabled = providers.filter(({ id }) => available.includes(id));
  return <>
    {error && Object.hasOwn(errors, error) && <p className="auth-submit-error oauth-error" role="alert">{errors[error]}</p>}
    {enabled.length > 0 && <div className="oauth-options">
      {enabled.map(({ id, label, logo }) => (
        <form key={id} action={`/api/auth/oauth/${id}/start`} method="post" onSubmit={(event) => {
          if (pending) event.preventDefault();
          else setPending(id);
        }}>
          <input type="hidden" name="mode" value={signup ? "signup" : "login"} />
          {booking && <input type="hidden" name="reserva" value="1" />}
          {booking?.serviceId && <input type="hidden" name="servicio" value={booking.serviceId} />}
          <button className="button oauth-button" type="submit" aria-busy={pending === id} disabled={pending !== null}>
            {pending === id ? <LoaderCircle className="auth-spinner" size={20} aria-hidden="true" /> : <Image src={logo} alt="" width={20} height={20} unoptimized />}
            {pending === id ? `Conectando con ${label}…` : `Continuar con ${label}`}
          </button>
        </form>
      ))}
      <p className="oauth-separator">{signup ? "O regístrate con tu correo" : "O inicia sesión con tu correo"}</p>
    </div>}
  </>;
}

"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, LoaderCircle, LockKeyhole, Mail, UserRound } from "lucide-react";
import { z } from "zod";
import { api, errorMessage, User } from "@/lib/api";
import { bookingAuthHref, panelAfterAuth, type BookingIntent } from "@/lib/booking-intent";
import { OAuthOptions } from "./oauth-options";

const credentials = z.object({
  email: z.email("Ingresa un correo válido."),
  password: z.string().min(1, "Ingresa tu contraseña.").refine((value) => new TextEncoder().encode(value).length <= 72, "La contraseña no debe superar 72 bytes."),
});
const register = credentials.extend({
  name: z.string().trim().min(2, "Ingresa tu nombre completo.").max(100, "El nombre no debe superar 100 caracteres."),
  password: credentials.shape.password.refine((value) => value.length >= 8, "Usa al menos 8 caracteres."),
});
const fields = ["name", "email", "password"] as const;
type Field = (typeof fields)[number];

export function AuthForm({ signup, booking, oauthError }: { signup: boolean; booking: BookingIntent | null; oauthError?: string }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [show, setShow] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<Field, string>>>({});

  useEffect(() => {
    setReady(true);
    const controller = new AbortController();
    api<User>("/auth/me", "GET", undefined, controller.signal).then((user) => router.replace(panelAfterAuth(user.role, booking))).catch(() => {});
    return () => controller.abort();
  }, [booking, router]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setError("");
    setFieldErrors({});
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    const validated = (signup ? register : credentials).safeParse(data);
    if (!validated.success) {
      const errors: Partial<Record<Field, string>> = {};
      for (const field of fields) {
        const issue = validated.error.issues.find(({ path }) => path[0] === field);
        if (issue) errors[field] = issue.message;
      }
      setFieldErrors(errors);
      const first = fields.find((field) => errors[field]);
      if (first) form.querySelector<HTMLInputElement>(`[name="${first}"]`)?.focus();
      return;
    }
    setPending(true);
    try {
      const user = await api<User>(signup ? "/auth/register" : "/auth/login", "POST", validated.data);
      router.replace(panelAfterAuth(user.role, booking));
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setPending(false);
    }
  }

  const action = signup ? "Crear cuenta" : "Iniciar sesión";
  const pendingLabel = signup ? "Creando cuenta…" : "Iniciando sesión…";

  return (
    <section className="auth-content" aria-labelledby="auth-title">
      <h1 id="auth-title">{signup ? "Crea tu cuenta" : "¡Bienvenido de nuevo!"}</h1>
      <p className="auth-intro">{signup ? "Reserva citas y organiza el cuidado de tus mascotas desde tu cuenta." : "Accede al portal para gestionar tus citas y consultar el historial de tus mascotas."}</p>
      {booking && <p className="auth-intro">Continúa con tu reserva al acceder como cliente.</p>}
      <OAuthOptions signup={signup} booking={booking} error={oauthError} />
      <form method="post" onSubmit={submit} className="auth-form" aria-busy={pending} noValidate>
        {signup && <div className="auth-field">
          <label htmlFor="auth-name">Nombre completo</label>
          <div className="auth-input">
            <UserRound size={19} aria-hidden="true" />
            <input id="auth-name" name="name" autoComplete="name" minLength={2} maxLength={100} required aria-invalid={!!fieldErrors.name} aria-describedby={fieldErrors.name ? "auth-name-error" : undefined} />
          </div>
          {fieldErrors.name && <p id="auth-name-error" className="auth-field-error" role="alert">{fieldErrors.name}</p>}
        </div>}
        <div className="auth-field">
          <label htmlFor="auth-email">Correo electrónico</label>
          <div className="auth-input">
            <Mail size={19} aria-hidden="true" />
            <input id="auth-email" name="email" type="email" autoComplete="email" maxLength={254} required aria-invalid={!!fieldErrors.email} aria-describedby={fieldErrors.email ? "auth-email-error" : undefined} />
          </div>
          {fieldErrors.email && <p id="auth-email-error" className="auth-field-error" role="alert">{fieldErrors.email}</p>}
        </div>
        <div className="auth-field">
          <label htmlFor="auth-password">Contraseña</label>
          <div className="auth-input">
            <LockKeyhole size={19} aria-hidden="true" />
            <input id="auth-password" name="password" type={show ? "text" : "password"} autoComplete={signup ? "new-password" : "current-password"} minLength={signup ? 8 : undefined} maxLength={72} required aria-invalid={!!fieldErrors.password} aria-describedby={fieldErrors.password ? "auth-password-error" : signup ? "auth-password-hint" : undefined} />
            <button className="auth-visibility" type="button" aria-label={show ? "Ocultar contraseña" : "Mostrar contraseña"} aria-controls="auth-password" onClick={() => setShow(!show)}>
              {show ? <EyeOff size={19} aria-hidden="true" /> : <Eye size={19} aria-hidden="true" />}
            </button>
          </div>
          {fieldErrors.password && <p id="auth-password-error" className="auth-field-error" role="alert">{fieldErrors.password}</p>}
          {signup && !fieldErrors.password && <p id="auth-password-hint" className="auth-field-hint">Usa al menos 8 caracteres.</p>}
        </div>
        {error && <p role="alert" className="auth-submit-error">{error}</p>}
        <button type="submit" className="button button-primary auth-submit" disabled={!ready || pending}>
          {pending && <LoaderCircle className="auth-spinner" size={19} aria-hidden="true" />}
          {pending ? pendingLabel : action}
        </button>
      </form>
      <span className="sr-only" role="status">{pending ? pendingLabel : ""}</span>
      <p className="auth-switch">{signup ? "¿Ya tienes una cuenta?" : "¿Es tu primera visita?"} <Link href={bookingAuthHref(signup ? "/ingresar" : "/registro", booking)}>{signup ? "Inicia sesión" : "Crea una cuenta"}</Link></p>
    </section>
  );
}

"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, PawPrint } from "lucide-react";
import { z } from "zod";
import { api, errorMessage, rolePath, User } from "@/lib/api";

const credentials = z.object({
  email: z.email("Ingresa un correo válido."),
  password: z.string().min(1, "Ingresa tu contraseña.").refine((value) => new TextEncoder().encode(value).length <= 72, "La contraseña no debe superar 72 bytes."),
});
const register = credentials.extend({
  name: z.string().trim().min(2, "Ingresa tu nombre completo.").max(100),
  password: credentials.shape.password.refine((value) => value.length >= 8, "Usa al menos 8 caracteres."),
});

export function AuthForm({ signup }: { signup: boolean }) {
  const router = useRouter();
  const [show, setShow] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    api<User>("/auth/me", "GET", undefined, controller.signal).then((user) => router.replace("/panel/" + rolePath[user.role])).catch(() => {});
    return () => controller.abort();
  }, [router]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const data = Object.fromEntries(new FormData(event.currentTarget));
    const validated = (signup ? register : credentials).safeParse(data);
    if (!validated.success) { setError(validated.error.issues[0].message); return; }
    setPending(true);
    try {
      const user = await api<User>(signup ? "/auth/register" : "/auth/login", "POST", validated.data);
      router.replace("/panel/" + rolePath[user.role]);
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="auth-card" aria-labelledby="auth-title">
      <span className="service-icon"><PawPrint aria-hidden="true" /></span>
      <h1 id="auth-title">{signup ? "Crea tu cuenta" : "Bienvenido a Pet House"}</h1>
      <p>{signup ? "Reserva citas y organiza el cuidado de tus mascotas." : "Inicia sesión para acceder a tu panel."}</p>
      <form onSubmit={submit} className="stack-form">
        {signup && <label>Nombre completo<input name="name" autoComplete="name" minLength={2} maxLength={100} required /></label>}
        <label>Correo electrónico<input name="email" type="email" autoComplete="email" maxLength={254} required /></label>
        <label>Contraseña<span className="password-field">
          <input name="password" type={show ? "text" : "password"} autoComplete={signup ? "new-password" : "current-password"} minLength={signup ? 8 : undefined} maxLength={72} required />
          <button type="button" aria-label={show ? "Ocultar contraseña" : "Mostrar contraseña"} onClick={() => setShow(!show)}>{show ? <EyeOff size={19} /> : <Eye size={19} />}</button>
        </span></label>
        {error && <p role="alert" className="feedback error">{error}</p>}
        <button type="submit" className="button button-primary" disabled={pending}>{pending ? "Un momento…" : signup ? "Crear cuenta" : "Iniciar sesión"}</button>
      </form>
      <p className="auth-switch">{signup ? "¿Ya tienes una cuenta?" : "¿Es tu primera visita?"} <Link href={signup ? "/ingresar" : "/registro"}>{signup ? "Inicia sesión" : "Crea una cuenta"}</Link></p>
    </section>
  );
}

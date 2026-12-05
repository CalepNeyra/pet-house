"use client";

import { CalendarDays, ClipboardPlus, Home, PawPrint, Syringe, UserRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { ApiError, api, errorMessage, rolePath, type Appointment, type Pet, type PublicService, type User } from "@/lib/api";
import { bookingAuthHref, readBookingIntent } from "@/lib/booking-intent";
import { portalPaths } from "@/lib/client-portal";
import { PortalLoading, PrivatePortal } from "../private-portal";
export { PortalHeading } from "../private-portal";

const sections = [
  ["Inicio", portalPaths.home, Home], ["Mis mascotas", portalPaths.pets, PawPrint],
  ["Mis citas", portalPaths.appointments, CalendarDays], ["Historial clínico", portalPaths.history, ClipboardPlus],
  ["Vacunas", portalPaths.vaccines, Syringe], ["Mi perfil", portalPaths.profile, UserRound],
] as const;

async function loadCare(signal?: AbortSignal) {
  const [pets, appointments, history, services] = await Promise.all([
    api<Pet[]>("/pets", "GET", undefined, signal), api<Appointment[]>("/appointments", "GET", undefined, signal),
    api<Appointment[]>("/history", "GET", undefined, signal), api<PublicService[]>("/services", "GET", undefined, signal),
  ]);
  return { pets, appointments, history, services };
}

type Care = Awaited<ReturnType<typeof loadCare>>;
const PortalContext = createContext<(Care & { user: User; refresh: () => Promise<void>; updateUser: (user: User) => void; report: (error: unknown) => string }) | null>(null);

export function useClientPortal() {
  const portal = useContext(PortalContext);
  if (!portal) throw new Error("El portal requiere una sesión de cliente.");
  return portal;
}

export function ClientPortal({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User>();
  const [care, setCare] = useState<Care>();
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const [signingOut, setSigningOut] = useState(false);
  const report = useCallback((failure: unknown) => {
    if (failure instanceof ApiError && failure.status === 401) {
      const query = new URLSearchParams(window.location.search);
      const booking = readBookingIntent({ reserva: query.get("reserva") ?? (window.location.pathname === portalPaths.booking ? "1" : undefined), servicio: query.get("servicio") ?? undefined });
      router.replace(bookingAuthHref("/ingresar", booking));
    }
    return errorMessage(failure);
  }, [router]);

  useEffect(() => {
    const controller = new AbortController();
    async function initialize() {
      try {
        const viewer = await api<User>("/auth/me", "GET", undefined, controller.signal);
        if (controller.signal.aborted) return;
        if (viewer.role !== "CLIENT") { router.replace("/panel/" + rolePath[viewer.role]); return; }
        const data = await loadCare(controller.signal);
        if (!controller.signal.aborted) { setUser(viewer); setCare(data); }
      } catch (failure) {
        if (!controller.signal.aborted) setError(report(failure));
      }
    }
    void initialize();
    return () => controller.abort();
  }, [router, revision, report]);

  async function refresh() { setCare(await loadCare()); }

  async function logout() {
    setSigningOut(true);
    try {
      await api("/auth/logout", "POST");
      router.replace("/ingresar");
    } catch (failure) { setError(report(failure)); setSigningOut(false); }
  }

  return <PrivatePortal title="Mi espacio" label="Portal del cliente" home={portalPaths.home} profileHref={portalPaths.profile}
    sections={sections} viewer={user} signingOut={signingOut} logout={logout}>
    {error && <div className="feedback error" role="alert"><span>{error}</span>{!care && <button type="button" className="button button-outline" onClick={() => { setError(""); setRevision(revision + 1); }}>Reintentar</button>}</div>}
    {user && care ? <PortalContext.Provider value={{ ...care, user, refresh, updateUser: setUser, report }}>{children}</PortalContext.Provider>
      : !error && <PortalLoading label="Cargando tu portal…" />}
  </PrivatePortal>;
}

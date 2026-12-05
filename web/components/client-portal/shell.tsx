"use client";

import { CalendarDays, ChevronDown, ClipboardPlus, Home, LogOut, Menu, PawPrint, Syringe, UserRound, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { ApiError, api, errorMessage, rolePath, type Appointment, type Pet, type PublicService, type User } from "@/lib/api";
import { bookingAuthHref, readBookingIntent } from "@/lib/booking-intent";
import { portalPaths } from "@/lib/client-portal";
import { Brand } from "../brand";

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
  const pathname = usePathname();
  const [menu, setMenu] = useState(false);
  const [user, setUser] = useState<User>();
  const [care, setCare] = useState<Care>();
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const [signingOut, setSigningOut] = useState(false);
  const profile = useRef<HTMLDetailsElement>(null);
  const menuTrigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    function dismiss(event: PointerEvent) {
      if (event.target instanceof Node && profile.current?.open && !profile.current.contains(event.target)) profile.current.open = false;
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, []);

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

  const signOut = <button type="button" className="portal-nav-item" onClick={logout} disabled={signingOut}><LogOut size={18} aria-hidden="true" /> {signingOut ? "Cerrando sesión…" : "Cerrar sesión"}</button>;
  return <div className="client-portal">
    <aside className="portal-sidebar">
      <div className="portal-sidebar-head">
        <Brand />
        <button ref={menuTrigger} type="button" className="button button-outline portal-menu-toggle" aria-expanded={menu} aria-controls="portal-navigation" aria-label={menu ? "Cerrar navegación" : "Abrir navegación"} onClick={() => setMenu(!menu)}>
          {menu ? <X size={21} aria-hidden="true" /> : <Menu size={21} aria-hidden="true" />}
        </button>
      </div>
      <nav id="portal-navigation" aria-label="Portal del cliente" data-open={menu} onKeyDown={(event) => { if (event.key === "Escape" && menu) { setMenu(false); menuTrigger.current?.focus(); } }}>
        {sections.map(([label, href, Icon]) => <Link key={href} className="portal-nav-item" href={href} aria-current={pathname === href ? "page" : pathname.startsWith(href + "/") && href !== portalPaths.home ? "location" : undefined} onClick={() => setMenu(false)}>
          <Icon size={18} aria-hidden="true" /> {label}
        </Link>)}
        {user && <div className="portal-signout">{signOut}</div>}
      </nav>
    </aside>
    <div className="portal-workspace">
      <header className="portal-topbar">
        <span>Mi espacio</span>
        {user && <details className="portal-menu portal-user" key={pathname} ref={profile} onKeyDown={(event) => {
          if (event.key === "Escape" && event.currentTarget.open) {
            event.currentTarget.open = false;
            event.currentTarget.querySelector("summary")?.focus();
          }
        }}>
          <summary><span className="portal-avatar" aria-hidden="true">{Array.from(user.name.trim())[0]?.toLocaleUpperCase("es-PE") || "P"}</span><span>{user.name}</span><ChevronDown size={16} aria-hidden="true" /></summary>
          <div className="portal-dropdown"><Link href={portalPaths.profile} className="portal-nav-item" onClick={() => { if (profile.current) profile.current.open = false; }}><UserRound size={18} aria-hidden="true" /> Mi perfil</Link>{signOut}</div>
        </details>}
      </header>
      <main id="contenido" className="portal-content">
        {error && <div className="feedback error" role="alert"><span>{error}</span>{!care && <button type="button" className="button button-outline" onClick={() => { setError(""); setRevision(revision + 1); }}>Reintentar</button>}</div>}
        {user && care ? <PortalContext.Provider value={{ ...care, user, refresh, updateUser: setUser, report }}>{children}</PortalContext.Provider>
          : !error && <div className="portal-loading" role="status"><span>Cargando tu portal…</span><div aria-hidden="true" /><div aria-hidden="true" /></div>}
      </main>
    </div>
  </div>;
}

export function PortalHeading({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return <header className="portal-heading"><div><h1>{title}</h1>{description && <p>{description}</p>}</div>{action}</header>;
}

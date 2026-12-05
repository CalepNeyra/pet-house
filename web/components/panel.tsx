"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarDays, CalendarCheck2, ClipboardPlus, Clock3, Inbox, LayoutGrid, LogOut, PawPrint, Stethoscope, Users, XCircle,
} from "lucide-react";
import { AdminUser, api, ApiError, Appointment, errorMessage, Pet, Role, roleLabel, rolePath, Service, Slot, Stats, User } from "@/lib/api";
import { Brand } from "./brand";
import { AdminAppointments, AdminSchedule, AdminServices, AdminUsers } from "./admin-sections";
import { AdminContacts } from "./admin-contacts";
import { PetsSection } from "./client-sections";
import { Block, HistoryList, VisitList } from "./panel-ui";
import { VetAppointments } from "./vet-sections";

type Area = "home" | "appointments" | "pets" | "history" | "users" | "services" | "schedule" | "contacts";
const navigation = {
  home: { label: "Resumen", icon: LayoutGrid },
  appointments: { label: "Citas", icon: CalendarDays },
  pets: { label: "Mascotas", icon: PawPrint },
  history: { label: "Historial y vacunas", icon: ClipboardPlus },
  users: { label: "Usuarios", icon: Users },
  services: { label: "Servicios", icon: Stethoscope },
  schedule: { label: "Horarios", icon: Clock3 },
  contacts: { label: "Consultas recibidas", icon: Inbox },
};
const areas: Record<Role, Area[]> = {
  CLIENT: ["home", "pets", "appointments", "history"],
  VET: ["home", "appointments", "pets", "history"],
  ADMIN: ["home", "appointments", "users", "services", "schedule", "contacts"],
};
const headings: Record<Role, string> = { CLIENT: "Mi espacio", VET: "Panel veterinario", ADMIN: "Administración" };

type PanelData = {
  stats: Stats; appointments: Appointment[];
  pets: Pet[]; history: Appointment[]; services: Service[]; slots: Slot[]; users: AdminUser[];
};

async function loadPanel(role: Role, signal?: AbortSignal): Promise<PanelData> {
  const read = <T,>(path: string) => api<T>(path, "GET", undefined, signal);
  const [stats, appointments, pets, history, services, slots, users] = await Promise.all([
    read<Stats>("/dashboard"), read<Appointment[]>("/appointments"),
    role !== "ADMIN" ? read<Pet[]>("/pets") : [],
    role !== "ADMIN" ? read<Appointment[]>("/history") : [],
    role !== "VET" ? read<Service[]>(role === "ADMIN" ? "/admin/services" : "/services") : [],
    role !== "VET" ? read<Slot[]>(role === "ADMIN" ? "/admin/slots" : "/slots") : [],
    role === "ADMIN" ? read<AdminUser[]>("/admin/users") : [],
  ]);
  return { stats, appointments, pets, history, services, slots, users };
}

function Summary({ user, data, go }: { user: User; data: PanelData; go: (target: Area) => void }) {
  const { stats } = data;
  const metrics = [
    { label: "Citas reservadas", value: stats.booked, icon: CalendarDays },
    { label: "Citas atendidas", value: stats.completed, icon: CalendarCheck2 },
    { label: "Citas canceladas", value: stats.cancelled, icon: XCircle },
    { label: "Mascotas activas", value: stats.pets, icon: PawPrint },
    { label: "Usuarios activos", value: stats.users, icon: Users },
    { label: "Veterinarios activos", value: stats.veterinarians, icon: Stethoscope },
  ].filter((entry) => entry.value !== undefined);
  const next = data.appointments.filter((item) => item.status === "BOOKED" && new Date(item.slot.startsAt) > new Date())
    .sort((a, b) => Date.parse(a.slot.startsAt) - Date.parse(b.slot.startsAt)).slice(0, 5);

  return <>
    <section className="panel-welcome">
      <div><p className="section-label">{headings[user.role]}</p><h1>Hola, {user.name.split(" ")[0]}.</h1>
        <p>{user.role === "CLIENT" ? "Organiza las próximas visitas y el cuidado de tus mascotas." : user.role === "VET" ? "Revisa tu agenda y las atenciones asignadas." : "Supervisa la actividad de la clínica."}</p>
      </div>
      <button className="button button-primary" onClick={() => go("appointments")}><CalendarDays size={19} aria-hidden="true" />{user.role === "CLIENT" ? "Reservar cita" : "Ver citas"}</button>
    </section>
    <div className="metrics">
      {metrics.map(({ label, value, icon: Icon }) => <article className="metric" key={label}>
        <span className="row-icon"><Icon size={22} aria-hidden="true" /></span><strong>{value}</strong><span>{label}</span>
      </article>)}
    </div>
    <Block title="Próximas citas" description="Horarios en Lima, Perú."><VisitList visits={next} /></Block>
  </>;
}

export function Panel({ routeRole }: { routeRole: string }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [data, setData] = useState<PanelData | null>(null);
  const [area, setArea] = useState<Area>("home");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);

  const displayError = useCallback((failure: unknown) => {
    if (failure instanceof ApiError && failure.status === 401) router.replace("/ingresar");
    else setError(errorMessage(failure));
  }, [router]);

  useEffect(() => {
    const controller = new AbortController();
    async function initialize() {
      try {
        const current = await api<User>("/auth/me", "GET", undefined, controller.signal);
        if (rolePath[current.role] !== routeRole) {
          router.replace("/panel/" + rolePath[current.role]);
          return;
        }
        setUser(current);
        setData(await loadPanel(current.role, controller.signal));
      } catch (failure) {
        if (!controller.signal.aborted) displayError(failure);
      }
    }
    void initialize();
    return () => controller.abort();
  }, [routeRole, router, reload, displayError]);

  async function run(action: () => Promise<unknown>, message: string) {
    if (!user || busy) return false;
    setBusy(true); setError(""); setNotice("");
    let saved = false;
    try {
      await action();
      saved = true;
      setNotice(message);
      setData(await loadPanel(user.role));
    } catch (failure) {
      if (saved) setError("Se guardó el cambio, pero la lista no se pudo actualizar. Recarga el panel.");
      else {
        displayError(failure);
        if (failure instanceof ApiError && failure.status === 409) {
          try { setData(await loadPanel(user.role)); } catch { /* Preserve the original conflict message. */ }
        }
      }
    } finally { setBusy(false); }
    return saved;
  }

  async function logout() {
    setBusy(true);
    try { await api("/auth/logout", "POST"); router.replace("/ingresar"); }
    catch (failure) { displayError(failure); setBusy(false); }
  }

  function go(next: Area) { setArea(next); setError(""); setNotice(""); }

  function retry() { setError(""); setReload((value) => value + 1); }

  if (!user || !data) return <main className="panel-pending" id="contenido"><Brand />
    {error ? <><p className="feedback error" role="alert">{error}</p><button className="button button-outline" onClick={retry}>Reintentar</button></>
      : <p role="status">Cargando tu panel…</p>}
  </main>;

  let section: ReactNode;
  const role = user.role;
  const actions = { busy, run };
  switch (area) {
    case "pets": section = <PetsSection pets={data.pets} staff={role === "VET"} {...actions} />; break;
    case "history": section = <Block title={role === "VET" ? "Historial de mis atenciones" : "Historial y vacunas"} description={role === "CLIENT" ? "Consulta los registros publicados para tus mascotas." : "Revisa diagnósticos, tratamientos y vacunas de tus consultas."}><HistoryList visits={data.history} staff={role === "VET"} /></Block>; break;
    case "users": section = <AdminUsers users={data.users} currentId={user.id} {...actions} />; break;
    case "services": section = <AdminServices services={data.services} {...actions} />; break;
    case "contacts": section = role === "ADMIN" && <AdminContacts />; break;
    case "schedule": section = <AdminSchedule slots={data.slots} users={data.users} {...actions} />; break;
    case "appointments": {
      if (role === "VET") section = <VetAppointments visits={data.appointments} {...actions} />;
      else section = <AdminAppointments visits={data.appointments} {...actions} />;
      break;
    }
    default: section = <Summary user={user} data={data} go={go} />;
  }

  return <div className="panel-shell">
    <aside className="sidebar">
      <Brand />
      <nav aria-label="Panel de Pet House">
        {areas[role].map((item) => {
          const { icon: Icon, label } = navigation[item];
          return <button type="button" aria-current={area === item ? "page" : undefined} key={item} onClick={() => go(item)}>
            <Icon size={20} aria-hidden="true" />{item === "pets" && role === "VET" ? "Pacientes" : label}
          </button>;
        })}
      </nav>
      <button type="button" className="logout" onClick={logout} disabled={busy}><LogOut size={19} aria-hidden="true" /> Cerrar sesión</button>
    </aside>
    <main id="contenido" className="panel-main">
      <header className="panel-top"><span>{headings[role]}</span><div><span>{user.name}</span><span className="top-role">{roleLabel[role]}</span></div></header>
      <div className="panel-content">
        {error && <p className="feedback error" role="alert">{error}</p>}
        {notice && <p className="feedback success" role="status">{notice}</p>}
        {area !== "home" && <h1 className="panel-title">{area === "pets" && role === "VET" ? "Pacientes" : navigation[area].label}</h1>}
        {section}
      </div>
    </main>
  </div>;
}

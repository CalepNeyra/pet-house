"use client";

import { ArrowRight, CalendarDays, ClipboardPlus, PawPrint, Syringe } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { api, showDate, showDateTime, type Appointment } from "@/lib/api";
import { dashboardVaccines, newestVisits, petPath, portalPaths, upcomingVisits, vaccineEntries, visitGroups } from "@/lib/client-portal";
import { petSpecies } from "@/lib/pet-profile";
import { Block, Empty, Status } from "../panel-ui";
import { PortalSelect } from "./fields";
import { PortalHeading, useClientPortal } from "./shell";
import { ClientVisits, ConfirmAction, speciesIcons } from "./ui";

const limaDate = new Intl.DateTimeFormat("es-PE", { timeZone: "America/Lima", dateStyle: "long" });
const limaTime = new Intl.DateTimeFormat("es-PE", { timeZone: "America/Lima", timeStyle: "short" });

export function ClientHome() {
  const { user, pets, appointments, history } = useClientPortal();
  const active = pets.filter((pet) => pet.active);
  const upcoming = upcomingVisits(appointments);
  const { pending, reminders } = dashboardVaccines(history, new Set(active.map(({ id }) => id)));
  const next = upcoming[0];
  const startsAt = next ? new Date(next.slot.startsAt) : null;
  const highlights = [
    { label: "Mascotas activas", count: active.length, href: portalPaths.pets, icon: PawPrint },
    { label: "Próximas citas", count: upcoming.length, href: portalPaths.appointments, icon: CalendarDays },
    { label: "Dosis vencidas o para hoy", count: pending.length, href: portalPaths.vaccines, icon: Syringe },
  ];
  return <>
    <section className="portal-welcome"><div><p className="section-label">Portal del cliente</p><h1>Hola, {user.name.trim().split(/\s+/)[0]}.</h1><p>Organiza las visitas y el seguimiento de tus mascotas en un solo lugar.</p><Link href={portalPaths.booking} className="button button-primary"><CalendarDays size={18} aria-hidden="true" /> Reservar cita</Link></div>
      <Image src="/fotos/mascotas-portal.webp" alt="" width={480} height={320} sizes="(min-width: 1100px) 300px, 180px" />
    </section>
    <div className="portal-highlights">{highlights.map(({ label, count, href, icon: Icon }) => <Link key={href} href={href}>
      <span className="portal-highlight-icon"><Icon size={20} aria-hidden="true" /></span><div><strong>{count}</strong><span>{label}</span></div><ArrowRight size={16} aria-hidden="true" />
    </Link>)}</div>
    <div className="portal-columns">
      <Block title="Próxima atención" description="Horario de Lima, Perú.">
        {next && startsAt ? <div className="portal-next-visit">
          <div><h3>{next.pet.name} · {next.service.name}</h3><Status status={next.status} /></div>
          <dl className="portal-facts"><div><dt>Fecha</dt><dd>{limaDate.format(startsAt)}</dd></div><div><dt>Hora</dt><dd>{limaTime.format(startsAt)}</dd></div><div><dt>Veterinario</dt><dd>{next.slot.vet.user.name}</dd></div></dl>
        </div> : <Empty>Por ahora no tienes una cita próxima.</Empty>}
        <Link className="public-text-link" href={portalPaths.appointments}>Ver mis citas <ArrowRight size={16} aria-hidden="true" /></Link>
      </Block>
      <Block title="Mis mascotas">
        {active.length ? <ul className="portal-quick-list portal-pet-previews">{active.slice(0, 4).map((pet) => {
          const Icon = speciesIcons[pet.species];
          return <li key={pet.id}><Link className="portal-nav-item" href={petPath(pet.id)}><span className="portal-highlight-icon"><Icon size={22} aria-hidden="true" /></span><span><strong>{pet.name}</strong><small>{petSpecies(pet)}{pet.breed ? ` · ${pet.breed}` : ""}</small></span><ArrowRight size={16} aria-hidden="true" /></Link></li>;
        })}</ul> : <Empty>Añade una mascota activa para reservar.</Empty>}
        <div className="portal-actions"><Link href={portalPaths.addPet} className="button button-outline">Añadir mascota</Link><Link href={portalPaths.pets} className="public-text-link">Ver mis mascotas</Link></div>
      </Block>
    </div>
    <Block title="Recordatorios de vacunación" description="Fechas registradas por el veterinario para tus mascotas activas. Se muestran las dosis vencidas, para hoy o de los próximos 30 días.">
      {reminders.length ? <ul className="portal-visits">{reminders.slice(0, 4).map(({ vaccine, visit, status }) => <li key={vaccine.id}><div><h3>{vaccine.name} · {visit.pet.name}</h3><p>{vaccine.nextDueOn && showDate(vaccine.nextDueOn)}</p></div><span className={`status ${status === "Vencida" ? "status-cancelled" : ""}`}>{status}</span></li>)}</ul> : <Empty>No hay recordatorios para este periodo.</Empty>}
      <Link href={portalPaths.vaccines} className="public-text-link">Ver registro de vacunas <ArrowRight size={16} aria-hidden="true" /></Link>
    </Block>
  </>;
}

const appointmentTabs = [["upcoming", "Próximas"], ["past", "Anteriores"], ["cancelled", "Canceladas"]] as const;

export function ClientAppointments() {
  const { appointments, refresh, report } = useClientPortal();
  const [selected, setSelected] = useState<(typeof appointmentTabs)[number][0]>("upcoming");
  const [candidate, choose] = useState<Appointment>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [problem, setProblem] = useState("");
  const visits = visitGroups(appointments);

  async function cancel() {
    if (!candidate || busy) return;
    setBusy(true); setProblem(""); setMessage("");
    try {
      await api(`/appointments/${encodeURIComponent(candidate.id)}/cancel`, "POST");
      setMessage("Cita cancelada. El turno vuelve a estar disponible.");
      await refresh();
    } catch (failure) { setProblem(report(failure)); }
    finally { setBusy(false); choose(undefined); }
  }

  return <>
    <PortalHeading title="Mis citas" description="Consulta tus citas y sus estados. Los horarios se muestran en hora de Lima." action={<Link className="button button-primary" href={portalPaths.booking}>Reservar cita</Link>} />
    {problem && <p className="feedback error" role="alert">{problem}</p>}
    {message && <p className="feedback success" role="status">{message}</p>}
    <div className="portal-tabs" role="tablist" aria-label="Filtrar citas" onKeyDown={(event) => {
      const current = appointmentTabs.findIndex(([id]) => id === selected);
      const move = { ArrowRight: current + 1, ArrowLeft: current + 2, Home: 0, End: 2 };
      if (!Object.hasOwn(move, event.key)) return;
      event.preventDefault();
      const [next] = appointmentTabs[move[event.key as keyof typeof move] % appointmentTabs.length];
      setSelected(next);
      event.currentTarget.querySelector<HTMLButtonElement>(`#appointment-tab-${next}`)?.focus();
    }}>{appointmentTabs.map(([id, label]) => <button className="button button-text" key={id} type="button" role="tab" id={`appointment-tab-${id}`} aria-controls="appointment-tab-panel" aria-selected={selected === id} tabIndex={selected === id ? 0 : -1} onClick={() => setSelected(id)}>{label} <span>{visits[id].length}</span></button>)}</div>
    <div id="appointment-tab-panel" role="tabpanel" aria-labelledby={`appointment-tab-${selected}`} tabIndex={0}>
      <Block title={appointmentTabs.find(([id]) => id === selected)?.[1] ?? "Citas"} description={selected === "past" ? "Las citas reservadas cuya hora ya pasó quedan pendientes de cierre hasta que se registre la atención." : undefined}>
        <ClientVisits visits={visits[selected]} cancel={selected === "upcoming" ? choose : undefined} />
        {selected === "upcoming" && <p className="portal-note">Las citas se pueden cancelar con al menos dos horas de anticipación.</p>}
      </Block>
    </div>
    {candidate && <ConfirmAction title="Cancelar cita" text={`¿Quieres cancelar la cita de ${candidate.pet.name}? El turno volverá a estar disponible.`} action="Cancelar cita" close={() => choose(undefined)} confirm={cancel} busy={busy} />}
  </>;
}

export function ClinicalRecords({ visits }: { visits: Appointment[] }) {
  const sorted = newestVisits(visits.filter((visit) => visit.record));
  if (!sorted.length) return <Empty>Todavía no hay registros clínicos publicados para esta vista.</Empty>;
  return <div className="portal-records">{sorted.map(({ id, pet, service, slot, record }) => record && <article key={id} className="panel-block">
    <div className="portal-record-label"><span className="row-icon"><ClipboardPlus size={19} aria-hidden="true" /></span><div><h3>{pet.name} · {service.name}</h3><p className="portal-visit-meta"><time dateTime={slot.startsAt}>{showDateTime(slot.startsAt)}</time><span>{slot.vet.user.name}</span></p></div></div>
    <dl className="portal-facts"><div><dt>Diagnóstico</dt><dd>{record.diagnosis}</dd></div><div><dt>Tratamiento</dt><dd>{record.treatment}</dd></div>{record.instructions && <div><dt>Indicaciones</dt><dd>{record.instructions}</dd></div>}</dl>
  </article>)}</div>;
}

export function VaccineRecords({ visits }: { visits: Appointment[] }) {
  const entries = vaccineEntries(visits);
  if (!entries.length) return <Empty>Todavía no hay vacunas publicadas para esta vista.</Empty>;
  return <div className="portal-records">{entries.map(({ vaccine, visit, status }) => <article key={vaccine.id} className="panel-block">
    <div className="portal-record-title"><div className="portal-record-label"><span className="row-icon"><Syringe size={19} aria-hidden="true" /></span><div><h3>{vaccine.name}</h3><p>{visit.pet.name}</p></div></div><span className={`status ${status === "Vencida" ? "status-cancelled" : status === "Aplicada" ? "status-completed" : status === "Próxima" || status === "Para hoy" ? "status-booked" : ""}`}>{status}</span></div>
    <dl className="portal-facts"><div><dt>Aplicación</dt><dd>{showDate(vaccine.appliedOn)}</dd></div><div><dt>Próxima dosis</dt><dd>{vaccine.nextDueOn ? showDate(vaccine.nextDueOn) : "Sin fecha registrada"}</dd></div><div><dt>Veterinario</dt><dd>{visit.slot.vet.user.name}</dd></div></dl>
  </article>)}</div>;
}

export function ClientClinical({ mode }: { mode: "history" | "vaccines" }) {
  const { pets, history } = useClientPortal();
  const [pet, setPet] = useState("");
  const visits = pet ? history.filter((visit) => visit.pet.id === pet) : history;
  return <>
    <PortalHeading title={mode === "history" ? "Historial clínico" : "Vacunas"} description={mode === "history" ? "Consulta los diagnósticos y tratamientos publicados por el veterinario." : "Revisa las dosis aplicadas y las próximas fechas registradas por el veterinario."} />
    <div className="portal-filter"><PortalSelect label="Filtrar por mascota" value={pet} onChange={setPet} options={[{ value: "", label: "Todas las mascotas" }, ...pets.map((item) => ({ value: item.id, label: `${item.name}${item.active ? "" : " (archivada)"}` }))]} /></div>
    {mode === "history" ? <ClinicalRecords visits={visits} /> : <VaccineRecords visits={visits} />}
  </>;
}

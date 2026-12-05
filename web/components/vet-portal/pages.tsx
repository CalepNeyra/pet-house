"use client";

import { ArrowRight, CalendarDays, Cat, ClipboardCheck, Clock3, Syringe } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { showDate, showDateTime, type Appointment } from "@/lib/api";
import { limaDay, newestVisits, vaccineEntries } from "@/lib/client-portal";
import { petSpecies, approximateAge } from "@/lib/pet-profile";
import { canAttend, vetConsultationPath, vetPaths, vetPatientPath, vetVisitGroups } from "@/lib/vet-portal";
import { PortalSelect } from "../client-portal/fields";
import { speciesIcons } from "../client-portal/ui";
import { Block, Empty, Status } from "../panel-ui";
import { PortalHeading } from "../private-portal";
import { useVetPortal } from "./shell";

export function PublicationStatus({ published }: { published?: boolean }) {
  return <span className={`status ${published ? "status-completed" : ""}`}>{published ? "Publicado" : "Borrador"}</span>;
}

function VetVisits({ visits, empty }: { visits: Appointment[]; empty: string }) {
  if (!visits.length) return <Empty>{empty}</Empty>;
  return <ul className="portal-visits">{visits.map((visit) => <li key={visit.id}>
    <div className="portal-visit-main"><span className="row-icon"><CalendarDays size={18} aria-hidden="true" /></span><div>
      <h3>{visit.pet.name} · {visit.service.name}</h3><p className="portal-visit-meta"><time dateTime={visit.slot.startsAt}>{showDateTime(visit.slot.startsAt)}</time><span>{visit.pet.owner.name}</span></p>
    </div></div>
    <Status status={visit.status} />
    <Link className="button button-outline button-small" href={vetConsultationPath(visit.id)}>{visit.record ? "Abrir registro" : canAttend(visit) ? "Atender cita" : "Ver cita"}</Link>
  </li>)}</ul>;
}

export function VetHome() {
  const { profile, visits } = useVetPortal();
  const groups = vetVisitGroups(visits);
  const count = groups.today.filter(({ status }) => status !== "CANCELLED").length;
  const stats = [
    ["Citas de hoy", count, vetPaths.agenda, CalendarDays], ["Pendientes de atención", groups.pending.length, vetPaths.consultations, Clock3],
    ["Consultas atendidas", groups.attended.length, vetPaths.history, ClipboardCheck],
  ] as const;
  return <>
    <header className="vet-welcome"><div><p className="section-label">Área veterinaria</p><h1>Hola, {profile.name.trim().split(/\s+/)[0]}.</h1><p>Revisa tu agenda y continúa con las atenciones asignadas.</p></div><Link className="button button-primary" href={vetPaths.agenda}><CalendarDays size={18} aria-hidden="true" /> Mi agenda</Link></header>
    <div className="portal-highlights">{stats.map(([label, value, href, Icon]) => <Link href={href} key={href}>
      <span className="portal-highlight-icon"><Icon size={20} aria-hidden="true" /></span><div><strong>{value}</strong><span>{label}</span></div><ArrowRight size={16} aria-hidden="true" />
    </Link>)}</div>
    <div className="portal-columns vet-overview">
      <Block title="Agenda de hoy" description="Horarios de Lima."><VetVisits visits={groups.today} empty="No tienes citas asignadas para hoy." /><Link href={vetPaths.agenda} className="public-text-link">Abrir agenda</Link></Block>
      <Block title="Próximas atenciones"><VetVisits visits={groups.upcoming.slice(0, 4)} empty="Todavía no tienes próximas citas." /><Link href={vetPaths.consultations} className="public-text-link">Ver consultas asignadas</Link></Block>
    </div>
  </>;
}

export function VetAgenda() {
  const { visits } = useVetPortal();
  const [range, setRange] = useState("today");
  const [day, setDay] = useState("");
  const groups = vetVisitGroups(visits);
  const days = [...new Set(visits.map((item) => limaDay(item.slot.startsAt)))].sort().reverse();
  const options = [{ value: "today", label: "Hoy" }, { value: "upcoming", label: "Próximas" }, { value: "all", label: "Todas las fechas" }];
  const shown = range === "today" ? groups.today : range === "upcoming" ? groups.upcoming : newestVisits(visits).filter((item) => !day || limaDay(item.slot.startsAt) === day);
  return <><PortalHeading title="Mi agenda" description="Atenciones asignadas al profesional. Horarios en Lima, Perú." />
    <div className="vet-filters"><PortalSelect label="Periodo" value={range} onChange={setRange} options={options} />
      {range === "all" && <PortalSelect label="Fecha" value={day} onChange={setDay} options={[{ label: "Todas", value: "" }, ...days.map((value) => ({ value, label: showDate(value) }))]} />}
    </div><Block title="Citas asignadas"><VetVisits visits={shown} empty="No hay citas en el periodo seleccionado." /></Block></>;
}

export function VetConsultations() {
  const { visits } = useVetPortal();
  const groups = vetVisitGroups(visits);
  const [filter, setFilter] = useState("pending");
  const shown = filter === "upcoming" ? groups.upcoming : filter === "completed" ? groups.attended : groups.pending;
  return <><PortalHeading title="Consultas" description="Abre una cita asignada para registrar o actualizar su atención clínica." />
    <div className="vet-filters"><PortalSelect label="Estado de la consulta" value={filter} onChange={setFilter} options={[
      { value: "pending", label: "Pendientes de atención" }, { value: "upcoming", label: "Próximas" }, { value: "completed", label: "Atendidas" },
    ]} /></div><Block title="Atenciones"><VetVisits visits={shown} empty="No hay consultas para este estado." /></Block></>;
}

export function VetPatients() {
  const { patients } = useVetPortal();
  const [search, setSearch] = useState("");
  const query = search.trim().toLocaleLowerCase("es-PE");
  const shown = patients.filter((pet) => [pet.name, pet.owner?.name].some((value) => value?.toLocaleLowerCase("es-PE").includes(query)));
  return <><PortalHeading title="Pacientes" description="Mascotas con atención asignada a tu cuenta." />
    <div className="vet-filters"><label className="portal-field"><span className="portal-field-label">Buscar por mascota o titular</span><input type="search" className="portal-control" value={search} onChange={(event) => setSearch(event.target.value)} /></label></div>
    {shown.length ? <div className="portal-pet-grid">{shown.map((pet) => {
      const Icon = speciesIcons[pet.species] ?? Cat;
      return <article className="portal-pet-card" key={pet.id}><span className="portal-pet-icon"><Icon size={29} aria-hidden="true" /></span><h2>{pet.name}</h2><p>{petSpecies(pet)}{pet.breed ? ` · ${pet.breed}` : ""}</p><p>{pet.owner?.name}</p>
        {!pet.active && <span className="status">Archivada</span>}<Link className="public-text-link" href={vetPatientPath(pet.id)}>Ver ficha <span className="sr-only">de {pet.name}</span></Link>
      </article>;
    })}</div> : <Empty>{patients.length ? "No hay coincidencias con tu búsqueda." : "Por ahora no tienes pacientes asignados."}</Empty>}</>;
}

export function VetPatient({ id }: { id: string }) {
  const { patients, visits } = useVetPortal();
  const pet = patients.find((item) => item.id === id);
  if (!pet) return <><PortalHeading title="Paciente no disponible" /><Empty>Esta mascota no está entre tus pacientes asignados.</Empty><Link className="public-text-link" href={vetPaths.patients}>Volver a Pacientes</Link></>;
  const related = newestVisits(visits.filter((visit) => visit.pet.id === id));
  return <>
    <Link className="public-text-link" href={vetPaths.patients}>Volver a Pacientes</Link>
    <PortalHeading title={pet.name} description={pet.active ? "Ficha del paciente" : "Mascota archivada"} />
    <Block title="Datos generales"><dl className="portal-facts vet-facts">
      <div><dt>Titular</dt><dd>{pet.owner?.name || "Sin registrar"}</dd></div><div><dt>Especie</dt><dd>{petSpecies(pet)}</dd></div>
      <div><dt>Raza</dt><dd>{pet.breed || "Sin registrar"}</dd></div><div><dt>Sexo</dt><dd>{pet.sex === "MALE" ? "Macho" : pet.sex === "FEMALE" ? "Hembra" : "Sin registrar"}</dd></div>
      <div><dt>{pet.approximateAgeMonths != null ? "Edad declarada" : "Nacimiento"}</dt><dd>{pet.birthDate ? showDate(pet.birthDate) : pet.approximateAgeMonths != null ? approximateAge(pet.approximateAgeMonths) : "Sin registrar"}</dd></div>
      <div><dt>Peso declarado</dt><dd>{pet.weightKg != null ? `${pet.weightKg} kg` : "Sin registrar"}</dd></div>
      <div><dt>Esterilización</dt><dd>{pet.sterilized == null ? "Sin registrar" : pet.sterilized ? "Sí" : "No"}</dd></div>
    </dl>{pet.ownerNotes && <p className="pet-owner-notes"><strong>Observaciones del titular. </strong>{pet.ownerNotes}</p>}</Block>
    <Block title="Consultas asignadas"><VetVisits visits={related} empty="No hay citas asignadas para este paciente." /></Block>
  </>;
}

export function VetRecords({ mode }: { mode: "history" | "vaccines" }) {
  const { patients, visits } = useVetPortal();
  const [patient, setPatient] = useState("");
  const history = newestVisits(visits.filter((visit) => visit.record && (!patient || visit.pet.id === patient)));
  const entries = vaccineEntries(history);
  return <>
    <PortalHeading title={mode === "history" ? "Historial clínico" : "Vacunación"} description={mode === "history" ? "Registros de tus propias consultas y su estado de publicación." : "Dosis registradas en tus atenciones. Abre la consulta para registrar otra dosis."} action={mode === "vaccines" ? <Link className="button button-outline" href={vetPaths.consultations}>Ir a Consultas</Link> : undefined} />
    <div className="vet-filters"><PortalSelect label="Paciente" value={patient} onChange={setPatient} options={[{ value: "", label: "Todos los pacientes" }, ...patients.map((pet) => ({ value: pet.id, label: pet.name }))]} /></div>
    {mode === "history" ? history.length ? <div className="portal-records">{history.map((visit) => visit.record && <article className="panel-block" key={visit.id}>
      <div className="portal-record-title"><h3>{visit.pet.name} · {visit.service.name}</h3><PublicationStatus published={visit.record.published} /></div>
      <p>{showDateTime(visit.slot.startsAt)}</p><dl className="portal-facts"><div><dt>Diagnóstico</dt><dd>{visit.record.diagnosis}</dd></div><div><dt>Tratamiento</dt><dd>{visit.record.treatment}</dd></div></dl>
      <Link href={vetConsultationPath(visit.id)} className="public-text-link">Abrir registro</Link>
    </article>)}</div> : <Empty>Todavía no hay registros clínicos para esta vista.</Empty> : entries.length ? <div className="portal-records">{entries.map(({ vaccine, visit, status }) => <article className="panel-block" key={vaccine.id}>
      <div className="portal-record-title"><div className="portal-record-label"><span className="row-icon"><Syringe size={18} aria-hidden="true" /></span><h3>{vaccine.name} · {visit.pet.name}</h3></div><span className={`status ${status === "Vencida" ? "status-cancelled" : status === "Aplicada" ? "status-completed" : "status-booked"}`}>{status}</span></div>
      <dl className="portal-facts vet-facts"><div><dt>Lote</dt><dd>{vaccine.batch}</dd></div><div><dt>Aplicación</dt><dd>{showDate(vaccine.appliedOn)}</dd></div><div><dt>Próxima dosis</dt><dd>{vaccine.nextDueOn ? showDate(vaccine.nextDueOn) : "Sin fecha registrada"}</dd></div></dl>
      <Link href={vetConsultationPath(visit.id) + "#vacunas"} className="public-text-link">Ver vacunación de la consulta</Link>
    </article>)}</div> : <Empty>Todavía no hay vacunas registradas para esta vista.</Empty>}
  </>;
}

export function VetProfile() {
  const { profile } = useVetPortal();
  return <><PortalHeading title="Mi perfil" description="Datos profesionales asociados a las atenciones asignadas." />
    <Block title="Cuenta veterinaria"><dl className="portal-facts vet-facts"><div><dt>Nombre</dt><dd>{profile.name}</dd></div><div><dt>Correo electrónico</dt><dd>{profile.email}</dd></div><div><dt>Especialidad</dt><dd>{profile.specialty}</dd></div><div><dt>Rol</dt><dd>Veterinario</dd></div></dl><p className="portal-note">La administración de PetHouse gestiona los datos profesionales de esta cuenta.</p></Block></>;
}

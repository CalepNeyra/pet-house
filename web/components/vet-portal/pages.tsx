"use client";

import { ArrowRight, CalendarDays, ClipboardCheck, Clock3, UserRound } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { api, showDate, showDateTime, speciesLabel, type Appointment } from "@/lib/api";
import { limaDay, newestVisits, vaccineEntries } from "@/lib/client-portal";
import { petSpecies, approximateAge } from "@/lib/pet-profile";
import { canAttend, vetConsultationPath, vetPaths, vetPatientPath, vetVisitGroups } from "@/lib/vet-portal";
import { PortalSelect } from "../client-portal/fields";
import { PetThumbnail } from "../client-portal/ui";
import { ActionForm, Block, Empty, field, Status } from "../panel-ui";
import { PortalHeading } from "../private-portal";
import { useVetPortal } from "./shell";
import { AdminSelect, DateRange, SearchBox, allOption } from "../workspace-controls";
import { AccountFacts, ProfileBanner } from "../profile-card";
import { encodedPhoto, PhotoPicker, photoUrl } from "../client-portal/photos";

export function PublicationStatus({ published }: { published?: boolean }) {
  return <span className={`status ${published ? "status-completed" : ""}`}>{published ? "Publicado" : "Borrador"}</span>;
}

function VetVisits({ visits, empty }: { visits: Appointment[]; empty: string }) {
  if (!visits.length) return <Empty>{empty}</Empty>;
  return <ul className="portal-visits">{visits.map((visit) => <li key={visit.id}>
    <div className="portal-visit-main"><PetThumbnail pet={visit.pet} className="row-icon" size={18} /><div>
      <h3>{visit.pet.name} · {visit.service.name}</h3><p className="portal-visit-meta"><time dateTime={visit.slot.startsAt}>{showDateTime(visit.slot.startsAt)}</time><span>{visit.pet.owner.name}</span></p>
    </div></div>
    <Status status={visit.status} />
    <Link className="button button-outline button-small" href={vetConsultationPath(visit.id)}>{visit.record ? "Abrir registro" : canAttend(visit) ? "Atender cita" : "Ver cita"}</Link>
  </li>)}</ul>;
}

export function VetHome() {
  const { profile, visits } = useVetPortal();
  const groups = vetVisitGroups(visits);
  const dateLabel = new Intl.DateTimeFormat("es-PE", { dateStyle: "full", timeZone: "America/Lima" }).format(new Date());
  const count = groups.today.filter(({ status }) => status !== "CANCELLED").length;
  const stats = [
    ["Citas de hoy", count, vetPaths.agenda, CalendarDays], ["Pendientes de atención", groups.pending.length, vetPaths.consultations, Clock3],
    ["Consultas atendidas", groups.attended.length, vetPaths.history, ClipboardCheck],
  ] as const;
  return <>
    <header className="vet-welcome"><div><p className="section-label">{dateLabel}</p><h1>Hola, {profile.name.trim().split(/\s+/)[0]}.</h1><p>Revisa tu agenda y continúa con las atenciones asignadas.</p></div><Link className="button button-primary" href={vetPaths.agenda}><CalendarDays size={18} aria-hidden="true" /> Mi agenda</Link></header>
    <div className="portal-highlights">{stats.map(([label, value, href, Icon]) => <Link href={href} key={href}>
      <span className="portal-highlight-icon"><Icon size={20} aria-hidden="true" /></span><div><strong>{value}</strong><span>{label}</span></div><ArrowRight size={16} aria-hidden="true" />
    </Link>)}</div>
    <div className="portal-columns vet-overview">
      <Block title="Agenda de hoy" description="Horarios de Lima."><VetVisits visits={groups.today} empty="No tienes citas asignadas para hoy." /><Link href={vetPaths.agenda} className="public-text-link">Abrir agenda</Link></Block>
      <Block title="Próxima atención"><VetVisits visits={groups.upcoming.slice(0, 1)} empty="Todavía no tienes próximas citas." /><Link href={vetPaths.consultations} className="public-text-link">Ver consultas asignadas</Link></Block>
    </div>
  </>;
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
  const [kind, setKind] = useState("");
  const query = search.trim().toLocaleLowerCase("es-PE");
  const shown = patients.filter((pet) => (!kind || pet.species === kind) && [pet.name, pet.owner?.name, pet.breed].some((value) => value?.toLocaleLowerCase("es-PE").includes(query)));
  return <><PortalHeading title="Pacientes" description="Mascotas con atención asignada a tu cuenta." />
    <div className="panel-block workspace-filterbar"><SearchBox label="Buscar paciente" placeholder="Nombre, raza o titular" value={search} onChange={setSearch} /><AdminSelect label="Especie" value={kind} onChange={setKind} options={[allOption("Todas"), ...Object.entries(speciesLabel).map(([value, label]) => ({ value, label }))]} /></div>
    {shown.length ? <div className="portal-pet-grid">{shown.map((pet) => {
      return <article className="portal-pet-card" key={pet.id}><PetThumbnail pet={pet} className="portal-pet-icon" size={29} /><h2>{pet.name}</h2><p>{petSpecies(pet)}{pet.breed ? ` · ${pet.breed}` : ""}</p><p>{pet.owner?.name}</p>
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
    <Block title="Datos generales"><div className="portal-pet-overview"><PetThumbnail pet={pet} className="portal-pet-icon" size={35} /><dl className="portal-facts vet-facts">
      <div><dt>Titular</dt><dd>{pet.owner?.name || "Sin registrar"}</dd></div><div><dt>Especie</dt><dd>{petSpecies(pet)}</dd></div>
      <div><dt>Raza</dt><dd>{pet.breed || "Sin registrar"}</dd></div><div><dt>Sexo</dt><dd>{pet.sex === "MALE" ? "Macho" : pet.sex === "FEMALE" ? "Hembra" : "Sin registrar"}</dd></div>
      <div><dt>{pet.approximateAgeMonths != null ? "Edad declarada" : "Nacimiento"}</dt><dd>{pet.birthDate ? showDate(pet.birthDate) : pet.approximateAgeMonths != null ? approximateAge(pet.approximateAgeMonths) : "Sin registrar"}</dd></div>
      <div><dt>Peso declarado</dt><dd>{pet.weightKg != null ? `${pet.weightKg} kg` : "Sin registrar"}</dd></div>
      <div><dt>Esterilización</dt><dd>{pet.sterilized == null ? "Sin registrar" : pet.sterilized ? "Sí" : "No"}</dd></div>
    </dl></div>{pet.ownerNotes && <p className="pet-owner-notes"><strong>Observaciones del titular. </strong>{pet.ownerNotes}</p>}</Block>
    <div className="portal-actions"><Link className="button button-outline" href={vetPaths.history + "?paciente=" + encodeURIComponent(id)}>Historial clínico</Link><Link className="button button-outline" href={vetPaths.vaccines + "?paciente=" + encodeURIComponent(id)}>Carnet de vacunación</Link></div>
    <Block title="Consultas asignadas"><VetVisits visits={related} empty="No hay citas asignadas para este paciente." /></Block>
  </>;
}

export function VetRecords({ mode, initialPatient }: { mode: "history" | "vaccines"; initialPatient?: string }) {
  const { patients, visits } = useVetPortal();
  const [patient, setPatient] = useState(patients.some(({ id }) => id === initialPatient) ? initialPatient ?? "" : "");
  const [period, setPeriod] = useState({ from: "", to: "" });
  const [publication, setPublication] = useState("");
  const [doseStatus, setDoseStatus] = useState("");
  const history = newestVisits(visits.filter((visit) => visit.record && (!patient || visit.pet.id === patient)));
  const visibleHistory = history.filter((visit) => {
    const day = limaDay(visit.slot.startsAt);
    return (!period.from || day >= period.from) && (!period.to || day <= period.to) && (!publication || String(Boolean(visit.record?.published)) === publication);
  });
  const entries = vaccineEntries(history).filter(({ status }) => !doseStatus || status === doseStatus);
  return <>
    <PortalHeading title={mode === "history" ? "Historial clínico" : "Carnet de vacunación"} description={mode === "history" ? "Registros de tus propias consultas y su estado de publicación." : "Dosis registradas en tus atenciones. Abre la consulta para registrar otra dosis."} action={mode === "vaccines" ? <Link className="button button-outline" href={vetPaths.consultations}>Ir a Consultas</Link> : undefined} />
    <div className="panel-block vet-record-filters"><div className="workspace-filterbar"><PortalSelect label="Paciente" value={patient} onChange={setPatient} options={[{ value: "", label: "Todos los pacientes" }, ...patients.map((pet) => ({ value: pet.id, label: pet.name }))]} />
    {mode === "history" ? <AdminSelect label="Publicación" value={publication} onChange={setPublication} options={[allOption(), { value: "true", label: "Publicados" }, { value: "false", label: "Borradores" }]} /> : <AdminSelect label="Seguimiento" value={doseStatus} onChange={setDoseStatus} options={[allOption(), ...["Aplicada","Próxima","Para hoy","Vencida","Registro anterior"].map((value) => ({ value, label: value }))]} />}</div>
    {mode === "history" && <form className="workspace-filterbar" onSubmit={(event) => { event.preventDefault(); const data = new FormData(event.currentTarget); setPeriod({ from: field(data, "from"), to: field(data, "to") }); }}><DateRange /><button type="submit" className="button button-primary">Aplicar fechas</button></form>}</div>
    {mode === "history" ? visibleHistory.length ? <ol className="vet-timeline">{visibleHistory.map((visit) => visit.record && <li className="panel-block" key={visit.id}>
      <div className="portal-record-title"><div className="portal-record-label"><PetThumbnail pet={visit.pet} className="row-icon" size={18} /><h3>{visit.pet.name} · {visit.service.name}</h3></div><PublicationStatus published={visit.record.published} /></div>
      <p>{showDateTime(visit.slot.startsAt)}</p><dl className="portal-facts"><div><dt>Diagnóstico</dt><dd>{visit.record.diagnosis}</dd></div><div><dt>Tratamiento</dt><dd>{visit.record.treatment}</dd></div>{visit.record.instructions && <div><dt>Indicaciones</dt><dd>{visit.record.instructions}</dd></div>}{visit.record.notes && <div><dt>Notas internas</dt><dd>{visit.record.notes}</dd></div>}</dl>
      <Link href={vetConsultationPath(visit.id)} className="public-text-link">Abrir registro</Link>
    </li>)}</ol> : <Empty>Todavía no hay registros clínicos para esta vista.</Empty> : entries.length ? <div className="vet-vaccine-cards">{entries.map(({ vaccine, visit, status }) => <article className="panel-block" key={vaccine.id}>
      <div className="portal-record-title"><div className="portal-record-label"><PetThumbnail pet={visit.pet} className="row-icon" size={18} /><h3>{vaccine.name} · {visit.pet.name}</h3></div><span className={`status ${status === "Vencida" ? "status-cancelled" : status === "Aplicada" ? "status-completed" : "status-booked"}`}>{status}</span></div>
      <dl className="portal-facts vet-facts"><div><dt>Lote</dt><dd>{vaccine.batch}</dd></div><div><dt>Aplicación</dt><dd>{showDate(vaccine.appliedOn)}</dd></div><div><dt>Próxima dosis</dt><dd>{vaccine.nextDueOn ? showDate(vaccine.nextDueOn) : "Sin fecha registrada"}</dd></div></dl>
      <Link href={vetConsultationPath(visit.id) + "#vacunas"} className="public-text-link">Ver vacunación de la consulta</Link>
    </article>)}</div> : <Empty>Todavía no hay vacunas registradas para esta vista.</Empty>}
  </>;
}

export function VetProfile() {
  const { profile, run, busy } = useVetPortal();
  const [selection, choose] = useState<File | null>();
  return <><PortalHeading title="Mi perfil" description="Personaliza tu foto y consulta los datos profesionales de tu cuenta." />
    <ProfileBanner user={profile} endpoint="/vet/profile/photo" subtitle={profile.specialty} />
    <div className="profile-panels">
      <Block title="Datos profesionales">
        <AccountFacts user={profile} />
        <p className="portal-note">La administración de PetHouse gestiona el nombre, el correo y la especialidad.</p>
        <ActionForm label="Guardar fotografía" busy={busy} run={run} success="Tu fotografía se actualizó." onSave={async () => {
          if (selection === undefined) throw new Error("Elige una foto nueva o retira la actual.");
          await api("/vet/profile/photo", "PUT", { image: await encodedPhoto(selection) });
          choose(undefined);
        }}><PhotoPicker existing={photoUrl("/vet/profile/photo", profile.photo)} selection={selection} choose={choose} fallback={<UserRound size={27} aria-hidden="true" />} /></ActionForm>
      </Block>
      <Block title="Seguridad de la cuenta"><p>{profile.hasLocalPassword ? "Tu acceso usa el correo y la contraseña de la cuenta profesional." : "Esta cuenta no tiene una contraseña local configurada."}</p><p className="portal-note">Solicita a Administración cualquier cambio en tus credenciales profesionales.</p></Block>
    </div>
  </>;
}

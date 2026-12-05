"use client";

import { Ellipsis, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { api, showDate, type Pet } from "@/lib/api";
import { clientBookingPath, newestVisits, petPath, portalPaths } from "@/lib/client-portal";
import { approximateAge, petSpecies } from "@/lib/pet-profile";
import { Block, Empty } from "../panel-ui";
import { ClinicalRecords, VaccineRecords } from "./care";
import { PortalHeading, useClientPortal } from "./shell";
import { ClientVisits, ConfirmAction, speciesIcons } from "./ui";

function PetIcon({ pet }: { pet: Pet }) {
  const Icon = speciesIcons[pet.species];
  return <span className="portal-pet-icon"><Icon size={35} strokeWidth={1.65} aria-hidden="true" /></span>;
}

function PetActions({ pet, choose }: { pet: Pet; choose: (pet: Pet) => void }) {
  if (!pet.active) return null;
  return <details className="portal-menu portal-pet-menu">
    <summary aria-label={`Opciones de ${pet.name}`}><Ellipsis size={22} aria-hidden="true" /></summary>
    <div className="portal-dropdown">
      <Link className="portal-nav-item" href={petPath(pet.id) + "/editar"}>Editar datos</Link>
      <button className="portal-nav-item" type="button" onClick={(event) => { event.currentTarget.closest("details")?.removeAttribute("open"); choose(pet); }}>Archivar mascota</button>
    </div>
  </details>;
}

function useArchive() {
  const { refresh, report } = useClientPortal();
  const [candidate, choose] = useState<Pet>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  async function archive() {
    if (!candidate || busy) return;
    setBusy(true); setError(""); setNotice("");
    try {
      await api("/pets/" + encodeURIComponent(candidate.id), "DELETE");
      setNotice("Mascota archivada. Su historial seguirá disponible.");
      await refresh();
    } catch (failure) { setError(report(failure)); }
    finally { setBusy(false); choose(undefined); }
  }
  return {
    choose,
    feedback: <>{error && <p className="feedback error" role="alert">{error}</p>}{notice && <p className="feedback success" role="status">{notice}</p>}</>,
    dialog: candidate && <ConfirmAction title="Archivar mascota" text={`¿Quieres archivar a ${candidate.name}? Sus citas, vacunas e historial seguirán disponibles.`} action="Archivar mascota" close={() => choose(undefined)} confirm={archive} busy={busy} />,
  };
}

export function ClientPets() {
  const { pets } = useClientPortal();
  const { choose, feedback, dialog } = useArchive();
  return <>
    <PortalHeading title="Mis mascotas" description="Consulta los datos y el seguimiento de cada mascota." action={<Link className="button button-primary" href={portalPaths.addPet}><Plus size={18} aria-hidden="true" /> Añadir mascota</Link>} />
    {feedback}
    {pets.length ? <div className="portal-pet-grid">{pets.map((pet) => <article className="portal-pet-card" key={pet.id}>
      <div className="portal-pet-card-top"><PetIcon pet={pet} /><PetActions pet={pet} choose={choose} /></div>
      <h2>{pet.name}</h2><p>{petSpecies(pet)}{pet.breed ? ` · ${pet.breed}` : ""}</p>
      <span className={pet.active ? "status status-completed" : "status"}>{pet.active ? "Activa" : "Archivada"}</span>
      <Link className="public-text-link" href={petPath(pet.id)}>Ver ficha <span className="sr-only">de {pet.name}</span></Link>
    </article>)}</div> : <Empty>Añade tu primera mascota para organizar sus citas y consultar su historial.</Empty>}
    {dialog}
  </>;
}

export function MissingPet() {
  return <><PortalHeading title="Mascota no disponible" /><Empty>Esta mascota no aparece en tu cuenta.</Empty><Link className="public-text-link" href={portalPaths.pets}>Volver a mis mascotas</Link></>;
}

export function ClientPet({ petId }: { petId: string }) {
  const { pets, appointments, history } = useClientPortal();
  const { choose, feedback, dialog } = useArchive();
  const pet = pets.find(({ id }) => id === petId);
  if (!pet) return <MissingPet />;
  const records = history.filter((visit) => visit.pet.id === pet.id);
  return <>
    <Link className="public-text-link" href={portalPaths.pets}>Volver a mis mascotas</Link>
    <PortalHeading title={pet.name} description={pet.active ? "Ficha de tu mascota" : "Mascota archivada"} action={<div className="portal-actions">{pet.active && <Link className="button button-primary" href={clientBookingPath(pet.id)}>Reservar cita</Link>}<PetActions pet={pet} choose={choose} /></div>} />
    {feedback}
    <Block title="Datos generales"><div className="portal-pet-overview"><PetIcon pet={pet} /><dl className="portal-facts">
      <div><dt>Especie</dt><dd>{petSpecies(pet)}</dd></div><div><dt>Raza</dt><dd>{pet.breed || "Sin registrar"}</dd></div>
      <div><dt>{pet.approximateAgeMonths != null ? "Edad aproximada declarada" : "Nacimiento"}</dt><dd>{pet.birthDate ? showDate(pet.birthDate) : pet.approximateAgeMonths != null ? approximateAge(pet.approximateAgeMonths) : "Sin registrar"}</dd></div>
      <div><dt>Sexo</dt><dd>{pet.sex === "MALE" ? "Macho" : pet.sex === "FEMALE" ? "Hembra" : "Sin registrar"}</dd></div>
      <div><dt>Peso</dt><dd>{pet.weightKg != null ? `${pet.weightKg.toLocaleString("es-PE")} kg` : "Sin registrar"}</dd></div>
      <div><dt>Esterilización</dt><dd>{pet.sterilized == null ? "Sin registrar" : pet.sterilized ? "Sí" : "No"}</dd></div>
    </dl></div></Block>
    {pet.ownerNotes && <Block title="Observaciones del propietario"><p className="pet-owner-notes">{pet.ownerNotes}</p></Block>}
    <Block title="Citas"><ClientVisits visits={newestVisits(appointments.filter((visit) => visit.pet.id === pet.id))} /></Block>
    <section className="portal-records"><h2>Historial clínico</h2><ClinicalRecords visits={records} /></section>
    <section className="portal-records"><h2>Vacunas</h2><VaccineRecords visits={records} /></section>
    {dialog}
  </>;
}

"use client";

import { useEffect, useRef } from "react";
import { Bird, Cat, Dog, PawPrint, Rabbit, Rat } from "lucide-react";
import { canCancelVisit } from "@/lib/client-portal";
import { showDateTime, type Appointment, type Pet } from "@/lib/api";
import { Empty, Status } from "../panel-ui";
import { PrivatePicture, photoUrl } from "./photos";

export const speciesIcons = { DOG: Dog, CAT: Cat, RABBIT: Rabbit, BIRD: Bird, RODENT: Rat, OTHER: PawPrint };

export function PetThumbnail({ pet, className, size = 22, admin = false }: { pet: Pick<Pet, "id" | "species" | "photo">; className: string; size?: number; admin?: boolean }) {
  const Icon = speciesIcons[pet.species];
  return <span className={className + " portal-pet-thumbnail"} aria-hidden="true"><PrivatePicture
    src={photoUrl((admin ? "/admin" : "") + "/pets/" + encodeURIComponent(pet.id) + "/photo", pet.photo)}
    fallback={<Icon size={size} strokeWidth={1.7} />} /></span>;
}

export function ConfirmAction({ title, text, action, close, confirm, busy }: { title: string; text: string; action: string; close: () => void; confirm: () => void; busy: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (!dialog.current?.open) dialog.current?.showModal(); cancel.current?.focus(); }, []);
  return <dialog className="portal-dialog" ref={dialog} aria-labelledby="portal-confirm-title" aria-describedby="portal-confirm-description" onClose={close} onCancel={(event) => { if (busy) event.preventDefault(); }}>
    <div><h2 id="portal-confirm-title">{title}</h2><p id="portal-confirm-description">{text}</p><div className="portal-actions">
      <button type="button" className="button button-outline" ref={cancel} disabled={busy} onClick={() => dialog.current?.close()}>Volver</button>
      <button type="button" className="button button-primary" disabled={busy} onClick={confirm}>{busy ? "Procesando…" : action}</button>
    </div></div>
  </dialog>;
}

export function ClientVisits({ visits, cancel }: { visits: Appointment[]; cancel?: (visit: Appointment) => void }) {
  if (!visits.length) return <Empty>No hay citas en esta vista.</Empty>;
  const now = Date.now();
  return <ul className="portal-visits">{visits.map((visit) => {
    const pastReserved = visit.status === "BOOKED" && Date.parse(visit.slot.startsAt) <= now;
    return <li key={visit.id}>
      <div className="portal-visit-main"><PetThumbnail pet={visit.pet} className="row-icon" size={19} /><div><h3>{visit.pet.name} · {visit.service.name}</h3><p className="portal-visit-meta"><time dateTime={visit.slot.startsAt}>{showDateTime(visit.slot.startsAt)}</time><span>{visit.slot.vet.user.name}</span></p></div></div>
      {pastReserved ? <span className="status">Pendiente de cierre</span> : <Status status={visit.status} />}
      {cancel && canCancelVisit(visit, now) && <button type="button" className="button button-outline button-small" onClick={() => cancel(visit)}>Cancelar cita</button>}
    </li>;
  })}</ul>;
}

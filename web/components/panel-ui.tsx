"use client";

import { type FormEvent, type ReactNode } from "react";
import { CalendarDays, ClipboardPlus, PawPrint } from "lucide-react";
import { Appointment, showDate, showDateTime, statuses } from "@/lib/api";

export type Run = (action: () => Promise<unknown>, message: string) => Promise<boolean>;
export const field = (data: FormData, name: string) => String(data.get(name) ?? "").trim();
export const optional = (data: FormData, name: string) => field(data, name) || null;

export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty"><PawPrint size={22} aria-hidden="true" />{children}</div>;
}

export function Block({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return <section className="panel-block"><h2>{title}</h2>{description && <p className="muted block-description">{description}</p>}{children}</section>;
}

export function ActionForm({ children, busy, label, onSave, run, success, reset = false }: {
  children: ReactNode; busy: boolean; label: string; onSave: (data: FormData) => Promise<unknown>;
  run: Run; success: string; reset?: boolean;
}) {
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    if (await run(() => onSave(data), success) && reset) form.reset();
  }
  return <form onSubmit={submit} className="stack-form compact-form">
    <fieldset disabled={busy} className="form-fields">
      {children}
      <button className="button button-primary" type="submit">{busy ? "Guardando…" : label}</button>
    </fieldset>
  </form>;
}

export function Status({ status }: { status: Appointment["status"] }) {
  return <span className={"status status-" + status.toLowerCase()}>{statuses[status]}</span>;
}

export function VisitList({ visits, action }: { visits: Appointment[]; action?: (item: Appointment) => ReactNode }) {
  if (!visits.length) return <Empty>Por aquí todavía no hay citas.</Empty>;
  return <ul className="item-list">
    {visits.map((item) => (
      <li className="item-row" key={item.id}>
        <span className="row-icon"><CalendarDays size={20} aria-hidden="true" /></span>
        <div className="item-main">
          <strong>{item.pet.name} · {item.service.name}</strong>
          <span>{showDateTime(item.slot.startsAt)} · {item.slot.vet.user.name}</span>
          <span>{item.reason}</span>
        </div>
        <Status status={item.status} />
        {action?.(item)}
      </li>
    ))}
  </ul>;
}

export function HistoryList({ visits, staff }: { visits: Appointment[]; staff: boolean }) {
  if (!visits.length) return <Empty>Todavía no hay registros disponibles.</Empty>;
  return <div className="history-list">
    {visits.map(({ id, pet, service, slot, record }) => record && (
      <article className="history-card" key={id}>
        <div className="history-title"><ClipboardPlus size={22} aria-hidden="true" /><div><h3>{pet.name} · {service.name}</h3><p>{showDateTime(slot.startsAt)} · {slot.vet.user.name}</p></div></div>
        <dl>
          <div><dt>Diagnóstico</dt><dd>{record.diagnosis}</dd></div>
          <div><dt>Tratamiento</dt><dd>{record.treatment}</dd></div>
          {staff && record.notes && <div><dt>Notas internas</dt><dd>{record.notes}</dd></div>}
        </dl>
        {staff && <p className="muted">{record.published ? "Publicado para el cliente" : "Pendiente de publicar"}</p>}
        <h4>Vacunas registradas</h4>
        {record.vaccinations.length
          ? <ul>{record.vaccinations.map((vaccine) => <li key={vaccine.id}>{vaccine.name} · Lote {vaccine.batch} · {showDate(vaccine.appliedOn)}{vaccine.nextDueOn ? " · Próxima dosis " + showDate(vaccine.nextDueOn) : ""}</li>)}</ul>
          : <p className="muted">Sin vacunas en esta consulta.</p>}
      </article>
    ))}
  </div>;
}


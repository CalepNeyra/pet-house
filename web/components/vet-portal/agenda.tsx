"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { showDate, statuses, type Appointment } from "@/lib/api";
import { limaDay } from "@/lib/client-portal";
import { vetConsultationPath } from "@/lib/vet-portal";
import { Block, Empty, Status } from "../panel-ui";
import { PortalHeading } from "../private-portal";
import { AdminDate, AdminSelect, allOption, dateOffset, weekStart } from "../workspace-controls";
import { PetThumbnail } from "../client-portal/ui";
import { useVetPortal } from "./shell";

type View = "day" | "week" | "month";
const fmt = new Intl.DateTimeFormat("es-PE", { hour: "numeric", minute: "2-digit", timeZone: "America/Lima" });
const monthFormat = new Intl.DateTimeFormat("es-PE", { month: "long", year: "numeric", timeZone: "UTC" });
const weekFormat = new Intl.DateTimeFormat("es-PE", { weekday: "short", day: "numeric", timeZone: "UTC" });
const weekdays = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

function monthShift(day: string, step: number) {
  const [year, month] = day.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1 + step, 1)).toISOString().slice(0, 10);
}
const byTime = (a: Appointment, b: Appointment) => a.slot.startsAt.localeCompare(b.slot.startsAt);

export function VetAgenda() {
  const { visits } = useVetPortal();
  const today = limaDay(new Date());
  const [day, choose] = useState(today);
  const [view, setView] = useState<View>("week");
  const [status, setStatus] = useState("");
  const grouped = new Map<string, Appointment[]>();
  for (const visit of [...visits].sort(byTime)) {
    if (status && visit.status !== status) continue;
    const key = limaDay(visit.slot.startsAt);
    grouped.set(key, [...(grouped.get(key) ?? []), visit]);
  }
  const start = weekStart(day);
  const monthStart = monthShift(day, 0);
  const monthEnd = dateOffset(monthShift(day, 1), -1);
  const monthlyStart = weekStart(monthStart);
  const gridLength = Math.round((Date.parse(weekStart(monthEnd)) - Date.parse(monthlyStart)) / 86_400_000) + 7;
  const selected = grouped.get(day) ?? [];
  function move(delta: number) {
    choose(view === "month" ? monthShift(day, delta) : dateOffset(day, delta * (view === "week" ? 7 : 1)));
  }
  return <>
    <PortalHeading title="Mi agenda" description="Consulta tus atenciones asignadas en hora de Lima." />
    <section className="panel-block vet-calendar" aria-label="Calendario de atenciones">
      <div className="workspace-filterbar">
        <AdminDate label="Ir a fecha" value={day} onChange={choose} clearable={false} />
        <AdminSelect label="Estado" value={status} onChange={setStatus} options={[allOption(), ...Object.entries(statuses).map(([value, label]) => ({ value, label }))]} />
      </div>
      <div className="vet-agenda-controls">
        <div className="vet-calendar-period">
          <button type="button" className="button button-outline button-small admin-icon-button" aria-label="Periodo anterior" onClick={() => move(-1)}><ChevronLeft size={17} /></button>
          <strong>{view === "month" ? monthFormat.format(new Date(monthStart)) : view === "day" ? showDate(day) : showDate(start) + " – " + showDate(dateOffset(start, 6))}</strong>
          <button type="button" className="button button-outline button-small admin-icon-button" aria-label="Periodo siguiente" onClick={() => move(1)}><ChevronRight size={17} /></button>
        </div>
        <div className="vet-tabs" role="group" aria-label="Vista de agenda">{([["day", "Día"], ["week", "Semana"], ["month", "Mes"]] as const).map(([key, label]) =>
          <button type="button" key={key} aria-pressed={view === key} onClick={() => setView(key)}>{label}</button>)}
          <button type="button" onClick={() => choose(today)}>Hoy</button>
        </div>
      </div>
      {view === "week" && <div className="vet-week">{Array.from({ length: 7 }, (_, index) => {
        const date = dateOffset(start, index), entries = grouped.get(date) ?? [];
        return <section className="vet-week-cell" key={date}>
          <button type="button" aria-pressed={date === day} className="vet-calendar-day" onClick={() => choose(date)}>{weekFormat.format(new Date(date))}<span>{entries.length} {entries.length === 1 ? "cita" : "citas"}</span></button>
          {entries.map((entry) => <Link href={vetConsultationPath(entry.id)} className={"vet-calendar-visit vet-calendar-" + entry.status.toLowerCase()} key={entry.id}>
            <time dateTime={entry.slot.startsAt}>{fmt.format(new Date(entry.slot.startsAt))}</time><strong>{entry.pet.name}</strong><span>{statuses[entry.status]}</span>
          </Link>)}
        </section>;
      })}</div>}
      {view === "month" && <div className="vet-month" aria-label="Días del mes">
        {weekdays.map((weekday) => <span className="vet-month-label" key={weekday}>{weekday}</span>)}
        {Array.from({ length: gridLength }, (_, index) => {
          const date = dateOffset(monthlyStart, index), entries = grouped.get(date) ?? [];
          const states = [...new Set(entries.map((entry) => entry.status))];
          return <button type="button" key={date} aria-pressed={date === day} aria-label={showDate(date) + " · " + entries.length + " citas" + states.map((state) => " · " + statuses[state]).join("")} data-outside={date < monthStart || date > monthEnd} onClick={() => choose(date)}>
            <strong>{Number(date.slice(-2))}</strong>{entries.length > 0 && <span className="vet-calendar-count">{entries.length}<span className="sr-only"> citas</span></span>}
            {states.length > 0 && <span className="vet-month-states" aria-hidden="true">{states.map((state) => <i className={"vet-dot-" + state.toLowerCase()} key={state} />)}</span>}
          </button>;
        })}
      </div>}
    </section>
    <Block title={"Atenciones del " + showDate(day)}>
      {selected.length ? <ul className="portal-visits">{selected.map((entry) => <li key={entry.id}>
        <div className="portal-visit-main"><PetThumbnail pet={entry.pet} className="row-icon" /><div>
          <h3>{entry.pet.name} · {entry.service.name}</h3><p className="portal-visit-meta"><time dateTime={entry.slot.startsAt}>{fmt.format(new Date(entry.slot.startsAt))}</time><span>{entry.pet.owner.name}</span></p>
        </div></div><Status status={entry.status} />
        <Link href={vetConsultationPath(entry.id)} className="button button-outline button-small">Abrir cita</Link>
      </li>)}</ul> : <Empty>No hay atenciones asignadas para este día.</Empty>}
    </Block>
  </>;
}

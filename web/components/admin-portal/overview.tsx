"use client";

import { ArrowRight, CalendarDays, Clock3, PawPrint, Stethoscope, Users } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { adminPath, query, type Activity, type Overview, type Report } from "@/lib/admin-portal";
import { showDate, showDateTime, statuses } from "@/lib/api";
import { Block, Empty, Status, field } from "../panel-ui";
import { PortalHeading } from "../private-portal";
import { Resource, useResource } from "./shell";

const kinds = ["BOOKED", "COMPLETED", "CANCELLED"] as const;
const weekday = new Intl.DateTimeFormat("es-PE", { weekday: "short", timeZone: "UTC" });

function ActivityBars({ activity }: { activity: Activity[] }) {
  const range = Math.max(1, ...activity.map((day) => kinds.reduce((total, key) => total + day[key], 0)));
  if (activity.every((day) => kinds.every((key) => day[key] === 0))) return <Empty>Sin actividad en este periodo.</Empty>;
  return <figure className="admin-chart">
    <ul aria-label="Citas por día" className="admin-chart-days">{activity.map((row) =>
      <li key={row.day} aria-label={showDate(row.day) + ". " + kinds.map((key) => statuses[key] + ": " + row[key]).join(", ")}>
        <div className="admin-chart-bar" aria-hidden="true">{kinds.map((key) => <span key={key} className={"admin-bar-" + key.toLowerCase()} style={{ height: (row[key] / range) * 100 + "%" }} />)}</div>
        <span aria-hidden="true">{weekday.format(new Date(row.day))}</span>
      </li>
    )}</ul>
    <figcaption>{kinds.map((key) => <span key={key}><i className={"admin-bar-" + key.toLowerCase()} />{statuses[key]}</span>)}</figcaption>
  </figure>;
}

export function OverviewPage() {
  const result = useResource<Overview>("/admin/overview");
  return <>
    <PortalHeading title="Resumen de la clínica" description="Coordina la atención y consulta la actividad de PetHouse." action={<Link className="button button-primary" href={adminPath("citas")}><CalendarDays size={18} /> Gestionar citas</Link>} />
    <Resource result={result}>{(data) => {
      const cards = [
        ["Citas del día", data.appointmentsToday, "citas", CalendarDays],
        ["Veterinarios activos", data.vetsActive, "veterinarios", Stethoscope],
        ["Clientes registrados", data.clients, "clientes", Users],
        ["Mascotas registradas", data.pets, "mascotas", PawPrint],
      ] as const;
      return <>
        <ul className="admin-metrics">{cards.map(([label, count, route, Icon]) => <li key={route}>
          <Link href={adminPath(route)}><span className="row-icon"><Icon size={19} aria-hidden="true" /></span><span><strong>{count}</strong>{label}</span><ArrowRight size={16} aria-hidden="true" /></Link>
        </li>)}</ul>
        <div className="admin-dashboard">
          <Block title="Actividad de citas" description="Últimos siete días, según la hora de Lima.">
            <ActivityBars activity={data.activity} />
            <Link className="admin-inline-link" href={adminPath("reportes")}>Consultar reportes <ArrowRight size={15} /></Link>
          </Block>
          <Block title="Próximas atenciones">
            {data.upcoming.length ? <ul className="admin-list">{data.upcoming.map((visit) => <li key={visit.id}>
              <div><strong>{visit.pet.name} · {visit.service.name}</strong><span><time dateTime={visit.slot.startsAt}>{showDateTime(visit.slot.startsAt)}</time> · {visit.slot.vet.user.name}</span></div>
              <Status status={visit.status} />
            </li>)}</ul> : <Empty>No hay atenciones próximas.</Empty>}
          </Block>
        </div>
        <Block title="Operaciones frecuentes"><div className="portal-actions">
          <Link className="button button-outline" href={adminPath("horarios")}><Clock3 size={17} /> Configurar horarios</Link>
          <Link className="button button-outline" href={adminPath("veterinarios")}><Stethoscope size={17} /> Gestionar veterinarios</Link>
          <Link className="button button-outline" href={adminPath("servicios")}>Administrar servicios</Link>
        </div></Block>
      </>;
    }}</Resource>
  </>;
}

export function Reports() {
  const [period, setPeriod] = useState({ from: "", to: "" });
  const result = useResource<Report>("/admin/reports?" + query(period));
  return <>
    <PortalHeading title="Reportes" description="Actividad real de las citas por fecha programada y estado." />
    <form className="panel-block admin-filters" onSubmit={(event) => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      setPeriod({ from: field(data, "from"), to: field(data, "to") });
    }}>
      <label>Desde<input type="date" name="from" /></label>
      <label>Hasta<input type="date" name="to" /></label>
      <button className="button button-primary" type="submit">Consultar periodo</button>
    </form>
    <Resource result={result}>{(data) => <>
      <div className="admin-dashboard">
        <Block title="Citas por estado" description={showDate(data.activity[0].day) + " a " + showDate(data.activity[data.activity.length - 1].day)}>
          <ul className="admin-list">{kinds.map((key) => <li key={key}><Status status={key} /><strong>{data.totals[key]}</strong></li>)}</ul>
        </Block>
        <Block title="Citas por servicio" description="Incluye todos los estados en el periodo consultado.">
          {data.services.length ? <ul className="admin-list">{data.services.map(({ name, count }) => <li key={name}><strong>{name}</strong><span>{count}</span></li>)}</ul> : <Empty>No hay citas registradas en este periodo.</Empty>}
        </Block>
      </div>
      <Block title="Detalle por día">
        <ul className="admin-list">{data.activity.filter((row) => kinds.some((key) => row[key])).map((row) => <li key={row.day}><strong>{showDate(row.day)}</strong><span>{row.BOOKED} reservadas · {row.COMPLETED} atendidas · {row.CANCELLED} canceladas</span></li>)}</ul>
        {kinds.every((key) => data.totals[key] === 0) && <Empty>No hay actividad en las fechas elegidas.</Empty>}
      </Block>
    </>}</Resource>
  </>;
}

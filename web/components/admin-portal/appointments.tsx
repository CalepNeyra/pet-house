"use client";

import { useState } from "react";
import { query, type AdminService, type AdminVisit, type Page } from "@/lib/admin-portal";
import { api, showDateTime, statuses, type AdminUser, type Slot } from "@/lib/api";
import { limaDay } from "@/lib/client-portal";
import { ActionForm, Block, Empty, field, Status } from "../panel-ui";
import { PortalHeading } from "../private-portal";
import { Resource, useAdmin, useResource } from "./shell";

export function Pagination({ page, total, pageSize, setPage }: Omit<Page<unknown>, "items"> & { setPage: (page: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return <div className="admin-pagination" aria-label="Paginación">
    <span>{total} registros · Página {page} de {pages}</span>
    <button className="button button-outline button-small" disabled={page <= 1} onClick={() => setPage(page - 1)}>Anterior</button>
    <button className="button button-outline button-small" disabled={page >= pages} onClick={() => setPage(page + 1)}>Siguiente</button>
  </div>;
}

export function VetOptions({ users, active = false }: { users: AdminUser[]; active?: boolean }) {
  return users.filter((user) => user.vet && (!active || user.active)).map((user) => <option key={user.id} value={user.vet?.id}>{user.name}{user.active ? "" : " (inactivo)"}</option>);
}

function Assignment({ visit, users, close }: { visit: AdminVisit; users: AdminUser[]; close: () => void }) {
  const { run, busy } = useAdmin();
  const [day, setDay] = useState(limaDay(visit.slot.startsAt) < limaDay(new Date().toISOString()) ? limaDay(new Date().toISOString()) : limaDay(visit.slot.startsAt));
  const [vetId, setVet] = useState("");
  const result = useResource<Slot[]>(day ? "/admin/appointments/" + visit.id + "/availability?" + query({ day, vetId }) : "");
  return <Block title="Asignar o reprogramar cita" description={visit.pet.name + " · " + visit.service.name + " · " + visit.durationMinutes + " min"}>
    <div className="admin-filters">
      <label>Fecha<input type="date" min={limaDay(new Date().toISOString())} value={day} onChange={(event) => setDay(event.target.value)} /></label>
      <label>Profesional<select value={vetId} onChange={(event) => setVet(event.target.value)}><option value="">Todos los activos</option><VetOptions users={users} active /></select></label>
    </div>
    {!day ? <Empty>Selecciona una fecha.</Empty> : <Resource result={result}>{(slots) => slots.length ?
      <ActionForm label="Confirmar asignación" busy={busy} run={run} success="Se actualizó el turno de la cita." onSave={async (data) => {
        await api("/admin/appointments/" + visit.id + "/assignment", "PUT", { slotId: field(data, "slotId") });
        close();
      }}>
        <label>Turno disponible<select key={day + vetId} name="slotId" defaultValue="" required><option value="">Selecciona un turno</option>
          {slots.map((slot) => <option key={slot.id} value={slot.id}>{showDateTime(slot.startsAt)} · {slot.vet.user.name}</option>)}
        </select></label>
      </ActionForm> : <Empty>No hay turnos disponibles para esta atención.</Empty>}</Resource>}
    <button type="button" className="button button-outline button-small" onClick={close}>Cerrar asignación</button>
  </Block>;
}

export function Appointments() {
  const [filters, setFilters] = useState({ from: "", to: "", status: "", serviceId: "", vetId: "" });
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<AdminVisit>();
  const [cancel, setCancel] = useState<string>();
  const { busy, run } = useAdmin();
  const users = useResource<AdminUser[]>("/admin/users");
  const services = useResource<AdminService[]>("/admin/services");
  const visits = useResource<Page<AdminVisit>>("/admin/appointments?" + query({ ...filters, page }));
  return <>
    <PortalHeading title="Gestión de citas" description="Consulta las reservas, cambia el turno o el profesional y gestiona cancelaciones." />
    <Resource result={users}>{(roster) => <Resource result={services}>{(catalog) =>
      <form className="panel-block admin-filters" onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        setPage(1); setFilters({ from: field(data, "from"), to: field(data, "to"), status: field(data, "status"), serviceId: field(data, "serviceId"), vetId: field(data, "vetId") });
      }}>
        <label>Desde<input name="from" type="date" /></label>
        <label>Hasta<input name="to" type="date" /></label>
        <label>Estado<select name="status"><option value="">Todos</option>{Object.entries(statuses).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
        <label>Servicio<select name="serviceId"><option value="">Todos</option>{catalog.map((service) => <option key={service.id} value={service.id}>{service.name}</option>)}</select></label>
        <label>Veterinario<select name="vetId"><option value="">Todos</option><VetOptions users={roster} /></select></label>
        <button className="button button-primary" type="submit">Aplicar filtros</button>
      </form>
    }</Resource>}</Resource>
    {selected && <Assignment key={selected.id} visit={selected} users={users.data || []} close={() => setSelected(undefined)} />}
    <Resource result={visits}>{(data) => <Block title="Citas registradas">
      {data.items.length ? <ul className="admin-list admin-appointments">{data.items.map((visit) => <li key={visit.id}>
        <div><strong>{visit.pet.name} · {visit.service.name}</strong><span><time dateTime={visit.slot.startsAt}>{showDateTime(visit.slot.startsAt)}</time> · {visit.durationMinutes} min</span>
          <span>Titular: {visit.pet.owner.name} · Veterinario: {visit.slot.vet.user.name}</span></div>
        <Status status={visit.status} />
        {visit.status === "BOOKED" && (cancel === visit.id ? <div className="admin-row-actions"><span>¿Confirmas la cancelación?</span>
          <button type="button" className="button button-primary button-small" disabled={busy} onClick={() => void run(async () => {
            await api("/appointments/" + visit.id + "/cancel", "POST");
            setCancel(undefined); if (selected?.id === visit.id) setSelected(undefined);
          }, "Cita cancelada.")}>Confirmar</button>
          <button type="button" className="button button-outline button-small" onClick={() => setCancel(undefined)}>Volver</button></div>
          : <div className="admin-row-actions"><button type="button" className="button button-outline button-small" onClick={() => setSelected(visit)}>Asignar o mover</button><button className="button button-outline button-small" type="button" onClick={() => setCancel(visit.id)}>Cancelar</button></div>)}
      </li>)}</ul> : <Empty>No hay citas para estos filtros.</Empty>}
      <Pagination {...data} setPage={setPage} />
    </Block>}</Resource>
  </>;
}

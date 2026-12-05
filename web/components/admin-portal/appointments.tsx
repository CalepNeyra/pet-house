"use client";

import { CalendarClock, Filter, Info, XCircle } from "lucide-react";
import { useState } from "react";
import { query, type AdminService, type AdminVisit, type Page } from "@/lib/admin-portal";
import { api, showDateTime, statuses, type AdminUser, type Slot } from "@/lib/api";
import { limaDay } from "@/lib/client-portal";
import { ActionForm, Block, Empty, field, Status } from "../panel-ui";
import { PortalHeading } from "../private-portal";
import { AdminDate, AdminDialog, AdminSelect, allOption, Cell, DataTable, DateRange, RowMenu } from "../workspace-controls";
import { PetThumbnail } from "../client-portal/ui";
import { Resource, useAdmin, useResource } from "./shell";

export function Pagination({ page, total, pageSize, setPage }: Omit<Page<unknown>, "items"> & { setPage: (page: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return <div className="admin-pagination" aria-label="Paginación">
    <span>{total} registros · Página {page} de {pages}</span>
    {pages > 1 && <><button className="button button-outline button-small" type="button" disabled={page <= 1} onClick={() => setPage(page - 1)}>Anterior</button>
    <button className="button button-outline button-small" type="button" disabled={page >= pages} onClick={() => setPage(page + 1)}>Siguiente</button></>}
  </div>;
}

export function vetOptions(users: AdminUser[], active = false) {
  return users.flatMap((user) => user.vet && (!active || user.active) ? [{ value: user.vet.id, label: user.name + (user.active ? "" : " (inactivo)") }] : []);
}

function VisitFacts({ visit }: { visit: AdminVisit }) {
  return <dl className="portal-facts">
    <div><dt>Mascota</dt><dd>{visit.pet.name}</dd></div><div><dt>Titular</dt><dd>{visit.pet.owner.name}</dd></div>
    <div><dt>Servicio</dt><dd>{visit.service.name} · {visit.durationMinutes} min</dd></div><div><dt>Veterinario</dt><dd>{visit.slot.vet.user.name}</dd></div>
    <div><dt>Fecha y hora</dt><dd><time dateTime={visit.slot.startsAt}>{showDateTime(visit.slot.startsAt)}</time></dd></div><div><dt>Estado</dt><dd><Status status={visit.status} /></dd></div>
    <div><dt>Motivo registrado</dt><dd>{visit.reason}</dd></div>
  </dl>;
}

function Assignment({ visit, users, close }: { visit: AdminVisit; users: AdminUser[]; close: () => void }) {
  const { run, busy } = useAdmin();
  const today = limaDay(new Date());
  const [day, setDay] = useState(limaDay(visit.slot.startsAt) < today ? today : limaDay(visit.slot.startsAt));
  const [vetId, setVet] = useState("");
  const result = useResource<Slot[]>("/admin/appointments/" + visit.id + "/availability?" + query({ day, vetId }));
  return <AdminDialog title="Asignar o reprogramar cita" description={visit.pet.name + " · " + visit.service.name + " · " + visit.durationMinutes + " min"} close={close} busy={busy}>
    <div className="workspace-filterbar">
      <AdminDate label="Fecha" min={today} value={day} onChange={setDay} clearable={false} />
      <AdminSelect label="Profesional" value={vetId} onChange={setVet} options={[allOption("Todos los activos"), ...vetOptions(users, true)]} />
    </div>
    <Resource result={result}>{(slots) => slots.length ?
      <ActionForm key={day + ":" + vetId} label="Confirmar asignación" busy={busy} run={run} success="Se actualizó el turno de la cita." onSave={async (data) => {
        const slotId = field(data, "slotId");
        if (!slotId) throw new Error("Selecciona un turno disponible.");
        await api("/admin/appointments/" + visit.id + "/assignment", "PUT", { slotId });
        close();
      }}>
        <AdminSelect name="slotId" label="Turno disponible" options={slots.map((slot) => ({ value: slot.id, label: showDateTime(slot.startsAt) + " · " + slot.vet.user.name }))} />
      </ActionForm> : <Empty>No hay turnos disponibles para esta atención.</Empty>}</Resource>
  </AdminDialog>;
}

export function Appointments() {
  const [filters, setFilters] = useState({ from: "", to: "", status: "", serviceId: "", vetId: "" });
  const [page, setPage] = useState(1);
  const [selection, choose] = useState<{ view: "detail" | "move" | "cancel"; visit: AdminVisit }>();
  const { busy, run } = useAdmin();
  const users = useResource<AdminUser[]>("/admin/users");
  const services = useResource<AdminService[]>("/admin/services");
  const visits = useResource<Page<AdminVisit>>("/admin/appointments?" + query({ ...filters, page }));
  const close = () => choose(undefined);
  return <>
    <PortalHeading title="Gestión de citas" description="Consulta reservas, organiza los turnos y gestiona cancelaciones." />
    <Resource result={users}>{(roster) => <Resource result={services}>{(catalog) =>
      <form className="panel-block workspace-filterbar" onSubmit={(event) => {
        event.preventDefault(); const data = new FormData(event.currentTarget);
        setPage(1); setFilters({ from: field(data, "from"), to: field(data, "to"), status: field(data, "status"), serviceId: field(data, "serviceId"), vetId: field(data, "vetId") });
      }}>
        <DateRange />
        <AdminSelect name="status" label="Estado" options={[allOption(), ...Object.entries(statuses).map(([value, label]) => ({ value, label }))]} />
        <AdminSelect name="serviceId" label="Servicio" options={[allOption(), ...catalog.map(({ id, name }) => ({ value: id, label: name }))]} />
        <AdminSelect name="vetId" label="Veterinario" options={[allOption(), ...vetOptions(roster)]} />
        <button className="button button-primary" type="submit"><Filter size={16} aria-hidden="true" /> Aplicar filtros</button>
      </form>
    }</Resource>}</Resource>
    <Resource result={visits}>{(data) => <Block title="Citas registradas">
      {data.items.length ? <DataTable label="Citas registradas" headers={["Paciente y servicio", "Fecha · Lima", "Veterinario", "Estado", "Acciones"]}>
        {data.items.map((visit) => <tr key={visit.id}>
          <Cell label="Paciente y servicio"><div className="workspace-person"><PetThumbnail admin pet={visit.pet} className="row-icon" /><div><strong>{visit.pet.name}</strong><small>{visit.service.name} · {visit.durationMinutes} min</small></div></div></Cell>
          <Cell label="Fecha · Lima"><time dateTime={visit.slot.startsAt}>{showDateTime(visit.slot.startsAt)}</time></Cell>
          <Cell label="Veterinario">{visit.slot.vet.user.name}</Cell>
          <Cell label="Estado"><Status status={visit.status} /></Cell>
          <Cell label="Acciones"><RowMenu label={"Opciones de la cita de " + visit.pet.name}>
            <button type="button" onClick={() => choose({ view: "detail", visit })}><Info size={16} /> Ver detalle</button>
            {visit.status === "BOOKED" && <><button type="button" onClick={() => choose({ view: "move", visit })}><CalendarClock size={16} /> Reprogramar</button>
              <button type="button" onClick={() => choose({ view: "cancel", visit })}><XCircle size={16} /> Cancelar cita</button></>}
          </RowMenu></Cell>
        </tr>)}
      </DataTable> : <Empty>No hay citas para estos filtros.</Empty>}
      <Pagination {...data} setPage={setPage} />
    </Block>}</Resource>
    {selection?.view === "detail" && <AdminDialog title="Detalle de la cita" close={close}><VisitFacts visit={selection.visit} /></AdminDialog>}
    {selection?.view === "move" && <Assignment key={selection.visit.id} visit={selection.visit} users={users.data || []} close={close} />}
    {selection?.view === "cancel" && <AdminDialog title="Cancelar cita" description={selection.visit.pet.name + " · " + showDateTime(selection.visit.slot.startsAt)} close={close} busy={busy}>
      <p>El turno volverá a quedar disponible según las reglas de la agenda.</p>
      <div className="portal-actions"><button className="button button-outline" type="button" onClick={close} disabled={busy}>Conservar cita</button>
        <button className="button button-primary" type="button" disabled={busy} onClick={() => void run(async () => {
          await api("/appointments/" + selection.visit.id + "/cancel", "POST"); close();
        }, "Cita cancelada.")}>{busy ? "Cancelando…" : "Confirmar cancelación"}</button></div>
    </AdminDialog>}
  </>;
}

"use client";

import { useState } from "react";
import { Clock3, Stethoscope, Users } from "lucide-react";
import { AdminUser, api, Appointment, roleLabel, Role, Service, showDateTime, showPrice, Slot } from "@/lib/api";
import { ActionForm, Block, Empty, field, type Run, VisitList } from "./panel-ui";

type Actions = { busy: boolean; run: Run };

export function AdminUsers({ users, busy, run, currentId }: Actions & { users: AdminUser[]; currentId: string }) {
  const [editing, setEditing] = useState<AdminUser | null>(null);
  const [role, setRole] = useState<Role>("CLIENT");
  return <div className="panel-columns">
    <Block title="Usuarios y veterinarios">
      {users.length ? <ul className="item-list">{users.map((user) => <li className="item-row" key={user.id}>
        <span className="row-icon"><Users size={20} aria-hidden="true" /></span>
        <div className="item-main"><strong>{user.name}</strong><span>{user.email} · {roleLabel[user.role]}</span>
          {user.vet && <span>{user.vet.specialty}</span>}</div>
        <span className={"status " + (user.active ? "status-completed" : "status-cancelled")}>{user.active ? "Activa" : "Inactiva"}</span>
        <button className="button button-outline button-small" type="button" disabled={busy} onClick={() => setEditing(user)}>Editar</button>
      </li>)}</ul> : <Empty>Todavía no hay usuarios.</Empty>}
    </Block>
    <Block title={editing ? "Editar cuenta" : "Crear cuenta"} description={editing ? editing.email : "Registra clientes, veterinarios o administradores."}>
      <ActionForm key={editing?.id || "new"} busy={busy} run={run} label={editing ? "Guardar cuenta" : "Crear usuario"}
        success={editing ? "Cuenta actualizada." : "Cuenta creada."} reset={!editing} onSave={async (data) => {
          const name = field(data, "name");
          const specialty = field(data, "specialty") || undefined;
          if (editing) {
            await api("/admin/users/" + editing.id, "PUT", { name, active: editing.id === currentId || data.has("active"), specialty });
            setEditing(null);
            return;
          }
          await api("/admin/users", "POST", { name, email: field(data, "email"), password: String(data.get("password")), role, specialty });
          setRole("CLIENT");
        }}>
        <label>Nombre<input maxLength={100} minLength={2} name="name" required defaultValue={editing?.name} /></label>
        {editing ? <label className="checkbox-label"><input type="checkbox" name="active" defaultChecked={editing.active} disabled={editing.id === currentId} /> Cuenta activa</label>
          : <>
            <label>Correo electrónico<input type="email" maxLength={254} name="email" required /></label>
            <label>Contraseña inicial<input type="password" name="password" minLength={8} maxLength={72} autoComplete="new-password" required /></label>
            <label>Rol<select name="role" value={role} onChange={(event) => setRole(event.target.value as Role)}>
              {Object.entries(roleLabel).map(([key, label]) => <option value={key} key={key}>{label}</option>)}
            </select></label>
          </>}
        {(editing ? editing.role === "VET" : role === "VET") && <label>Especialidad<input name="specialty" maxLength={100} defaultValue={editing?.vet?.specialty} required /></label>}
        {editing && <button className="button button-outline" type="button" onClick={() => setEditing(null)}>Cancelar edición</button>}
      </ActionForm>
    </Block>
  </div>;
}

export function AdminServices({ services, busy, run }: Actions & { services: Service[] }) {
  const [editing, setEditing] = useState<Service | null>(null);
  return <div className="panel-columns">
    <Block title="Catálogo de servicios">
      {services.length ? <ul className="item-list">{services.map((service) => <li className="item-row" key={service.id}>
        <span className="row-icon"><Stethoscope size={20} aria-hidden="true" /></span>
        <div className="item-main"><strong>{service.name} · {showPrice(service.priceCents)}</strong><span>{service.description}</span></div>
        <span className={"status " + (service.active ? "status-completed" : "status-cancelled")}>{service.active ? "Publicado" : "Oculto"}</span>
        <button className="button button-outline button-small" type="button" disabled={busy} onClick={() => setEditing(service)}>Editar</button>
      </li>)}</ul> : <Empty>No hay servicios. Agrega el primero al catálogo.</Empty>}
    </Block>
    <Block title={editing ? "Editar servicio" : "Añadir servicio"} description="Cada servicio ocupa un turno de 30 minutos.">
      <ActionForm key={editing?.id || "new"} busy={busy} run={run} label={editing ? "Guardar servicio" : "Crear servicio"} reset={!editing}
        success={editing ? "Servicio actualizado." : "Servicio creado."} onSave={async (data) => {
          await api(editing ? "/admin/services/" + editing.id : "/admin/services", editing ? "PUT" : "POST", {
            name: field(data, "name"), description: field(data, "description"), priceCents: Math.round(Number(field(data, "price")) * 100), active: data.has("active"),
          });
          if (editing) setEditing(null);
        }}>
        <label>Nombre<input name="name" maxLength={80} minLength={2} defaultValue={editing?.name} required /></label>
        <label>Descripción<textarea name="description" rows={4} maxLength={500} minLength={5} defaultValue={editing?.description} required /></label>
        <label>Precio (S/)<input name="price" inputMode="decimal" type="number" max={10000} min={0} step="0.01" defaultValue={editing ? editing.priceCents / 100 : undefined} required /></label>
        <label className="checkbox-label"><input type="checkbox" name="active" defaultChecked={editing?.active ?? true} /> Publicar en el catálogo</label>
        {editing && <button className="button button-outline" type="button" onClick={() => setEditing(null)}>Cancelar edición</button>}
      </ActionForm>
    </Block>
  </div>;
}

const times = Array.from({ length: 48 }, (_, step) => {
  const hour = String(Math.floor(step / 2)).padStart(2, "0");
  return hour + (step % 2 ? ":30" : ":00");
});

export function AdminSchedule({ slots, users, busy, run }: Actions & { slots: Slot[]; users: AdminUser[] }) {
  const [vetFilter, setVetFilter] = useState("");
  const practitioners = users.filter((user) => user.vet && user.active);
  const displayed = slots.filter((slot) => !vetFilter || slot.vet.id === vetFilter);
  return <div className="panel-columns">
    <Block title="Horarios de atención" description="Turnos futuros en hora de Lima.">
      {practitioners.length > 0 && <label className="filter-label">Veterinario<select value={vetFilter} onChange={(event) => setVetFilter(event.target.value)}>
        <option value="">Todos</option>
        {practitioners.map((user) => <option key={user.id} value={user.vet?.id}>{user.name}</option>)}
      </select></label>}
      {displayed.length ? <ul className="item-list schedule-list">{displayed.map((slot) => {
        const booked = Boolean(slot.appointments?.length);
        return <li className="item-row" key={slot.id}>
          <span className="row-icon"><Clock3 size={20} aria-hidden="true" /></span>
          <div className="item-main"><strong>{showDateTime(slot.startsAt)}</strong><span>{slot.vet.user.name}</span></div>
          <span className={"status " + (!slot.active ? "status-cancelled" : booked ? "status-booked" : "status-completed")}>{!slot.active ? "Cerrado" : booked ? "Ocupado" : "Disponible"}</span>
          <button className="button button-outline button-small" type="button" disabled={busy || booked}
            onClick={() => void run(() => api("/admin/slots/" + slot.id, "PUT", { active: !slot.active }), slot.active ? "Turno cerrado." : "Turno reabierto.")}>
            {slot.active ? "Cerrar" : "Reabrir"}
          </button>
        </li>;
      })}</ul> : <Empty>No hay turnos para la selección.</Empty>}
    </Block>
    <Block title="Abrir turno" description="Cada turno dura 30 minutos.">
      {!practitioners.length ? <Empty>Primero registra a un veterinario activo.</Empty> : <ActionForm busy={busy} run={run} label="Publicar turno" success="Turno publicado." reset onSave={(data) => {
        const startsAt = field(data, "date") + "T" + field(data, "time") + ":00-05:00";
        if (new Date(startsAt).getTime() <= Date.now()) throw new Error("Selecciona una fecha y hora futuras.");
        return api("/admin/slots", "POST", { vetId: field(data, "vetId"), startsAt });
      }}>
        <label>Veterinario<select name="vetId" defaultValue="" required><option value="" disabled>Selecciona un veterinario</option>
          {practitioners.map((user) => <option key={user.id} value={user.vet?.id}>{user.name} · {user.vet?.specialty}</option>)}
        </select></label>
        <label>Fecha<input name="date" type="date" required /></label>
        <label>Hora de Lima<select name="time" defaultValue="" required><option value="" disabled>Selecciona una hora</option>
          {times.map((time) => <option key={time}>{time}</option>)}
        </select></label>
      </ActionForm>}
    </Block>
  </div>;
}

export function AdminAppointments({ visits, busy, run }: Actions & { visits: Appointment[] }) {
  return <Block title="Citas de la clínica" description="Supervisa todas las reservas en hora de Lima.">
    <VisitList visits={visits} action={(item) => item.status === "BOOKED" && (
      <button className="button button-outline button-small" type="button" disabled={busy} onClick={() => {
        if (window.confirm("¿Cancelar la cita de " + item.pet.name + "?")) void run(() => api("/appointments/" + item.id + "/cancel", "POST"), "Cita cancelada.");
      }}>Cancelar cita</button>
    )} />
  </Block>;
}

"use client";

import { useState } from "react";
import { api, showDateTime, type AdminUser, type Slot, type User } from "@/lib/api";
import { query, type Settings } from "@/lib/admin-portal";
import { limaDay } from "@/lib/client-portal";
import { PasswordField } from "../client-portal/profile";
import { ActionForm, Block, Empty, field, optional } from "../panel-ui";
import { PortalHeading } from "../private-portal";
import { VetOptions } from "./appointments";
import { Availability } from "./catalog";
import { Resource, useAdmin, useResource } from "./shell";

const times = Array.from({ length: 48 }, (_, i) => String(Math.floor(i / 2)).padStart(2, "0") + (i % 2 ? ":30" : ":00"));
const weekdays = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
function TimeOptions({ midnight = false }: { midnight?: boolean }) {
  return <>{times.map((time) => <option key={time}>{time}</option>)}{midnight && <option>24:00</option>}</>;
}

export function Schedule({ initialVet }: { initialVet?: string }) {
  const [mode, setMode] = useState("OPEN");
  const [vet, setVet] = useState(initialVet ?? "");
  const today = limaDay(new Date().toISOString());
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState("");
  const { busy, run } = useAdmin();
  const users = useResource<AdminUser[]>("/admin/users");
  const slots = useResource<Slot[]>("/admin/slots?" + query({ vetId: vet, from, to }));
  return <>
    <PortalHeading title="Horarios y disponibilidad" description="Publica turnos o bloquea el tiempo de un profesional. Todas las horas corresponden a Lima." />
    <Resource result={users}>{(people) => <Block title="Configurar días y turnos" description="Aplica la jornada a los días elegidos en un periodo de hasta 31 días. Los bloqueos previos se conservan al publicar turnos.">
      <ActionForm busy={busy} run={run} label={mode === "OPEN" ? "Publicar turnos" : "Aplicar bloqueo"} success={mode === "OPEN" ? "Horarios procesados." : "Bloqueo aplicado."} onSave={async (data) => {
        const vetId = field(data, "vetId");
        const selected = data.getAll("weekday").map(Number);
        if (!selected.length) throw new Error("Selecciona al menos un día laboral.");
        await api("/admin/schedule/batch", "POST", {
          vetId, mode, from: field(data, "from"), to: field(data, "to"), start: field(data, "start"), end: field(data, "end"),
          weekdays: selected, breakStart: field(data, "breakStart") || undefined, breakEnd: field(data, "breakEnd") || undefined,
        });
        setVet(vetId); setFrom(field(data, "from")); setTo(field(data, "to"));
      }}>
        <div className="admin-form-grid">
          <label>Veterinario<select name="vetId" defaultValue={initialVet ?? ""} required><option value="">Selecciona un profesional</option><VetOptions users={people} active={mode === "OPEN"} /></select></label>
          <label>Operación<select value={mode} onChange={(event) => setMode(event.target.value)}><option value="OPEN">Publicar jornada</option><option value="BLOCK">Bloquear horas</option></select></label>
          <label>Primer día<input name="from" type="date" min={today} required defaultValue={today} /></label>
          <label>Último día<input name="to" type="date" min={today} required defaultValue={today} /></label>
          <label>Inicio del turno<select name="start" defaultValue="09:00"><TimeOptions /></select></label>
          <label>Fin del turno<select name="end" defaultValue="17:00"><TimeOptions midnight /></select></label>
          {mode === "OPEN" && <>
            <label>Inicio del descanso (opcional)<select name="breakStart"><option value="">Sin descanso</option><TimeOptions /></select></label>
            <label>Fin del descanso (opcional)<select name="breakEnd"><option value="">Sin descanso</option><TimeOptions /></select></label>
          </>}
          <fieldset className="admin-weekdays admin-form-wide"><legend>Días de la semana</legend>{weekdays.map((day, index) => <label key={day}><input type="checkbox" name="weekday" value={index} defaultChecked={index > 0 && index < 6} /> {day}</label>)}</fieldset>
        </div>
      </ActionForm>
    </Block>}</Resource>
    <Block title="Turnos publicados y bloqueados">
      <div className="admin-filters">
        <label>Veterinario<select value={vet} onChange={(event) => setVet(event.target.value)}><option value="">Todos</option><VetOptions users={users.data || []} /></select></label>
        <label>Desde<input type="date" value={from} onChange={(event) => setFrom(event.target.value)} /></label>
        <label>Hasta<input type="date" value={to} onChange={(event) => setTo(event.target.value)} /></label>
      </div>
      <Resource result={slots}>{(rows) => rows.length ? <ul className="admin-list">{rows.map((slot) => <li key={slot.id}>
        <div><strong>{slot.vet.user.name}</strong><span><time dateTime={slot.startsAt}>{showDateTime(slot.startsAt)}</time></span></div>
        <Availability active={Boolean(slot.active)} yes={slot.appointments?.length ? "Con cita" : "Abierto"} no="Bloqueado" />
        <button type="button" className="button button-outline button-small" disabled={busy || Boolean(slot.appointments?.length)}
          onClick={() => void run(() => api("/admin/slots/" + slot.id, "PUT", { active: !slot.active }), slot.active ? "Turno bloqueado." : "Turno habilitado.")}>{slot.active ? "Bloquear" : "Habilitar"}</button>
      </li>)}</ul> : <Empty>No hay turnos futuros en este intervalo.</Empty>}</Resource>
    </Block>
  </>;
}

export function SettingsPage() {
  const result = useResource<Settings>("/admin/settings");
  const { busy, run } = useAdmin();
  return <>
    <PortalHeading title="Configuración" description="Gestiona la ficha interna de información institucional de la clínica." />
    <Resource result={result}>{(settings) => <Block title="Datos de la clínica" description="Completa únicamente información oficial confirmada.">
      <ActionForm busy={busy} run={run} label="Guardar información" success="Configuración actualizada." onSave={(data) => api("/admin/settings", "PUT", {
        name: field(data, "name"), email: optional(data, "email"), phone: optional(data, "phone"), address: optional(data, "address"), hours: optional(data, "hours"),
      })}>
        <div className="admin-form-grid">
          <label>Nombre institucional<input name="name" required minLength={2} maxLength={100} defaultValue={settings.name} /></label>
          <label>Correo institucional<input type="email" name="email" maxLength={254} defaultValue={settings.email ?? ""} /></label>
          <label>Teléfono<input type="tel" name="phone" maxLength={40} defaultValue={settings.phone ?? ""} /></label>
          <label>Dirección<input name="address" maxLength={250} defaultValue={settings.address ?? ""} /></label>
          <label className="admin-form-wide">Horario de atención<textarea name="hours" maxLength={400} rows={3} defaultValue={settings.hours ?? ""} /></label>
        </div>
      </ActionForm>
    </Block>}</Resource>
  </>;
}

export function Profile() {
  const result = useResource<User & { hasLocalPassword: boolean }>("/admin/profile");
  const { run, busy, updateViewer } = useAdmin();
  return <>
    <PortalHeading title="Mi perfil" description="Administra los datos y la contraseña de tu propia cuenta." />
    <Resource result={result}>{(user) => <div className="admin-dashboard">
      <Block title="Datos personales">
        <dl className="portal-facts"><div><dt>Correo electrónico</dt><dd>{user.email}</dd></div><div><dt>Rol</dt><dd>Administrador</dd></div></dl>
        <ActionForm busy={busy} run={run} label="Guardar nombre" success="Nombre actualizado." onSave={async (data) => {
          updateViewer(await api<User>("/admin/profile", "PUT", { name: field(data, "name") }));
        }}><label>Nombre completo<input name="name" required minLength={2} maxLength={100} defaultValue={user.name} autoComplete="name" /></label></ActionForm>
      </Block>
      <Block title="Cambiar contraseña">
        {user.hasLocalPassword ? <ActionForm busy={busy} run={run} label="Actualizar contraseña" success="Contraseña actualizada." reset onSave={(data) => {
          const newPassword = String(data.get("newPassword"));
          if (newPassword !== data.get("confirmPassword")) throw new Error("Las contraseñas nuevas deben coincidir.");
          return api("/admin/profile/password", "PUT", { currentPassword: String(data.get("currentPassword")), newPassword });
        }}>
          <PasswordField name="currentPassword" label="Contraseña actual" current />
          <PasswordField name="newPassword" label="Nueva contraseña" />
          <PasswordField name="confirmPassword" label="Confirmación de contraseña" />
        </ActionForm> : <Empty>La cuenta no tiene contraseña local.</Empty>}
      </Block>
    </div>}</Resource>
  </>;
}

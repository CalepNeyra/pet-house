"use client";

import { ChevronLeft, ChevronRight, Plus, UserRound } from "lucide-react";
import { useState } from "react";
import { api, showDate, showDateTime, type AdminUser, type Slot, type User } from "@/lib/api";
import { query, type Settings } from "@/lib/admin-portal";
import { limaDay } from "@/lib/client-portal";
import { AccountFacts, PasswordChange, ProfileBanner, type ProfileDetails } from "../profile-card";
import { encodedPhoto, PhotoPicker, photoUrl } from "../client-portal/photos";
import { ActionForm, Block, Empty, field, optional } from "../panel-ui";
import { PortalHeading } from "../private-portal";
import { AdminDate, AdminDialog, AdminSelect, allOption, Check, DateRange, dateOffset, weekStart } from "../workspace-controls";
import { vetOptions } from "./appointments";
import { Resource, useAdmin, useResource } from "./shell";

const times = Array.from({ length: 48 }, (_, index) => {
  const value = String(Math.floor(index / 2)).padStart(2, "0") + (index % 2 ? ":30" : ":00");
  return { value, label: value };
});
const weekdays = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const weekdayLabel = new Intl.DateTimeFormat("es-PE", { weekday: "long", timeZone: "UTC" });
const localTime = new Intl.DateTimeFormat("es-PE", { timeStyle: "short", timeZone: "America/Lima" });

export function Schedule({ initialVet }: { initialVet?: string }) {
  const today = limaDay(new Date());
  const [mode, setMode] = useState("OPEN");
  const [vet, setVet] = useState(initialVet ?? "");
  const [from, setFrom] = useState(weekStart(today));
  const [to, setTo] = useState(dateOffset(weekStart(today), 6));
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState<Slot>();
  const { busy, run } = useAdmin();
  const users = useResource<AdminUser[]>("/admin/users");
  const slots = useResource<Slot[]>("/admin/slots?" + query({ vetId: vet, from, to }));
  function showWeek(day: string) { const start = weekStart(day); setFrom(start); setTo(dateOffset(start, 6)); }
  return <>
    <PortalHeading title="Horarios y disponibilidad" description="Organiza las jornadas y los bloqueos de cada profesional en hora de Lima."
      action={<button type="button" className="button button-primary" onClick={() => setEditing(true)}><Plus size={17} aria-hidden="true" /> Configurar jornada</button>} />
    <Resource result={users}>{(people) => <Block title="Disponibilidad" description="Los turnos reservados se muestran con su estado.">
      <div className="workspace-filterbar">
        <AdminSelect label="Veterinario" value={vet} onChange={setVet} options={[allOption(), ...vetOptions(people)]} />
        <AdminDate label="Desde" value={from} onChange={(date) => { setFrom(date); if (date && to && date > to) setTo(date); }} />
        <AdminDate label="Hasta" value={to} min={from || undefined} onChange={setTo} />
      </div>
      <div className="admin-period-nav">
        <button type="button" className="button button-outline button-small admin-icon-button" aria-label="Semana anterior" onClick={() => showWeek(dateOffset(from || today, -7))}><ChevronLeft size={17} /></button>
        <button type="button" className="button button-outline button-small" onClick={() => showWeek(today)}>Esta semana</button>
        <button type="button" className="button button-outline button-small admin-icon-button" aria-label="Semana siguiente" onClick={() => showWeek(dateOffset(from || today, 7))}><ChevronRight size={17} /></button>
        <span className="muted">Hora de Lima</span>
      </div>
      <Resource result={slots}>{(rows) => {
        const filledDays = new Map<string, Slot[]>();
        if (from && to && dateOffset(from, 6) === to) for (let index = 0; index < 7; index++) filledDays.set(dateOffset(from, index), []);
        for (const row of rows) {
          const day = limaDay(row.startsAt);
          filledDays.set(day, [...(filledDays.get(day) ?? []), row]);
        }
        return rows.length || filledDays.size ? <div className="admin-week">
          {Array.from(filledDays, ([day, list]) => <section key={day} className="admin-week-day">
            <h3>{weekdayLabel.format(new Date(day + "T00:00:00Z"))}<span>{showDate(day)}</span></h3>
            {list.length ? <ul>{list.map((slot) => {
              const reserved = Boolean(slot.appointments?.length);
              const status = reserved ? "Reservado" : slot.active ? "Abierto" : "Bloqueado";
              return <li key={slot.id} className={"admin-week-slot slot-" + status.toLowerCase()}>
                <time dateTime={slot.startsAt}>{localTime.format(new Date(slot.startsAt))}</time>
                <span>{slot.vet.user.name}</span><small>{status}</small>
                {!reserved && <button type="button" className="button button-text button-small" disabled={busy} onClick={() => setConfirm(slot)}>{slot.active ? "Bloquear" : "Habilitar"}</button>}
              </li>;
            })}</ul> : <p className="muted">Sin turnos futuros.</p>}
          </section>)}
        </div> : <Empty>No hay turnos futuros en este intervalo.</Empty>;
      }}</Resource>
      {editing && <AdminDialog title="Configurar jornada" description="Publica turnos o bloquea horas durante un máximo de 31 días." close={() => setEditing(false)} busy={busy}>
        <ActionForm busy={busy} run={run} label={mode === "OPEN" ? "Publicar turnos" : "Aplicar bloqueo"} success={mode === "OPEN" ? "Horarios procesados." : "Bloqueo aplicado."} onSave={async (data) => {
          const vetId = field(data, "vetId"), start = field(data, "from"), end = field(data, "to");
          const selected = data.getAll("weekday").map(Number);
          if (!vetId || !start || !end) throw new Error("Selecciona el profesional y las fechas de la jornada.");
          if (!selected.length) throw new Error("Selecciona al menos un día laboral.");
          await api("/admin/schedule/batch", "POST", { vetId, mode, from: start, to: end, start: field(data, "start"), end: field(data, "end"), weekdays: selected,
            breakStart: field(data, "breakStart") || undefined, breakEnd: field(data, "breakEnd") || undefined });
          setVet(vetId); setFrom(start); setTo(end); setEditing(false);
        }}>
          <div className="admin-form-grid">
            <AdminSelect name="vetId" label="Veterinario" initial={vet} options={vetOptions(people, mode === "OPEN")} />
            <AdminSelect label="Operación" value={mode} onChange={setMode} options={[{ value: "OPEN", label: "Publicar jornada" }, { value: "BLOCK", label: "Bloquear horas" }]} />
            <DateRange initialFrom={today} initialTo={today} min={today} required />
            <AdminSelect name="start" label="Inicio del turno" initial="09:00" options={times} />
            <AdminSelect name="end" label="Fin del turno" initial="17:00" options={[...times, { label: "24:00", value: "24:00" }]} />
            {mode === "OPEN" && <>
              <AdminSelect name="breakStart" label="Inicio del descanso" options={[allOption("Sin descanso"), ...times]} />
              <AdminSelect name="breakEnd" label="Fin del descanso" options={[allOption("Sin descanso"), ...times]} />
            </>}
            <fieldset className="admin-weekdays admin-form-wide"><legend>Días de la semana</legend>{weekdays.map((day, index) => <Check key={day} name="weekday" value={String(index)} label={day} checked={index > 0 && index < 6} />)}</fieldset>
          </div>
        </ActionForm>
      </AdminDialog>}
    </Block>}</Resource>
    {confirm && <AdminDialog title={confirm.active ? "Bloquear turno" : "Habilitar turno"} description={confirm.vet.user.name + " · " + showDateTime(confirm.startsAt)} close={() => setConfirm(undefined)} busy={busy}>
      <div className="portal-actions"><button type="button" className="button button-outline" onClick={() => setConfirm(undefined)} disabled={busy}>Volver</button>
        <button type="button" className="button button-primary" disabled={busy} onClick={() => void run(async () => {
          await api("/admin/slots/" + confirm.id, "PUT", { active: !confirm.active }); setConfirm(undefined);
        }, confirm.active ? "Turno bloqueado." : "Turno habilitado.")}>{busy ? "Guardando…" : "Confirmar cambio"}</button></div>
    </AdminDialog>}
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
  const result = useResource<ProfileDetails>("/admin/profile");
  const { run, busy, updateViewer } = useAdmin();
  const [selection, choose] = useState<File | null>();
  return <>
    <PortalHeading title="Mi perfil" description="Personaliza tu cuenta y revisa su seguridad." />
    <Resource result={result}>{(user) => {
      const endpoint = "/admin/users/" + encodeURIComponent(user.id) + "/photo";
      return <>
        <ProfileBanner user={user} endpoint={endpoint} subtitle="Administración de PetHouse" />
        <div className="profile-panels">
          <Block title="Información personal">
            <AccountFacts user={user} />
            <ActionForm busy={busy} run={run} label="Guardar cambios" success="Tu perfil se actualizó." onSave={async (data) => {
              const saved = await api<User>("/admin/profile", "PUT", { name: field(data, "name"), phone: optional(data, "phone"), image: await encodedPhoto(selection) });
              updateViewer(saved); choose(undefined);
            }}>
              <PhotoPicker existing={photoUrl(endpoint, user.photo)} selection={selection} choose={choose} fallback={<UserRound size={27} aria-hidden="true" />} />
              <label>Nombre completo<input name="name" required minLength={2} maxLength={100} defaultValue={user.name} autoComplete="name" /></label>
              <label>Teléfono (opcional)<input type="tel" name="phone" maxLength={40} defaultValue={user.phone ?? ""} autoComplete="tel" /></label>
            </ActionForm>
          </Block>
          <Block title="Seguridad de la cuenta" description="Confirma la contraseña actual para cambiarla.">
            {user.hasLocalPassword ? <PasswordChange busy={busy} run={run} endpoint="/admin/profile/password" /> : <Empty>La cuenta no tiene contraseña local.</Empty>}
          </Block>
        </div>
      </>;
    }}</Resource>
  </>;
}

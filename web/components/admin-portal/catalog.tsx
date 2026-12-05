"use client";

import Link from "next/link";
import { useState } from "react";
import { adminPath, query, type AdminPet, type AdminService, type Page } from "@/lib/admin-portal";
import { api, showPrice, speciesLabel, type AdminUser } from "@/lib/api";
import { ActionForm, Block, Empty, field } from "../panel-ui";
import { PortalHeading } from "../private-portal";
import { Pagination } from "./appointments";
import { Resource, useAdmin, useResource } from "./shell";

export function Availability({ active, yes = "Activa", no = "Inactiva" }: { active: boolean; yes?: string; no?: string }) {
  return <span className={"status status-" + (active ? "completed" : "cancelled")}>{active ? yes : no}</span>;
}

export function Accounts({ role }: { role: "VET" | "CLIENT" }) {
  const vet = role === "VET";
  const [selected, setSelected] = useState<AdminUser | "new">();
  const [q, setSearch] = useState("");
  const [enabled, setEnabled] = useState("");
  const { busy, run } = useAdmin();
  const result = useResource<AdminUser[]>("/admin/users");
  const editing = selected && selected !== "new" ? selected : undefined;
  return <>
    <PortalHeading title={vet ? "Veterinarios" : "Clientes"}
      description={vet ? "Gestiona profesionales, sus cuentas y su disponibilidad." : "Consulta titulares y administra el acceso a sus cuentas."}
      action={<button type="button" className="button button-primary" onClick={() => setSelected("new")}>{vet ? "Añadir veterinario" : "Añadir cliente"}</button>} />
    {selected && <Block title={editing ? "Editar cuenta" : vet ? "Nueva cuenta veterinaria" : "Nueva cuenta de cliente"}>
      <ActionForm key={editing?.id || "new"} busy={busy} run={run} label={editing ? "Guardar cuenta" : "Crear cuenta"}
        success={editing ? "Cuenta actualizada." : "Cuenta creada."} onSave={async (data) => {
          const name = field(data, "name");
          const email = field(data, "email");
          const specialty = vet ? field(data, "specialty") : undefined;
          if (editing) await api("/admin/users/" + editing.id, "PUT", { name, email, active: data.has("active"), specialty });
          else await api("/admin/users", "POST", { name, email, password: String(data.get("password")), role, specialty });
          setSelected(undefined);
        }}>
        <div className="admin-form-grid">
          <label>Nombre completo<input name="name" required minLength={2} maxLength={100} defaultValue={editing?.name} /></label>
          <label>Correo electrónico<input type="email" name="email" required maxLength={254} defaultValue={editing?.email} /></label>
          {!editing && <label>Contraseña inicial<input type="password" name="password" autoComplete="new-password" minLength={8} maxLength={72} required /></label>}
          {vet && <label>Especialidad<input name="specialty" required maxLength={100} defaultValue={editing?.vet?.specialty} /></label>}
          {editing && <label className="checkbox-label"><input type="checkbox" name="active" defaultChecked={editing.active} /> Cuenta activa</label>}
        </div>
      </ActionForm>
      <button className="button button-outline button-small" type="button" onClick={() => setSelected(undefined)}>Cerrar formulario</button>
    </Block>}
    <div className="panel-block admin-filters">
      <label>Buscar por nombre o correo<input value={q} type="search" onChange={(event) => setSearch(event.target.value)} /></label>
      <label>Estado<select value={enabled} onChange={(event) => setEnabled(event.target.value)}><option value="">Todos</option><option value="true">Activas</option><option value="false">Inactivas</option></select></label>
    </div>
    <Resource result={result}>{(users) => {
      const rows = users.filter((user) => user.role === role && (!enabled || String(user.active) === enabled) &&
        (user.name + " " + user.email).toLocaleLowerCase().includes(q.trim().toLocaleLowerCase()));
      return <Block title={vet ? "Directorio veterinario" : "Cuentas de clientes"}>
        {rows.length ? <ul className="admin-list">{rows.map((user) => <li key={user.id}>
          <div><strong>{user.name}</strong><span>{user.email}</span>{user.vet && <span>{user.vet.specialty}</span>}</div>
          <Availability active={user.active} />
          <div className="admin-row-actions">
            <button className="button button-outline button-small" type="button" onClick={() => setSelected(user)}>Editar cuenta</button>
            <Link className="button button-outline button-small" href={user.vet ? adminPath("horarios") + "?profesional=" + encodeURIComponent(user.vet.id) : adminPath("mascotas") + "?titular=" + encodeURIComponent(user.id)}>{user.vet ? "Disponibilidad" : "Ver mascotas"}</Link>
          </div>
        </li>)}</ul> : <Empty>No hay cuentas para esta búsqueda.</Empty>}
      </Block>;
    }}</Resource>
  </>;
}

export function Pets({ ownerId }: { ownerId?: string }) {
  const [q, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const result = useResource<Page<AdminPet>>("/admin/pets?" + query({ q, page, ownerId: ownerId || "" }));
  return <>
    <PortalHeading title="Mascotas registradas" description="Consulta la ficha administrativa y el titular de cada mascota." />
    <form className="panel-block admin-filters" onSubmit={(event) => {
      event.preventDefault(); setPage(1); setSearch(field(new FormData(event.currentTarget), "q"));
    }}>
      <label>Nombre de mascota o titular<input type="search" name="q" maxLength={100} /></label>
      <button className="button button-primary" type="submit">Buscar</button>
      {ownerId && <Link href={adminPath("mascotas")} className="button button-outline">Ver todos los titulares</Link>}
    </form>
    <Resource result={result}>{(data) => <Block title="Directorio de mascotas">
      {data.items.length ? <ul className="admin-list">{data.items.map((pet) => <li key={pet.id}>
        <div><strong>{pet.name}</strong><span>{pet.otherSpecies || speciesLabel[pet.species]}{pet.breed && " · " + pet.breed}</span></div>
        <div><strong>{pet.owner.name}</strong><span>{pet.owner.email}</span></div><Availability active={pet.active} no="Archivada" />
      </li>)}</ul> : <Empty>No hay mascotas para esta búsqueda.</Empty>}
      <Pagination {...data} setPage={setPage} />
    </Block>}</Resource>
  </>;
}

export function Services() {
  const [selected, setSelected] = useState<AdminService | "new">();
  const editing = selected && selected !== "new" ? selected : undefined;
  const result = useResource<AdminService[]>("/admin/services");
  const { busy, run } = useAdmin();
  return <>
    <PortalHeading title="Servicios" description="Controla la oferta del catálogo y su disponibilidad para reservas." action={<button type="button" className="button button-primary" onClick={() => setSelected("new")}>Añadir servicio</button>} />
    {selected && <Block title={editing ? "Editar servicio" : "Nuevo servicio"}>
      <ActionForm key={editing?.id || "new"} busy={busy} run={run} label="Guardar servicio" success="Catálogo actualizado." onSave={async (data) => {
        const body = { name: field(data, "name"), description: field(data, "description"), priceCents: Math.round(Number(data.get("price")) * 100), durationMinutes: Number(data.get("duration")), active: data.has("active") };
        await api(editing ? "/admin/services/" + editing.id : "/admin/services", editing ? "PUT" : "POST", body);
        setSelected(undefined);
      }}>
        <div className="admin-form-grid">
          <label>Nombre<input name="name" minLength={2} maxLength={80} required defaultValue={editing?.name} /></label>
          <label>Precio en soles<input name="price" type="number" min="0" max="10000" step="0.01" required defaultValue={editing ? editing.priceCents / 100 : undefined} /></label>
          <label>Duración<select name="duration" defaultValue={editing?.durationMinutes ?? 30}>{Array.from({ length: 12 }, (_, i) => (i + 1) * 15).map((minutes) => <option key={minutes} value={minutes}>{minutes} min</option>)}</select></label>
          <label className="checkbox-label"><input type="checkbox" name="active" defaultChecked={editing?.active ?? true} /> Visible y reservable</label>
          <label className="admin-form-wide">Descripción<textarea name="description" required minLength={5} maxLength={500} rows={3} defaultValue={editing?.description} /></label>
        </div>
      </ActionForm>
      <button className="button button-outline button-small" type="button" onClick={() => setSelected(undefined)}>Cerrar formulario</button>
    </Block>}
    <Resource result={result}>{(services) => <Block title="Catálogo de la clínica">
      {services.length ? <ul className="admin-list">{services.map((service) => <li key={service.id}>
        <div><strong>{service.name}</strong><span>{service.description}</span></div>
        <strong>{showPrice(service.priceCents)} · {service.durationMinutes} min</strong><Availability active={service.active} yes="Disponible" no="Oculto" />
        <button className="button button-outline button-small" type="button" onClick={() => setSelected(service)}>Editar</button>
      </li>)}</ul> : <Empty>El catálogo todavía está vacío.</Empty>}
    </Block>}</Resource>
  </>;
}

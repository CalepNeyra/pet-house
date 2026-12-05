"use client";

import { CalendarDays, Edit3, PawPrint, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { adminPath, query, type AdminPet, type AdminService, type Page } from "@/lib/admin-portal";
import { api, showPrice, speciesLabel, type AdminUser } from "@/lib/api";
import { ActionForm, Block, Empty, field } from "../panel-ui";
import { PortalHeading } from "../private-portal";
import { AdminDialog, AdminSelect, Check, Cell, DataTable, RowMenu, SearchBox, allOption } from "../workspace-controls";
import { PrivatePicture, photoUrl } from "../client-portal/photos";
import { PetThumbnail } from "../client-portal/ui";
import { Pagination } from "./appointments";
import { Resource, useAdmin, useResource } from "./shell";

export function Availability({ active, yes = "Activa", no = "Inactiva" }: { active: boolean; yes?: string; no?: string }) {
  return <span className={"status status-" + (active ? "completed" : "cancelled")}>{active ? yes : no}</span>;
}

const durations = Array.from({ length: 12 }, (_, index) => ({ value: String((index + 1) * 15), label: (index + 1) * 15 + " min" }));
const accountStates = [allOption(), { value: "true", label: "Activas" }, { value: "false", label: "Inactivas" }];

function AccountName({ user }: { user: AdminUser }) {
  return <div className="workspace-person"><span className="portal-avatar" aria-hidden="true"><PrivatePicture
    src={photoUrl("/admin/users/" + encodeURIComponent(user.id) + "/photo", user.photo)}
    fallback={Array.from(user.name)[0]?.toLocaleUpperCase("es-PE")} /></span>
    <div><strong>{user.name}</strong>{user.vet && <small>{user.vet.specialty}</small>}</div></div>;
}

export function Accounts({ role }: { role: "VET" | "CLIENT" }) {
  const vet = role === "VET";
  const [selected, setSelected] = useState<AdminUser | "new">();
  const [q, setSearch] = useState("");
  const [enabled, setEnabled] = useState("");
  const [page, setPage] = useState(1);
  const { busy, run } = useAdmin();
  const result = useResource<AdminUser[]>("/admin/users");
  const editing = selected && selected !== "new" ? selected : undefined;
  return <>
    <PortalHeading title={vet ? "Veterinarios" : "Clientes"}
      description={vet ? "Gestiona profesionales, sus cuentas y su disponibilidad." : "Consulta titulares y administra el acceso a sus cuentas."}
      action={<button type="button" className="button button-primary" onClick={() => setSelected("new")}><Plus size={17} aria-hidden="true" />{vet ? "Añadir veterinario" : "Añadir cliente"}</button>} />
    <div className="panel-block workspace-filterbar">
      <SearchBox label="Buscar por nombre o correo" placeholder={vet ? "Nombre del profesional" : "Nombre del titular"} value={q} onChange={(value) => { setPage(1); setSearch(value); }} />
      <AdminSelect label="Estado" options={accountStates} value={enabled} onChange={(value) => { setPage(1); setEnabled(value); }} />
    </div>
    <Resource result={result}>{(users) => {
      const rows = users.filter((user) => user.role === role && (!enabled || String(user.active) === enabled) &&
        (user.name + " " + user.email + " " + (user.vet?.specialty ?? "")).toLocaleLowerCase("es-PE").includes(q.trim().toLocaleLowerCase("es-PE")));
      const size = 12;
      const currentPage = Math.min(page, Math.max(1, Math.ceil(rows.length / size)));
      return <Block title={vet ? "Directorio veterinario" : "Cuentas de clientes"}>
        {rows.length ? <DataTable label={vet ? "Profesionales" : "Directorio de clientes"} headers={[vet ? "Profesional" : "Titular", "Correo", ...(vet ? [] : ["Teléfono"]), "Estado", "Acciones"]}>
          {rows.slice((currentPage - 1) * size, currentPage * size).map((user) => <tr key={user.id}>
            <Cell label={vet ? "Profesional" : "Titular"}><AccountName user={user} /></Cell>
            <Cell label="Correo">{user.email}</Cell>
            {!vet && <Cell label="Teléfono">{user.phone || "Sin registrar"}</Cell>}
            <Cell label="Estado"><Availability active={user.active} /></Cell>
            <Cell label="Acciones"><RowMenu label={"Opciones de " + user.name}>
              <button type="button" onClick={() => setSelected(user)}><Edit3 size={16} /> Editar cuenta</button>
              {user.vet ? <Link href={adminPath("horarios") + "?profesional=" + encodeURIComponent(user.vet.id)}><CalendarDays size={16} /> Disponibilidad</Link>
                : <Link href={adminPath("mascotas") + "?titular=" + encodeURIComponent(user.id)}><PawPrint size={16} /> Ver mascotas</Link>}
            </RowMenu></Cell>
          </tr>)}
        </DataTable> : <Empty>No hay cuentas para esta búsqueda.</Empty>}
        <Pagination total={rows.length} page={currentPage} pageSize={size} setPage={setPage} />
      </Block>;
    }}</Resource>
    {selected && <AdminDialog title={editing ? "Editar cuenta" : vet ? "Nueva cuenta veterinaria" : "Nueva cuenta de cliente"} close={() => setSelected(undefined)} busy={busy}>
      <ActionForm key={editing?.id || "new"} busy={busy} run={run} label={editing ? "Guardar cuenta" : "Crear cuenta"} success={editing ? "Cuenta actualizada." : "Cuenta creada."} onSave={async (data) => {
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
          {editing && <Check name="active" label="Cuenta activa" checked={editing.active} />}
        </div>
      </ActionForm>
    </AdminDialog>}
  </>;
}

export function Pets({ ownerId }: { ownerId?: string }) {
  const [filters, setFilters] = useState({ q: "", species: "", active: "" });
  const [page, setPage] = useState(1);
  const result = useResource<Page<AdminPet>>("/admin/pets?" + query({ ...filters, page, ownerId: ownerId || "" }));
  return <>
    <PortalHeading title="Mascotas registradas" description="Consulta la ficha administrativa y el titular de cada mascota." />
    <form className="panel-block workspace-filterbar" onSubmit={(event) => {
      event.preventDefault(); const data = new FormData(event.currentTarget);
      setPage(1); setFilters({ q: field(data, "q"), species: field(data, "species"), active: field(data, "active") });
    }}>
      <SearchBox label="Mascota o titular" placeholder="Nombre o correo" />
      <AdminSelect name="species" label="Especie" options={[allOption("Todas"), ...Object.entries(speciesLabel).map(([value, label]) => ({ value, label }))]} />
      <AdminSelect name="active" label="Estado" options={[allOption(), { value: "true", label: "Activas" }, { value: "false", label: "Archivadas" }]} />
      <button className="button button-primary" type="submit">Aplicar filtros</button>
      {ownerId && <Link href={adminPath("mascotas")} className="button button-outline">Ver todos los titulares</Link>}
    </form>
    <Resource result={result}>{(data) => <Block title="Directorio de mascotas">
      {data.items.length ? <DataTable label="Mascotas registradas" headers={["Mascota", "Titular", "Estado"]}>{data.items.map((pet) => <tr key={pet.id}>
        <Cell label="Mascota"><div className="workspace-person"><PetThumbnail admin pet={pet} className="row-icon" /><div><strong>{pet.name}</strong><small>{pet.otherSpecies || speciesLabel[pet.species]}{pet.breed && " · " + pet.breed}</small></div></div></Cell>
        <Cell label="Titular"><strong>{pet.owner.name}</strong><small className="workspace-muted">{pet.owner.email}</small></Cell>
        <Cell label="Estado"><Availability active={pet.active} no="Archivada" /></Cell>
      </tr>)}</DataTable> : <Empty>No hay mascotas para esta búsqueda.</Empty>}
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
    <PortalHeading title="Servicios" description="Controla qué servicios aparecen en el catálogo y pueden reservarse." action={<button type="button" className="button button-primary" onClick={() => setSelected("new")}><Plus size={17} aria-hidden="true" /> Añadir servicio</button>} />
    <Resource result={result}>{(services) => <Block title="Catálogo de la clínica">
      {services.length ? <DataTable label="Servicios de PetHouse" headers={["Servicio", "Precio", "Duración", "Disponibilidad", "Acciones"]}>{services.map((service) => <tr key={service.id}>
        <Cell label="Servicio"><strong>{service.name}</strong><small className="workspace-muted">{service.description}</small></Cell>
        <Cell label="Precio"><strong>{showPrice(service.priceCents)}</strong></Cell><Cell label="Duración">{service.durationMinutes} min</Cell>
        <Cell label="Disponibilidad"><Availability active={service.active} yes="Visible" no="Oculto" /></Cell>
        <Cell label="Acciones"><button className="button button-outline button-small" type="button" onClick={() => setSelected(service)}>Editar</button></Cell>
      </tr>)}</DataTable> : <Empty>El catálogo todavía está vacío.</Empty>}
    </Block>}</Resource>
    {selected && <AdminDialog title={editing ? "Editar servicio" : "Nuevo servicio"} close={() => setSelected(undefined)} busy={busy}>
      <ActionForm key={editing?.id || "new"} busy={busy} run={run} label="Guardar servicio" success="Catálogo actualizado." onSave={async (data) => {
        const body = { name: field(data, "name"), description: field(data, "description"), priceCents: Math.round(Number(data.get("price")) * 100), durationMinutes: Number(data.get("duration")), active: data.has("active") };
        await api(editing ? "/admin/services/" + editing.id : "/admin/services", editing ? "PUT" : "POST", body);
        setSelected(undefined);
      }}>
        <div className="admin-form-grid">
          <label className="admin-form-wide">Nombre<input name="name" minLength={2} maxLength={80} required defaultValue={editing?.name} /></label>
          <label>Precio en soles<input name="price" type="number" min="0" max="10000" step="0.01" required defaultValue={editing ? editing.priceCents / 100 : undefined} /></label>
          <AdminSelect name="duration" label="Duración" initial={String(editing?.durationMinutes ?? 30)} options={durations} />
          <label className="admin-form-wide">Descripción<textarea name="description" required minLength={5} maxLength={500} rows={4} defaultValue={editing?.description} /></label>
          <Check name="active" label="Visible y reservable" checked={editing?.active ?? true} />
        </div>
      </ActionForm>
    </AdminDialog>}
  </>;
}

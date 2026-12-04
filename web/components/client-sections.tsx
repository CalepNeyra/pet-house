"use client";

import { useState } from "react";
import { PawPrint } from "lucide-react";
import { api, Appointment, Pet, Service, showDateTime, showPrice, Slot, speciesLabel } from "@/lib/api";
import { ActionForm, Block, Empty, field, optional, type Run, VisitList } from "./panel-ui";

export function PetsSection({ pets, busy, run, staff = false }: {
  pets: Pet[]; busy: boolean; run: Run; staff?: boolean;
}) {
  const [editing, setEditing] = useState<Pet | null>(null);

  return <div className={staff ? "panel-columns single" : "panel-columns"}>
    <Block title={staff ? "Pacientes asignados" : "Mis mascotas"}>
      {pets.length ? <ul className="item-list">
        {pets.map((pet) => <li className="item-row" key={pet.id}>
          <span className="row-icon"><PawPrint size={20} aria-hidden="true" /></span>
          <div className="item-main"><strong>{pet.name}</strong><span>{speciesLabel[pet.species]}{pet.breed ? " · " + pet.breed : ""}{staff && pet.owner ? " · " + pet.owner.name : ""}</span></div>
          {!pet.active && <span className="status status-cancelled">Archivada</span>}
          {!staff && pet.active && <div className="row-actions">
            <button className="button button-outline button-small" type="button" disabled={busy} onClick={() => setEditing(pet)}>Editar</button>
            <button className="button button-text button-small" type="button" disabled={busy} onClick={async () => {
              if (!window.confirm("¿Archivar a " + pet.name + "? Su historial seguirá disponible.")) return;
              if (await run(() => api("/pets/" + pet.id, "DELETE"), "Mascota archivada.") && editing?.id === pet.id) setEditing(null);
            }}>Archivar</button>
          </div>}
        </li>)}
      </ul> : <Empty>{staff ? "Aún no tienes pacientes asignados." : "Añade una mascota para reservar su primera cita."}</Empty>}
    </Block>

    {!staff && <Block title={editing ? "Editar mascota" : "Añadir mascota"}>
      <ActionForm key={editing?.id || "new"} busy={busy} run={run} label={editing ? "Guardar cambios" : "Registrar mascota"}
        success={editing ? "Mascota actualizada." : "Mascota registrada."} reset={!editing} onSave={async (data) => {
          const payload = { name: field(data, "name"), species: field(data, "species"), breed: optional(data, "breed"), birthDate: optional(data, "birthDate") };
          await api(editing ? "/pets/" + editing.id : "/pets", editing ? "PUT" : "POST", payload);
          if (editing) setEditing(null);
        }}>
        <label>Nombre<input name="name" defaultValue={editing?.name} required maxLength={60} /></label>
        <label>Especie<select name="species" required defaultValue={editing?.species || ""}>
          <option value="" disabled>Selecciona una especie</option>
          {Object.entries(speciesLabel).map(([key, value]) => <option key={key} value={key}>{value}</option>)}
        </select></label>
        <label>Raza <span className="optional">(opcional)</span><input name="breed" defaultValue={editing?.breed || ""} maxLength={80} /></label>
        <label>Fecha de nacimiento <span className="optional">(opcional)</span><input name="birthDate" type="date" defaultValue={editing?.birthDate?.slice(0, 10)} /></label>
        {editing && <button type="button" className="button button-outline" onClick={() => setEditing(null)}>Cancelar edición</button>}
      </ActionForm>
    </Block>}
  </div>;
}

export function BookingSection({ visits, pets, services, slots, busy, run, goPets }: {
  visits: Appointment[]; pets: Pet[]; services: Service[]; slots: Slot[]; busy: boolean; run: Run; goPets: () => void;
}) {
  const activePets = pets.filter((pet) => pet.active);
  return <div className="panel-columns">
    <Block title="Mis citas" description="Cancela con al menos dos horas de anticipación. Todos los horarios se muestran en hora de Lima.">
      <VisitList visits={visits} action={(item) => item.status === "BOOKED" && new Date(item.slot.startsAt).getTime() - Date.now() >= 7200000 && (
        <button className="button button-outline button-small" type="button" disabled={busy} onClick={() => {
          if (window.confirm("¿Cancelar esta cita? El turno volverá a estar disponible.")) void run(() => api("/appointments/" + item.id + "/cancel", "POST"), "Cita cancelada.");
        }}>Cancelar cita</button>
      )} />
    </Block>
    <Block title="Reservar cita" description="Selecciona una mascota, un servicio y un turno disponible.">
      {!activePets.length ? <><Empty>Primero registra una mascota.</Empty><button className="button button-outline mt-4" onClick={goPets}>Ir a mis mascotas</button></>
        : !services.length || !slots.length ? <Empty>{services.length ? "No hay turnos disponibles en este momento." : "No hay servicios disponibles en este momento."}</Empty>
        : <ActionForm busy={busy} run={run} label="Confirmar reserva" success="Cita reservada." reset onSave={(data) => api("/appointments", "POST", {
          petId: field(data, "petId"), serviceId: field(data, "serviceId"), slotId: field(data, "slotId"), reason: field(data, "reason"),
        })}>
          <label>Mascota<select name="petId" required defaultValue=""><option value="" disabled>Selecciona una mascota</option>
            {activePets.map((pet) => <option value={pet.id} key={pet.id}>{pet.name}</option>)}
          </select></label>
          <label>Servicio<select name="serviceId" required defaultValue=""><option value="" disabled>Selecciona un servicio</option>
            {services.map((service) => <option key={service.id} value={service.id}>{service.name} · {showPrice(service.priceCents)}</option>)}
          </select></label>
          <label>Turno (hora de Lima)<select name="slotId" required defaultValue=""><option value="" disabled>Selecciona un turno</option>
            {slots.map((slot) => <option key={slot.id} value={slot.id}>{showDateTime(slot.startsAt)} · {slot.vet.user.name}</option>)}
          </select></label>
          <label>Motivo de la consulta<textarea name="reason" rows={3} required minLength={3} maxLength={500} /></label>
        </ActionForm>}
    </Block>
  </div>;
}

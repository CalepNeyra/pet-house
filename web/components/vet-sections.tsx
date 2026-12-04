"use client";

import { useState } from "react";
import { api, Appointment, showDateTime } from "@/lib/api";
import { ActionForm, Block, Empty, field, optional, type Run, VisitList } from "./panel-ui";

export function VetAppointments({ visits, busy, run }: { visits: Appointment[]; busy: boolean; run: Run }) {
  const [selected, setSelected] = useState("");
  const active = visits.find((item) => item.id === selected);
  const medical = active?.record;

  return <div className="panel-columns">
    <Block title="Citas asignadas" description="Puedes registrar una atención desde el inicio de la cita.">
      <VisitList visits={visits} action={(item) => item.status !== "CANCELLED" && new Date(item.slot.startsAt).getTime() <= Date.now() && (
        <button className="button button-outline button-small" type="button" onClick={() => setSelected(item.id)}>
          {item.record ? "Editar historial" : "Registrar atención"}
        </button>
      )} />
    </Block>

    <div className="panel-stack">
      <Block title={active ? "Consulta de " + active.pet.name : "Registro clínico"} description={active ? showDateTime(active.slot.startsAt) + " · Titular: " + active.pet.owner.name : undefined}>
        {active ? <ActionForm key={active.id} busy={busy} run={run} label={medical ? "Guardar historial" : "Guardar y atender cita"}
          success="Registro clínico guardado." onSave={(data) => api("/appointments/" + active.id + "/record", "PUT", {
            diagnosis: field(data, "diagnosis"), treatment: field(data, "treatment"), notes: optional(data, "notes"), published: data.has("published"),
          })}>
          <label>Diagnóstico<textarea name="diagnosis" defaultValue={medical?.diagnosis} rows={3} required minLength={3} maxLength={2000} /></label>
          <label>Tratamiento<textarea name="treatment" defaultValue={medical?.treatment} rows={3} required minLength={3} maxLength={2000} /></label>
          <label>Notas internas <span className="optional">(opcional)</span><textarea defaultValue={medical?.notes || ""} name="notes" rows={2} maxLength={2000} /></label>
          <label className="checkbox-label"><input type="checkbox" name="published" defaultChecked={medical?.published} /> Publicar diagnóstico, tratamiento y vacunas al propietario</label>
        </ActionForm> : <Empty>Selecciona una cita para registrar o actualizar su atención.</Empty>}
      </Block>

      {active && medical && <Block title="Registrar vacuna">
        <ActionForm key={active.id} busy={busy} run={run} label="Añadir vacuna" success="Vacuna registrada." reset
          onSave={(data) => api("/appointments/" + active.id + "/vaccinations", "POST", {
            name: field(data, "name"), batch: field(data, "batch"), appliedOn: field(data, "appliedOn"), nextDueOn: optional(data, "nextDueOn"),
          })}>
          <label>Vacuna<input name="name" maxLength={120} required /></label>
          <label>Lote<input name="batch" maxLength={80} required /></label>
          <label>Fecha de aplicación<input name="appliedOn" type="date" required /></label>
          <label>Próxima dosis <span className="optional">(opcional)</span><input name="nextDueOn" type="date" /></label>
        </ActionForm>
        {medical.vaccinations.length > 0 && <ul className="vaccine-list">{medical.vaccinations.map((item) => <li key={item.id}>{item.name} · lote {item.batch}</li>)}</ul>}
      </Block>}
    </div>
  </div>;
}

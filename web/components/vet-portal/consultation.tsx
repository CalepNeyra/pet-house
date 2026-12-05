"use client";

import { CalendarClock, ShieldCheck, Syringe } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { api, showDate, showDateTime } from "@/lib/api";
import { limaDay } from "@/lib/client-portal";
import { canAttend, vetPaths } from "@/lib/vet-portal";
import { ConfirmAction } from "../client-portal/ui";
import { ActionForm, Block, Empty, Status, field, optional } from "../panel-ui";
import { PortalHeading } from "../private-portal";
import { PublicationStatus } from "./pages";
import { useVetPortal } from "./shell";

export function ConsultationPage({ id }: { id: string }) {
  const { visits, run, busy } = useVetPortal();
  const [publication, setPublication] = useState<boolean | null>(null);
  const [appliedOn, setAppliedOn] = useState("");
  const visit = visits.find((item) => item.id === id);
  const record = visit?.record;
  if (!visit) return <><PortalHeading title="Consulta no disponible" /><Empty>Esta consulta no está entre tus citas asignadas.</Empty><Link className="public-text-link" href={vetPaths.consultations}>Volver a Consultas</Link></>;
  const endpoint = "/appointments/" + encodeURIComponent(visit.id);
  const editable = canAttend(visit);
  const today = limaDay(new Date());

  return <>
    <Link className="public-text-link" href={vetPaths.consultations}>Volver a Consultas</Link>
    <PortalHeading title={`Consulta de ${visit.pet.name}`} description={visit.service.name} action={<Status status={visit.status} />} />
    <Block title="Datos de la cita"><dl className="portal-facts vet-facts">
      <div><dt>Fecha y hora</dt><dd><time dateTime={visit.slot.startsAt}>{showDateTime(visit.slot.startsAt)}</time></dd></div>
      <div><dt>Titular</dt><dd>{visit.pet.owner.name}</dd></div><div><dt>Motivo de consulta</dt><dd>{visit.reason}</dd></div>
    </dl></Block>
    {editable ? <div className="portal-columns vet-workbench">
      <Block title="Registro clínico" description="Las indicaciones están destinadas al titular. Las notas internas son privadas.">
        {record && <div className="vet-publication"><PublicationStatus published={record.published} />
          <button type="button" className="button button-outline button-small" disabled={busy} onClick={() => setPublication(!record.published)}><ShieldCheck size={17} aria-hidden="true" />{record.published ? "Retirar publicación" : "Publicar registro"}</button>
        </div>}
        <ActionForm key={visit.id} busy={busy} run={run} label={record ? "Guardar cambios" : "Guardar y marcar como atendida"}
          success={record ? "Registro clínico actualizado." : "Atención guardada como borrador."} onSave={(data) => api(endpoint + "/record", "PUT", {
            diagnosis: field(data, "diagnosis"), treatment: field(data, "treatment"), instructions: optional(data, "instructions"), notes: optional(data, "notes"),
          })}>
          <label>Diagnóstico<textarea name="diagnosis" defaultValue={record?.diagnosis} rows={3} required minLength={3} maxLength={2000} /></label>
          <label>Tratamiento<textarea name="treatment" defaultValue={record?.treatment} rows={3} required minLength={3} maxLength={2000} /></label>
          <label>Indicaciones para el titular <span className="optional">(opcional)</span><textarea name="instructions" defaultValue={record?.instructions ?? ""} rows={3} maxLength={2000} /></label>
          <label>Notas internas <span className="optional">(opcional)</span><textarea name="notes" defaultValue={record?.notes ?? ""} rows={2} maxLength={2000} /></label>
        </ActionForm>
      </Block>
      <section id="vacunas" className="vet-vaccine-pane" aria-label="Vacunación de la consulta">
        <Block title="Vacunas de la consulta">
          {record ? <>
            {record.published && <p className="vet-inline-info"><Syringe size={17} aria-hidden="true" /> El titular puede consultar las dosis guardadas en este registro publicado.</p>}
            <ActionForm key={visit.id + "-vaccines"} busy={busy} run={run} label="Registrar vacuna" success="Vacuna registrada." reset onSave={async (data) => {
              await api(endpoint + "/vaccinations", "POST", { name: field(data, "name"), batch: field(data, "batch"), appliedOn: field(data, "appliedOn"), nextDueOn: optional(data, "nextDueOn") });
              setAppliedOn("");
            }}>
              <label>Vacuna<input name="name" maxLength={120} required /></label>
              <label>Lote<input name="batch" maxLength={80} required /></label>
              <label>Fecha de aplicación<input name="appliedOn" type="date" max={today} value={appliedOn} onChange={(event) => setAppliedOn(event.target.value)} required /></label>
              <label>Próxima dosis <span className="optional">(opcional)</span><input name="nextDueOn" type="date" /></label>
            </ActionForm>
            {record.vaccinations.length ? <ul className="portal-visits vet-vaccine-list">{record.vaccinations.map((item) => <li key={item.id}><div><strong>{item.name}</strong><p>{showDate(item.appliedOn)} · Lote {item.batch}</p>{item.nextDueOn && <p>Próxima dosis {showDate(item.nextDueOn)}</p>}</div></li>)}</ul> : <p className="portal-note">Todavía no se han registrado dosis en esta consulta.</p>}
          </> : <Empty>Guarda la atención clínica para añadir vacunas.</Empty>}
        </Block>
      </section>
    </div> : <Block title="Atención clínica"><p className="vet-inline-info"><CalendarClock size={19} aria-hidden="true" /> {visit.status === "CANCELLED" ? "La cita fue cancelada." : "El registro clínico se habilita a partir de la hora de la cita."}</p></Block>}
    {publication !== null && <ConfirmAction title={publication ? "Publicar atención" : "Retirar publicación"}
      text={publication ? "Se publicará la última versión guardada del diagnóstico, tratamiento, indicaciones y vacunas. Las notas internas seguirán siendo privadas." : "El titular dejará de ver este registro y sus vacunas. La atención seguirá disponible en tu historial."}
      action={publication ? "Publicar" : "Retirar publicación"} busy={busy} close={() => setPublication(null)} confirm={async () => {
        await run(() => api(endpoint + "/publication", "PUT", { published: publication }), publication ? "Registro publicado en el portal del cliente." : "Publicación retirada.");
        setPublication(null);
      }} />}
  </>;
}

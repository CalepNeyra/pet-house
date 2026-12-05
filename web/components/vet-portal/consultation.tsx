"use client";

import { CalendarClock, ShieldCheck, Syringe } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api, showDate, showDateTime } from "@/lib/api";
import { limaDay } from "@/lib/client-portal";
import { canAttend, vetPaths } from "@/lib/vet-portal";
import { PetThumbnail } from "../client-portal/ui";
import { ActionForm, Block, Empty, Status, field, optional } from "../panel-ui";
import { PortalHeading } from "../private-portal";
import { PublicationStatus } from "./pages";
import { useVetPortal } from "./shell";
import { AdminDate, AdminDialog } from "../workspace-controls";

export function ConsultationPage({ id }: { id: string }) {
  const { visits, run, busy, drafts } = useVetPortal();
  const router = useRouter();
  const [publication, setPublication] = useState<boolean | null>(null);
  const [appliedOn, setAppliedOn] = useState("");
  const [dirty, setDirty] = useState(() => drafts.has(id));
  const [leave, setLeave] = useState("");
  const visit = visits.find((item) => item.id === id);
  const record = visit?.record;
  const draft = drafts.get(id);
  useEffect(() => {
    if (!dirty) return;
    function warn(event: BeforeUnloadEvent) { event.preventDefault(); event.returnValue = ""; }
    function guard(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!(link instanceof HTMLAnchorElement) || link.target || link.download) return;
      const target = new URL(link.href, window.location.href);
      if (target.origin !== location.origin || target.pathname === location.pathname) return;
      event.preventDefault(); event.stopPropagation();
      setLeave(target.pathname + target.search + target.hash);
    }
    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", guard, true);
    return () => { window.removeEventListener("beforeunload", warn); document.removeEventListener("click", guard, true); };
  }, [dirty]);
  if (!visit) return <><PortalHeading title="Consulta no disponible" /><Empty>Esta consulta no está entre tus citas asignadas.</Empty><Link className="public-text-link" href={vetPaths.consultations}>Volver a Consultas</Link></>;
  const endpoint = "/appointments/" + encodeURIComponent(visit.id);
  const editable = canAttend(visit);
  const today = limaDay(new Date());

  return <>
    <Link className="public-text-link" href={vetPaths.consultations}>Volver a Consultas</Link>
    <PortalHeading title={`Consulta de ${visit.pet.name}`} description={visit.service.name} action={<Status status={visit.status} />} />
    <Block title="Datos del paciente y la cita"><div className="portal-pet-overview"><PetThumbnail pet={visit.pet} className="portal-pet-icon" size={30} /><dl className="portal-facts vet-facts">
      <div><dt>Fecha y hora</dt><dd><time dateTime={visit.slot.startsAt}>{showDateTime(visit.slot.startsAt)}</time></dd></div>
      <div><dt>Titular</dt><dd>{visit.pet.owner.name}</dd></div><div><dt>Motivo de consulta</dt><dd>{visit.reason}</dd></div>
    </dl></div></Block>
    {editable ? <div className="portal-columns vet-workbench">
      <Block title="Registro clínico" description="Las indicaciones están destinadas al titular. Las notas internas son privadas.">
        {record && <div className="vet-publication"><PublicationStatus published={record.published} />
          <button type="button" className="button button-outline button-small" disabled={busy} onClick={() => setPublication(!record.published)}><ShieldCheck size={17} aria-hidden="true" />{record.published ? "Retirar publicación" : "Publicar registro"}</button>
        </div>}
        {dirty && <p className="portal-note" role="status">Tienes cambios sin guardar.</p>}
        <div onChange={(event) => {
          if (!(event.target instanceof HTMLTextAreaElement) || !event.target.form) return;
          const fields = new FormData(event.target.form);
          drafts.set(id, { diagnosis: String(fields.get("diagnosis") ?? ""), treatment: String(fields.get("treatment") ?? ""),
            instructions: String(fields.get("instructions") ?? ""), notes: String(fields.get("notes") ?? "") });
          setDirty(true);
        }}><ActionForm key={visit.id} busy={busy} run={run} label={record ? "Actualizar registro" : "Guardar y marcar como atendida"}
          success={record ? "Registro clínico actualizado." : "Atención guardada como borrador."} onSave={async (data) => { await api(endpoint + "/record", "PUT", {
            diagnosis: field(data, "diagnosis"), treatment: field(data, "treatment"), instructions: optional(data, "instructions"), notes: optional(data, "notes"),
          }); drafts.delete(id); setDirty(false); }}>
          <fieldset className="vet-note-section"><legend>Evaluación y diagnóstico</legend>
            <label>Diagnóstico<textarea name="diagnosis" defaultValue={draft?.diagnosis ?? record?.diagnosis} rows={3} required minLength={3} maxLength={2000} /></label>
            <label>Notas internas <span className="optional">(opcional)</span><textarea name="notes" defaultValue={draft?.notes ?? record?.notes ?? ""} rows={2} maxLength={2000} /></label>
          </fieldset>
          <fieldset className="vet-note-section"><legend>Tratamiento y seguimiento</legend>
            <label>Tratamiento<textarea name="treatment" defaultValue={draft?.treatment ?? record?.treatment} rows={3} required minLength={3} maxLength={2000} /></label>
            <label>Indicaciones para el titular <span className="optional">(opcional)</span><textarea name="instructions" defaultValue={draft?.instructions ?? record?.instructions ?? ""} rows={3} maxLength={2000} /></label>
          </fieldset>
        </ActionForm></div>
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
              <AdminDate name="appliedOn" label="Fecha de aplicación" max={today} value={appliedOn} onChange={setAppliedOn} />
              <AdminDate name="nextDueOn" label="Próxima dosis (opcional)" min={appliedOn || undefined} />
            </ActionForm>
            {record.vaccinations.length ? <ul className="portal-visits vet-vaccine-list">{record.vaccinations.map((item) => <li key={item.id}><div><strong>{item.name}</strong><p>{showDate(item.appliedOn)} · Lote {item.batch}</p>{item.nextDueOn && <p>Próxima dosis {showDate(item.nextDueOn)}</p>}</div></li>)}</ul> : <p className="portal-note">Todavía no se han registrado dosis en esta consulta.</p>}
          </> : <Empty>Guarda la atención clínica para añadir vacunas.</Empty>}
        </Block>
      </section>
    </div> : <Block title="Atención clínica"><p className="vet-inline-info"><CalendarClock size={19} aria-hidden="true" /> {visit.status === "CANCELLED" ? "La cita fue cancelada." : "El registro clínico se habilita a partir de la hora de la cita."}</p></Block>}
    {publication !== null && <AdminDialog title={publication ? "Publicar atención" : "Retirar publicación"}
      description={publication ? "El titular verá la última versión guardada del diagnóstico, tratamiento, indicaciones y vacunas. Las notas internas seguirán siendo privadas." : "El titular dejará de ver este registro y sus vacunas."}
      busy={busy} close={() => setPublication(null)}>
      <div className="portal-actions"><button type="button" className="button button-outline" disabled={busy} onClick={() => setPublication(null)}>Volver</button>
        <button type="button" className="button button-primary" disabled={busy} onClick={async () => {
          if (await run(() => api(endpoint + "/publication", "PUT", { published: publication }), publication ? "Registro publicado en el portal del cliente." : "Publicación retirada.")) setPublication(null);
        }}>{busy ? "Guardando…" : publication ? "Publicar" : "Retirar publicación"}</button></div>
    </AdminDialog>}
    {leave && <AdminDialog title="Cambios sin guardar" description="Puedes volver al formulario y guardar el registro antes de salir." close={() => setLeave("")}>
      <div className="portal-actions"><button type="button" className="button button-primary" onClick={() => setLeave("")}>Seguir editando</button>
        <button type="button" className="button button-outline" onClick={() => { drafts.delete(id); setDirty(false); router.push(leave); }}>Salir y descartar cambios</button></div>
    </AdminDialog>}
  </>;
}

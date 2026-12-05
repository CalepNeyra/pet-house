"use client";

import { CalendarCheck, ChevronLeft, ChevronRight, Info, LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { api, ApiError, type BookingReceipt } from "@/lib/api";
import { limaDay, portalPaths } from "@/lib/client-portal";
import { Block, Empty, Status } from "../panel-ui";
import { BookingDateLegend, BookingProgress, BookingSummary, ChoosePet, ChooseService, SlotOptions, steps, type AvailableSlot } from "./booking-steps";
import { PortalCalendar, PortalSelect } from "./fields";
import { PortalHeading, useClientPortal } from "./shell";

export function BookingFlow({ petId, serviceId }: { petId?: string; serviceId?: string }) {
  const { pets, services, refresh, report } = useClientPortal();
  const [step, setStep] = useState(0);
  const [pet, setPet] = useState(pets.some((item) => item.id === petId && item.active) ? petId ?? "" : "");
  const [service, setService] = useState(services.some((item) => item.id === serviceId && item.active) ? serviceId ?? "" : "");
  const [day, setDay] = useState("");
  const [vet, setVet] = useState("");
  const [turn, setTurn] = useState("");
  const [reason, setReason] = useState("");
  const [slots, setSlots] = useState<AvailableSlot[]>([]);
  const [slotLoading, setSlotLoading] = useState(true);
  const [slotError, setSlotError] = useState("");
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [confirmation, setConfirmation] = useState<BookingReceipt>();
  const submitting = useRef(false);
  const panel = useRef<HTMLDivElement>(null);
  const previousStep = useRef(step);

  const activePets = pets.filter((item) => item.active);
  const activeServices = services.filter((item) => item.active);
  const selectedPet = activePets.find(({ id }) => id === pet);
  const selectedService = activeServices.find(({ id }) => id === service);
  const now = Date.now();
  const available = slots.filter(({ startsAt }) => Date.parse(startsAt) > now);
  const vets = [...new Map(available.map(({ vet }) => [vet.id, { value: vet.id, label: vet.user.name }])).values()]
    .sort((a, b) => a.label.localeCompare(b.label, "es-PE"));
  const selectedVet = vets.some(({ value }) => value === vet) ? vet : "";
  const filteredSlots = selectedVet ? available.filter(({ vet }) => vet.id === selectedVet) : available;
  const days = [...new Set(filteredSlots.map(({ startsAt }) => limaDay(startsAt)))].sort();
  const slotsForDay = filteredSlots.filter(({ startsAt }) => limaDay(startsAt) === day);
  const selectedSlot = slotsForDay.find(({ id }) => id === turn);
  const selectionReady = Boolean(selectedPet && selectedService && selectedSlot);
  const ready = [!!selectedPet, !!(selectedPet && selectedService), selectionReady && !slotLoading && !slotError, selectionReady][step];
  const needsSlots = step >= 2 && !confirmation;

  useEffect(() => {
    if (!needsSlots || !pet || !service) return;
    const controller = new AbortController();
    setSlotLoading(true);
    setSlotError("");
    const params = new URLSearchParams({ petId: pet, serviceId: service });
    api<AvailableSlot[]>("/slots?" + params, "GET", undefined, controller.signal).then((data) => {
      if (!controller.signal.aborted) setSlots(data);
    }).catch((failure) => {
      if (!controller.signal.aborted) setSlotError(report(failure));
    }).finally(() => {
      if (!controller.signal.aborted) setSlotLoading(false);
    });
    return () => controller.abort();
  }, [needsSlots, revision, pet, service, report]);

  useEffect(() => {
    if (previousStep.current !== step || confirmation) panel.current?.focus();
    previousStep.current = step;
  }, [step, confirmation]);

  function refreshSlots() {
    setSlotLoading(true); setSlotError(""); setRevision((value) => value + 1);
  }

  function navigate(next: number) {
    setError("");
    if (next === 2 && step < 2) setSlotLoading(true);
    setStep(next);
  }

  async function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (step !== 3 || !selectedPet || !selectedService || !selectedSlot || reason.trim().length < 3 || submitting.current) return;
    submitting.current = true;
    setBusy(true); setError("");
    try {
      const appointment = await api<BookingReceipt>("/appointments", "POST", {
        petId: pet, serviceId: service, slotId: turn, reason: reason.trim(), expectedPriceCents: selectedService.priceCents,
        expectedDurationMinutes: selectedService.durationMinutes,
      });
      if (!appointment.id || appointment.status !== "BOOKED") throw new Error("PetHouse no pudo confirmar el registro. Revisa Mis citas antes de volver a intentar.");
      setConfirmation(appointment);
      try { await refresh(); } catch (failure) { setError("La cita se reservó. Recarga Mis citas para actualizar la lista."); report(failure); }
    } catch (failure) {
      setError(report(failure));
      if (failure instanceof ApiError && failure.status === 409) {
        if (failure.details?.some(({ field }) => field === "priceCents")) {
          try { await refresh(); } catch (refreshFailure) { setError(report(refreshFailure)); setStep(1); }
        } else {
          if (failure.details?.some(({ field }) => field === "durationMinutes")) {
            try { await refresh(); } catch (refreshFailure) { setError(report(refreshFailure)); }
          }
          setTurn(""); setStep(2); refreshSlots();
        }
      } else if (failure instanceof ApiError && failure.status === 404) {
        setStep(0);
        try { await refresh(); } catch (refreshFailure) { setError(report(refreshFailure)); }
      }
    } finally { submitting.current = false; setBusy(false); }
  }

  if (confirmation) return <div className="booking-wizard booking-success" tabIndex={-1} ref={panel} aria-labelledby="booking-success-title">
    <span className="booking-success-icon"><CalendarCheck size={31} aria-hidden="true" /></span>
    <header><h1 id="booking-success-title">Cita reservada</h1><p>Tu próxima atención quedó registrada en PetHouse.</p></header>
    <div className="booking-reference"><span>Identificador de reserva</span><strong>{confirmation.id}</strong><Status status={confirmation.status} /></div>
    <BookingSummary pet={confirmation.pet.name} service={confirmation.service.name} startsAt={confirmation.slot.startsAt} vet={confirmation.slot.vet.user.name} minutes={confirmation.durationMinutes} price={confirmation.priceCents} />
    <div className="booking-receipt-reason"><strong>Motivo de la consulta</strong><p>{confirmation.reason}</p></div>
    {error && <p role="status" className="portal-note">{error}</p>}
    <div className="portal-actions"><Link href={portalPaths.appointments} className="button button-primary">Ver mis citas</Link><Link href={portalPaths.home} className="button button-outline">Volver al inicio del portal</Link></div>
  </div>;

  const addQuery = new URLSearchParams({ reserva: "1" });
  const intendedService = service || serviceId;
  if (intendedService) addQuery.set("servicio", intendedService);

  return <div className="booking-wizard">
    <PortalHeading title="Reservar cita" description="Elige la atención y el horario para tu mascota." />
    <BookingProgress current={step} busy={busy} back={navigate} />
    <div ref={panel} tabIndex={-1} className="booking-active-step" aria-label={steps[step]}>
      {error && <p className="feedback error" role="alert">{error}</p>}
      <div className="booking-stage" key={step}>
        <Block title={steps[step]}>
          <form className="stack-form" onSubmit={confirm} aria-busy={busy}>
            {step === 0 && (activePets.length ? <ChoosePet pets={activePets} chosen={pet} choose={setPet} />
              : <div className="booking-empty"><Empty>Registra una mascota antes de reservar.</Empty><Link className="button button-primary" href={portalPaths.addPet + "?" + addQuery}>Registrar mascota</Link></div>)}
            {step === 1 && (activeServices.length ? <>
              {serviceId && !activeServices.some((item) => item.id === serviceId) && <p className="portal-note">El servicio elegido ya no está disponible. Selecciona otro.</p>}
              <ChooseService services={activeServices} chosen={service} choose={setService} />
            </> : <Empty>No hay servicios disponibles ahora.</Empty>)}
            {step === 2 && <>
              {slotError ? <p className="feedback error" role="alert">{slotError} <button type="button" className="button button-outline button-small" onClick={refreshSlots}>Reintentar</button></p>
                : slotLoading ? <p className="booking-loading" role="status"><LoaderCircle size={19} aria-hidden="true" /> Consultando horarios disponibles…</p>
                : !days.length ? <div className="booking-empty"><Empty>No hay turnos disponibles para esta mascota.</Empty><button type="button" className="button button-outline" onClick={refreshSlots}>Actualizar horarios</button></div>
                : <>
                  <div className="booking-vet-filter"><PortalSelect label="Veterinario" value={selectedVet} options={[{ value: "", label: "Todos los profesionales" }, ...vets]} onChange={setVet} /></div>
                  <div className="booking-schedule-grid">
                    <div className="booking-calendar"><PortalCalendar label="Fecha en Lima" value={day} min={days[0]} max={days[days.length - 1]} today={limaDay(new Date())} allowedDates={days} inline onChange={setDay} /><BookingDateLegend /></div>
                    {slotsForDay.length ? <SlotOptions slots={slotsForDay} chosen={turn} choose={setTurn} />
                      : <Empty>{day ? "Elige una fecha con turnos para los profesionales seleccionados." : "Elige una fecha para consultar sus horarios."}</Empty>}
                  </div>
                </>}
            </>}
            {step === 3 && <>
              {selectedPet && selectedService && selectedSlot ? <BookingSummary pet={selectedPet.name} service={selectedService.name} startsAt={selectedSlot.startsAt} vet={selectedSlot.vet.user.name} minutes={selectedSlot.durationMinutes} price={selectedService.priceCents} />
                : <Empty>Revisa tus elecciones antes de confirmar. El turno puede haber cambiado.</Empty>}
              <label>Motivo de la consulta<textarea name="reason" required minLength={3} maxLength={500} rows={4} value={reason} onChange={(event) => setReason(event.target.value)} disabled={busy}
                aria-describedby="booking-reason-hint" placeholder="Escribe qué te gustaría consultar sobre tu mascota" /></label>
              <p className="booking-reason-hint" id="booking-reason-hint">Al menos 3 caracteres <span>{reason.length} / 500</span></p>
              <p className="booking-policy"><Info size={18} aria-hidden="true" /><span>Puedes cancelar desde Mis citas con al menos dos horas de anticipación.</span></p>
            </>}
            <div className="portal-actions booking-actions">
              {step > 0 && <button type="button" className="button button-outline" disabled={busy} onClick={() => navigate(step - 1)}><ChevronLeft size={18} aria-hidden="true" /> Atrás</button>}
              {step < 3 ? <button type="button" className="button button-primary" disabled={!ready} onClick={() => navigate(step + 1)}>Continuar <ChevronRight size={18} aria-hidden="true" /></button>
                : <button type="submit" className="button button-primary" disabled={busy || !ready || reason.trim().length < 3}>{busy && <LoaderCircle size={18} aria-hidden="true" />}{busy ? "Confirmando…" : "Confirmar reserva"}</button>}
            </div>
          </form>
        </Block>
      </div>
    </div>
  </div>;
}

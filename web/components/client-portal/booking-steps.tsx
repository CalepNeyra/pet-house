"use client";

import { CalendarDays, Check, Circle, ClipboardPlus, Clock3, HeartPulse, ShieldCheck, Stethoscope, Syringe } from "lucide-react";
import { showPrice, type Pet, type PublicService, type Slot } from "@/lib/api";
import { petSpecies } from "@/lib/pet-profile";
import { speciesIcons } from "./ui";

export const steps = ["Mascota", "Servicio", "Fecha y turno", "Revisión"] as const;
export type AvailableSlot = Slot & { durationMinutes: number };

const lima = { timeZone: "America/Lima" };
const dateFormat = new Intl.DateTimeFormat("es-PE", { ...lima, dateStyle: "long" });
const timeFormat = new Intl.DateTimeFormat("es-PE", { ...lima, timeStyle: "short" });
const hourFormat = new Intl.DateTimeFormat("en-GB", { ...lima, hour: "2-digit", hourCycle: "h23" });
export const formatBookingDate = (startsAt: string) => dateFormat.format(new Date(startsAt));
export const formatBookingTime = (startsAt: string) => timeFormat.format(new Date(startsAt));

function ServiceIcon({ name }: { name: string }) {
  const Icon = /vacun|inmuniz/i.test(name) ? Syringe : /prevent|control/i.test(name) ? ShieldCheck : HeartPulse;
  return <Icon size={24} strokeWidth={1.75} aria-hidden="true" />;
}

export function BookingProgress({ current, busy, back }: { current: number; busy: boolean; back: (step: number) => void }) {
  return <ol className="booking-progress" aria-label="Pasos de la reserva" role="list">
    {steps.map((label, index) => {
      const completed = index < current;
      const body = <><span className="booking-progress-circle" aria-hidden="true">{completed ? <Check size={18} /> : index + 1}</span><span>{label}</span></>;
      return <li key={label} aria-current={index === current ? "step" : undefined} data-state={completed ? "done" : index === current ? "current" : "pending"}>
        {completed ? <button type="button" disabled={busy} onClick={() => back(index)} aria-label={`Volver al paso ${index + 1}, ${label}, completado`}>{body}</button> : <div><span className="sr-only">Paso {index + 1}: </span>{body}</div>}
      </li>;
    })}
  </ol>;
}

export function ChoosePet({ pets, chosen, choose }: { pets: Pet[]; chosen: string; choose: (id: string) => void }) {
  return <fieldset className="booking-choice"><legend>¿A quién atenderemos?</legend>
    <div className="booking-card-grid">{pets.map((pet) => {
      const Icon = speciesIcons[pet.species];
      return <label className="booking-option booking-pet" key={pet.id}>
        <input type="radio" name="pet" value={pet.id} checked={chosen === pet.id} onChange={() => choose(pet.id)} />
        <span className="booking-option-icon"><Icon size={25} strokeWidth={1.7} aria-hidden="true" /></span>
        <span className="booking-option-copy"><strong>{pet.name}</strong><small>{petSpecies(pet)}{pet.breed ? ` · ${pet.breed}` : ""}</small></span>
        <Check className="booking-option-check" size={18} aria-hidden="true" />
      </label>;
    })}</div>
  </fieldset>;
}

export function ChooseService({ services, chosen, choose }: { services: PublicService[]; chosen: string; choose: (id: string) => void }) {
  return <fieldset className="booking-choice"><legend>Elige la atención</legend>
    <div className="booking-card-grid">{services.map((service) => <label className="booking-option booking-service" key={service.id}>
      <input type="radio" name="service" value={service.id} checked={chosen === service.id} onChange={() => choose(service.id)} />
      <span className="booking-option-icon"><ServiceIcon name={service.name} /></span>
      <span className="booking-option-copy"><strong>{service.name}</strong><small>{service.description}</small></span>
      <Check className="booking-option-check" size={18} aria-hidden="true" />
      <span className="booking-service-facts"><strong>{showPrice(service.priceCents)}</strong><span><Clock3 size={15} aria-hidden="true" />{service.durationMinutes} min</span></span>
    </label>)}</div>
  </fieldset>;
}

export function SlotOptions({ slots, chosen, choose }: { slots: AvailableSlot[]; chosen: string; choose: (id: string) => void }) {
  const periods = [
    { title: "Mañana", slots: slots.filter(({ startsAt }) => Number(hourFormat.format(new Date(startsAt))) < 12) },
    { title: "Tarde", slots: slots.filter(({ startsAt }) => Number(hourFormat.format(new Date(startsAt))) >= 12) },
  ];
  return <fieldset className="booking-choice"><legend>Turnos disponibles</legend>
    {periods.filter(({ slots }) => slots.length).map(({ title, slots }) => <div className="booking-slot-period" key={title}>
      <h3>{title}</h3><div className="booking-slot-grid">{slots.map((slot) => <label className="booking-option booking-slot" key={slot.id}>
        <input type="radio" name="slot" value={slot.id} checked={chosen === slot.id} onChange={() => choose(slot.id)} />
        <span className="booking-option-copy"><strong>{formatBookingTime(slot.startsAt)}</strong><small>{slot.vet.user.name}</small></span>
        <Check className="booking-option-check" size={16} aria-hidden="true" />
      </label>)}</div>
    </div>)}
  </fieldset>;
}

export function BookingDateLegend() {
  return <ul className="booking-date-legend" role="list" aria-label="Leyenda de fechas">
    <li><Circle size={12} aria-hidden="true" /> Disponible</li><li><Circle size={12} aria-hidden="true" /> Sin turno</li><li><Check size={12} aria-hidden="true" /> Seleccionada</li>
  </ul>;
}

type Summary = { pet: string; service: string; startsAt: string; vet: string; minutes: number; price: number };

export function BookingSummary({ pet, service, startsAt, vet, minutes, price }: Summary) {
  return <div className="booking-summary">
    <div className="booking-summary-top"><div><strong>{pet}</strong><span>{service}</span></div><div><span>Precio de la atención</span><strong>{showPrice(price)}</strong></div></div>
    <dl className="booking-summary-facts">
      <div><CalendarDays size={19} aria-hidden="true" /><dt>Fecha</dt><dd>{formatBookingDate(startsAt)}</dd></div>
      <div><Clock3 size={19} aria-hidden="true" /><dt>Hora de Lima</dt><dd>{formatBookingTime(startsAt)}</dd></div>
      <div><Stethoscope size={19} aria-hidden="true" /><dt>Veterinario</dt><dd>{vet}</dd></div>
      <div><ClipboardPlus size={19} aria-hidden="true" /><dt>Duración</dt><dd>{minutes} minutos</dd></div>
    </dl>
  </div>;
}

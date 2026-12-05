"use client";

import { Camera, CheckCircle2, FileText, PawPrint, Scale } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { api, ApiError, speciesLabel, type Pet, type Species } from "@/lib/api";
import type { BookingIntent } from "@/lib/booking-intent";
import { clientBookingPath, limaDay, petPath, portalPaths } from "@/lib/client-portal";
import { breedOptions, petDraftSchema } from "@/lib/pet-profile";
import { PortalCalendar, PortalSelect, SearchField } from "./fields";
import { MissingPet } from "./pets";
import { speciesIcons } from "./ui";
import { PortalHeading, useClientPortal } from "./shell";
import { encodedPhoto, PhotoPicker, photoUrl } from "./photos";

const ageOptions = [
  { value: "unknown", label: "No lo sé" }, { value: "date", label: "Fecha de nacimiento" }, { value: "approximate", label: "Edad aproximada" },
] as const;

function FieldError({ name, errors }: { name: string; errors: Record<string, string> }) {
  return errors[name] ? <p className="portal-field-error" id={`pet-${name}-error`}>{errors[name]}</p> : null;
}

export function PetForm({ petId, booking = null }: { petId?: string; booking?: BookingIntent | null }) {
  const router = useRouter();
  const { pets, refresh, report } = useClientPortal();
  const pet = pets.find(({ id }) => id === petId);
  const existingDate = pet?.birthDate?.slice(0, 10) ?? "";
  const age = pet?.approximateAgeMonths;
  const [species, setSpecies] = useState<Species | "">(pet?.species ?? "");
  const [other, setOther] = useState(pet?.otherSpecies ?? "");
  const [breed, setBreed] = useState(pet?.breed ?? "");
  const [date, setDate] = useState(existingDate);
  const [ageMode, setAgeMode] = useState(existingDate ? "date" : age != null ? "approximate" : "unknown");
  const [years, setYears] = useState(age == null ? "" : String(Math.floor(age / 12)));
  const [months, setMonths] = useState(age == null ? "" : String(age % 12));
  const [sex, setSex] = useState<string>(pet?.sex ?? "");
  const [sterilized, setSterilized] = useState(pet?.sterilized == null ? "" : pet.sterilized ? "yes" : "no");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState<Pet>();
  const [selection, choose] = useState<File | null>();
  const feedback = useRef<HTMLParagraphElement>(null);
  const today = limaDay(new Date());
  const PreviewIcon = species ? speciesIcons[species] : PawPrint;
  if (petId && !pet?.active) return <MissingPet />;
  const back = booking ? clientBookingPath(undefined, booking.serviceId) : pet ? petPath(pet.id) : portalPaths.pets;

  const fieldProps = (name: string) => ({ id: `pet-${name}`, name, "aria-invalid": Boolean(errors[name]), "aria-describedby": errors[name] ? `pet-${name}-error` : undefined });

  function showErrors(fields: Record<string, string>) {
    setErrors(fields);
    setProblem("Revisa los campos señalados.");
    requestAnimationFrame(() => feedback.current?.focus());
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || saved) return;
    setProblem(""); setErrors({});
    const form = new FormData(event.currentTarget);
    const string = (name: string) => String(form.get(name) ?? "");
    const result = petDraftSchema(today).safeParse({
      name: string("name"), species, otherSpecies: string("otherSpecies"), breed, sex, birthDate: ageMode === "date" ? date : "", ageMode,
      ageYears: string("ageYears"), ageMonths: string("ageMonths"), weightKg: string("weightKg"), sterilized, ownerNotes: string("ownerNotes"),
    });
    if (!result.success) {
      showErrors(Object.fromEntries(result.error.issues.map(({ path, message }) => [String(path[0]), message])));
      return;
    }
    setBusy(true);
    try {
      setSaved(await api<Pet>(pet ? `/pets/${encodeURIComponent(pet.id)}` : "/pets", pet ? "PUT" : "POST", {
        ...result.data, image: await encodedPhoto(selection),
      }));
    } catch (failure) {
      if (failure instanceof ApiError && failure.status === 400 && failure.details?.length && failure.details.every(({ field }) => field !== "image")) {
        showErrors(Object.fromEntries(failure.details.map(({ field, message }) => [field === "approximateAgeMonths" ? "ageYears" : field, message])));
      } else setProblem(report(failure));
    } finally { setBusy(false); }
  }

  async function continueToPet() {
    if (!saved || busy) return;
    setBusy(true); setProblem("");
    try {
      await refresh();
      router.push(booking ? clientBookingPath(saved.id, booking.serviceId) : petPath(saved.id));
    } catch (failure) { setProblem(report(failure)); }
    finally { setBusy(false); }
  }

  return <>
    <Link className="public-text-link" href={back}>{booking ? "Volver a la reserva" : pet ? "Volver a la ficha" : "Volver a mis mascotas"}</Link>
    <PortalHeading title={pet ? `Editar a ${pet.name}` : "Añadir mascota"} description={saved ? undefined : "El nombre y la especie son los únicos campos obligatorios."} />
    {problem && <p className="feedback error" role="alert" tabIndex={-1} ref={feedback}>{problem}</p>}
    {saved ? <section className="panel-block pet-form-success" aria-live="polite">
      <CheckCircle2 size={32} aria-hidden="true" />
      <div><h2>{pet ? "Cambios guardados" : "Mascota registrada"}</h2><p>{saved.name} ya tiene sus datos actualizados en tu cuenta.</p></div>
      <button className="button button-primary" type="button" onClick={continueToPet} disabled={busy}>{busy ? "Cargando…" : booking ? "Continuar con la reserva" : "Ver ficha"}</button>
    </section> : <form className="pet-form" method="post" noValidate onSubmit={submit}>
      <fieldset className="pet-form-body" disabled={busy}>
        <section className="pet-form-section" aria-labelledby="pet-photo">
          <div className="pet-form-section-title"><Camera size={21} aria-hidden="true" /><h2 id="pet-photo">Foto de la mascota</h2></div>
          <PhotoPicker existing={pet && photoUrl("/pets/" + encodeURIComponent(pet.id) + "/photo", pet.photo)} selection={selection} choose={choose} fallback={<PreviewIcon size={27} aria-hidden="true" />} />
        </section>
        <section className="pet-form-section" aria-labelledby="pet-identity">
          <div className="pet-form-section-title"><PawPrint size={21} aria-hidden="true" /><h2 id="pet-identity">Identidad</h2></div>
          <div className="portal-field"><label className="portal-field-label" htmlFor="pet-name">Nombre</label><input className="portal-control" {...fieldProps("name")} maxLength={60} required defaultValue={pet?.name} placeholder="Ej. Luna" /><FieldError name="name" errors={errors} /></div>
          <fieldset className="pet-species" aria-describedby={errors.species ? "pet-species-error" : undefined}><legend className="portal-field-label">Especie</legend>
            <div className="pet-species-grid">{Object.entries(speciesIcons).map(([key, Icon]) => {
              const type = key as Species;
              return <label key={key} className="pet-species-card"><input type="radio" name="species" value={key} checked={type === species} required aria-invalid={Boolean(errors.species)} onChange={() => { if (type !== species) setBreed(""); setSpecies(type); }} /><Icon size={25} strokeWidth={1.7} aria-hidden="true" /><span>{speciesLabel[type]}</span></label>;
            })}</div>
            <FieldError name="species" errors={errors} />
          </fieldset>
          {species === "OTHER" && <div className="portal-field"><label className="portal-field-label" htmlFor="pet-otherSpecies">Especifica la especie <span>(opcional)</span></label><input className="portal-control" {...fieldProps("otherSpecies")} maxLength={60} value={other} onChange={(event) => setOther(event.target.value)} /><FieldError name="otherSpecies" errors={errors} /></div>}
          <div className="pet-form-grid"><SearchField value={breed} options={breedOptions(species)} onChange={setBreed} error={errors.breed} />
            <PortalSelect label="Sexo (opcional)" value={sex} options={[{ value: "", label: "Sin registrar" }, { value: "MALE", label: "Macho" }, { value: "FEMALE", label: "Hembra" }]} onChange={setSex} error={errors.sex} /></div>
        </section>
        <section className="pet-form-section" aria-labelledby="pet-characteristics">
          <div className="pet-form-section-title"><Scale size={21} aria-hidden="true" /><h2 id="pet-characteristics">Edad y características</h2></div>
          <div className="pet-form-grid">
            <PortalSelect label="Cómo indicar la edad" value={ageMode} options={ageOptions} onChange={setAgeMode} />
            {ageMode === "date" && <PortalCalendar label="Fecha de nacimiento" value={date} min={existingDate && existingDate < "1900-01-01" ? existingDate : "1900-01-01"} max={today} today={today} onChange={setDate} error={errors.birthDate} clearable />}
            {ageMode === "approximate" && <div className="pet-age-grid">
              <div className="portal-field"><label className="portal-field-label" htmlFor="pet-ageYears">Años</label><input className="portal-control" inputMode="numeric" {...fieldProps("ageYears")} maxLength={3} value={years} onChange={(event) => setYears(event.target.value)} /><FieldError name="ageYears" errors={errors} /></div>
              <div className="portal-field"><label className="portal-field-label" htmlFor="pet-ageMonths">Meses adicionales</label><input className="portal-control" inputMode="numeric" {...fieldProps("ageMonths")} maxLength={2} value={months} onChange={(event) => setMonths(event.target.value)} /><FieldError name="ageMonths" errors={errors} /></div>
            </div>}
            <div className="portal-field"><label className="portal-field-label" htmlFor="pet-weightKg">Peso en kg <span>(opcional)</span></label><input className="portal-control" inputMode="decimal" {...fieldProps("weightKg")} defaultValue={pet?.weightKg ?? ""} placeholder="Ej. 4,5" /><FieldError name="weightKg" errors={errors} /></div>
            <PortalSelect label="Esterilización (opcional)" value={sterilized} options={[{ value: "", label: "Sin registrar" }, { value: "yes", label: "Sí" }, { value: "no", label: "No" }]} onChange={setSterilized} error={errors.sterilized} />
          </div>
        </section>
        <section className="pet-form-section" aria-labelledby="pet-notes">
          <div className="pet-form-section-title"><FileText size={21} aria-hidden="true" /><h2 id="pet-notes">Observaciones del propietario</h2></div>
          <div className="portal-field"><label className="portal-field-label" htmlFor="pet-ownerNotes">Notas de cuidado <span>(opcional)</span></label><textarea className="portal-control" {...fieldProps("ownerNotes")} defaultValue={pet?.ownerNotes ?? ""} maxLength={1000} rows={4} /><FieldError name="ownerNotes" errors={errors} /></div>
        </section>
        <div className="portal-actions pet-form-actions"><Link className="button button-outline" href={back}>Cancelar</Link><button className="button button-primary" type="submit" disabled={busy}>{busy ? "Guardando…" : pet ? "Guardar cambios" : "Registrar mascota"}</button></div>
      </fieldset>
    </form>}
  </>;
}

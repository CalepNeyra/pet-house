import { z } from "zod";
import { species, speciesLabel, type Pet, type Species } from "./api";

export const petSpecies = (pet: Pet) => pet.species === "OTHER" && pet.otherSpecies ? pet.otherSpecies : speciesLabel[pet.species];

export function approximateAge(months: number) {
  const years = Math.floor(months / 12);
  const remainder = months % 12;
  if (!years) return `${remainder} ${remainder === 1 ? "mes" : "meses"}`;
  return `${years} ${years === 1 ? "año" : "años"}${remainder ? ` y ${remainder} ${remainder === 1 ? "mes" : "meses"}` : ""}`;
}

const breeds: Record<Species, string[]> = {
  DOG: ["Beagle", "Bulldog francés", "Chihuahua", "Golden retriever", "Labrador retriever", "Pastor alemán", "Poodle", "Schnauzer", "Shih tzu"],
  CAT: ["Angora", "Azul ruso", "Bengalí", "Británico de pelo corto", "Maine coon", "Persa", "Ragdoll", "Siamés"],
  RABBIT: ["Belier", "Cabeza de león", "Holandés", "Mini rex"],
  BIRD: [], RODENT: [], OTHER: [],
};
export const breedOptions = (value: Species | "") => ["Mestizo", "Desconocida", ...(value ? breeds[value] : [])];

const intText = (max: number, message: string) => z.string().trim().refine((value) => !value || (/^\d+$/.test(value) && Number(value) <= max), message);

export function petDraftSchema(today: string) {
  return z.object({
    name: z.string().trim().min(1, "Escribe el nombre de tu mascota.").max(60, "Usa hasta 60 caracteres."),
    species: z.enum(species, "Selecciona una especie."),
    otherSpecies: z.string().trim().max(60, "Usa hasta 60 caracteres."),
    breed: z.string().trim().max(80, "Usa hasta 80 caracteres."),
    sex: z.enum(["", "MALE", "FEMALE"]),
    birthDate: z.string().refine((value) => !value || z.iso.date().safeParse(value).success, "Selecciona una fecha válida.").refine((value) => !value || value <= today, "La fecha no puede ser futura."),
    ageMode: z.enum(["unknown", "date", "approximate"]),
    ageYears: intText(100, "Usa años completos, entre 0 y 100."),
    ageMonths: intText(11, "Usa meses completos, entre 0 y 11."),
    weightKg: z.string().trim().refine((value) => !value || (/^\d+(?:[.,]\d{1,3})?$/.test(value) && Number(value.replace(",", ".")) >= .001 && Number(value.replace(",", ".")) <= 1000), "Ingresa un peso entre 0.001 y 1000 kg, con hasta tres decimales."),
    sterilized: z.enum(["", "yes", "no"]),
    ownerNotes: z.string().trim().max(1000, "Usa hasta 1000 caracteres."),
  }).superRefine((data, context) => {
    if (data.species === "OTHER" && data.otherSpecies.length === 1) context.addIssue({ code: "custom", path: ["otherSpecies"], message: "Escribe al menos dos caracteres." });
    if (data.ageMode === "date" && !data.birthDate) context.addIssue({ code: "custom", path: ["birthDate"], message: "Selecciona una fecha o elige otra opción de edad." });
    if (data.ageMode === "approximate" && ((!data.ageYears && !data.ageMonths) || Number(data.ageYears) === 100 && Number(data.ageMonths) > 0)) {
      context.addIssue({ code: "custom", path: ["ageYears"], message: "Indica la edad aproximada en años o meses, hasta 100 años." });
    }
  }).transform((data) => ({
    name: data.name, species: data.species, otherSpecies: data.species === "OTHER" ? data.otherSpecies || null : null,
    breed: data.breed || null, sex: data.sex || null, birthDate: data.ageMode === "date" ? data.birthDate : null,
    approximateAgeMonths: data.ageMode === "approximate" ? Number(data.ageYears) * 12 + Number(data.ageMonths) : null,
    weightKg: data.weightKg ? Number(data.weightKg.replace(",", ".")) : null,
    sterilized: data.sterilized ? data.sterilized === "yes" : null,
    ownerNotes: data.ownerNotes || null,
  }));
}

import "dotenv/config";
import bcrypt from "bcryptjs";
import { db } from "../src/db.js";
import { password } from "../src/validation.js";

const parsed = password.safeParse(process.env.DEMO_PASSWORD);
if (!parsed.success) throw new Error("Configura DEMO_PASSWORD con ocho caracteres o más y hasta 72 bytes.");
const adminPassword = process.env.DEMO_ADMIN_PASSWORD || parsed.data;
if (process.env.NODE_ENV === "production" && (adminPassword === parsed.data || parsed.data.length < 16 || adminPassword.length < 16)) {
  throw new Error("Para sembrar en producción configura dos contraseñas diferentes de al menos 16 caracteres.");
}
if (!password.safeParse(adminPassword).success) throw new Error("DEMO_ADMIN_PASSWORD no es válida.");
const passwordHash = await bcrypt.hash(parsed.data, 12);
const adminPasswordHash = adminPassword === parsed.data ? passwordHash : await bcrypt.hash(adminPassword, 12);
const demoDay = (offset, hour, minute = 0) => {
  const date = new Date(Date.now() - 5 * 3600000);
  date.setUTCHours(hour + 5, minute, 0, 0);
  date.setUTCDate(date.getUTCDate() + offset);
  return date;
};

async function account(email, name, role, specialty) {
  const user = await db.user.upsert({
    where: { email }, update: {},
    create: { email, name, role, passwordHash: role === "ADMIN" ? adminPasswordHash : passwordHash, ...(specialty ? { vet: { create: { specialty } } } : {}) },
    include: { vet: true },
  });
  if (user.role !== role || (specialty && !user.vet)) throw new Error("Una cuenta reservada de demostración ya existe con otro rol.");
  return user;
}

async function slot(vetId, startsAt) {
  return db.slot.upsert({
    where: { vetId_startsAt: { vetId, startsAt } }, update: {}, create: { vetId, startsAt },
  });
}

try {
  const [, ana, mario, cliente, otro] = await Promise.all([
    account("admin@pethouse.example", "Lucía Ramos", "ADMIN"),
    account("vet@pethouse.example", "Ana Torres", "VET", "Medicina de animales de compañía"),
    account("vet2@pethouse.example", "Mario Díaz", "VET", "Medicina preventiva"),
    account("cliente@pethouse.example", "Camila Vega", "CLIENT"),
    account("otro@pethouse.example", "Diego Rojas", "CLIENT"),
  ]);
  const catalog = [
    ["Consulta general", "Evaluación clínica y orientación para resolver las dudas sobre la salud de tu mascota.", 6500],
    ["Vacunación", "Revisión del calendario y aplicación de vacunas indicadas según su edad y antecedentes.", 5500],
    ["Control preventivo", "Seguimiento periódico de su salud, peso y hábitos para mantener su bienestar.", 7500],
  ];
  const services = [];
  for (const [name, description, priceCents] of catalog) {
    services.push(await db.service.upsert({ where: { name }, update: {}, create: { name, description, priceCents } }));
  }

  const luna = await db.pet.upsert({
    where: { id: "demo-luna" }, update: {},
    create: { id: "demo-luna", ownerId: cliente.id, name: "Luna", species: "DOG", breed: "Golden retriever", birthDate: new Date("2022-06-15") },
  });
  await db.pet.upsert({
    where: { id: "demo-nube" }, update: {},
    create: { id: "demo-nube", ownerId: otro.id, name: "Nube", species: "CAT" },
  });

  for (const practitioner of [ana.vet, mario.vet]) {
    for (const day of [1, 2, 3, 4, 5]) {
      for (const hour of [9, 10, 11, 14]) await slot(practitioner.id, demoDay(day, hour));
    }
  }

  const upcoming = await slot(ana.vet.id, demoDay(1, 10, 30));
  const unattended = await slot(ana.vet.id, demoDay(-1, 15));
  const completed = await slot(ana.vet.id, demoDay(-7, 15));
  for (const [key, turn, reason] of [
    ["demo-upcoming", upcoming, "Control de salud general."],
    ["demo-unattended", unattended, "Evaluación de rutina para la demostración."],
  ]) {
    await db.appointment.upsert({
      where: { id: key }, update: {},
      create: { id: key, petId: luna.id, serviceId: services[0].id, slotId: turn.id, reason },
    });
  }

  await db.appointment.upsert({
    where: { id: "demo-completed" }, update: {},
    create: {
      id: "demo-completed", serviceId: services[1].id, petId: luna.id, slotId: completed.id,
      reason: "Refuerzo de vacunación.", status: "COMPLETED",
      record: { create: {
        diagnosis: "Paciente en buen estado general.", treatment: "Refuerzo de vacunación aplicado.", published: true,
        notes: "Registro ficticio para la demostración académica.",
        vaccinations: { create: { name: "Antirrábica", batch: "DEMO-2026", appliedOn: completed.startsAt, nextDueOn: demoDay(358, 15) } },
      } },
    },
  });
  console.log("Datos de demostración listos. Las cuentas existentes conservaron su contraseña.");
} finally {
  await db.$disconnect();
}

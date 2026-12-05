import "dotenv/config";
import { db } from "../src/db.js";
import { hashPassword } from "../src/security.js";
import { password } from "../src/validation.js";

const email = "vet-demo@pethouse.example";

function demoTime(day, hour) {
  const lima = new Date(Date.now() - 5 * 3_600_000);
  return new Date(Date.UTC(lima.getUTCFullYear(), lima.getUTCMonth(), lima.getUTCDate() + day, hour + 5));
}

try {
  if (process.env.NODE_ENV === "production") throw new Error("La cuenta veterinaria de demostración solo se crea en desarrollo.");
  const database = new URL(process.env.DATABASE_URL);
  if (!["localhost", "127.0.0.1", "[::1]", "postgres"].includes(database.hostname)) throw new Error("La cuenta de demostración requiere una base local.");
  const credential = password.safeParse(process.env.DEMO_VET_PASSWORD);
  if (!credential.success) throw new Error("Configura DEMO_VET_PASSWORD en tu entorno de desarrollo.");
  const previous = await db.user.findUnique({ where: { email }, include: { vet: true } });
  if (previous && (previous.role !== "VET" || !previous.active || !previous.vet)) throw new Error("Administración debe verificar la cuenta reservada para la demostración.");
  const account = previous ?? await db.user.create({ data: {
    email, name: "Veterinaria de demostración", role: "VET", passwordHash: await hashPassword(credential.data),
    vet: { create: { specialty: "Demostración académica" } },
  }, include: { vet: true } });
  const owner = await db.user.findUnique({ where: { email: "cliente@pethouse.example" } });
  const pet = owner?.role === "CLIENT" && owner.active ? await db.pet.findFirst({ where: { id: "demo-luna", ownerId: owner.id, active: true } }) : null;
  const service = await db.service.findFirst({ where: { active: true }, orderBy: { id: "asc" } });
  if (pet && service) {
    for (const [day, hour] of [[-1, 16], [0, 15], [1, 10]]) {
      const startsAt = demoTime(day, hour);
      const conflict = await db.appointment.findFirst({ where: { petId: pet.id, status: { not: "CANCELLED" }, slot: { startsAt } }, select: { id: true } });
      if (conflict) continue;
      const slot = await db.slot.upsert({ where: { vetId_startsAt: { vetId: account.vet.id, startsAt } }, update: {}, create: { vetId: account.vet.id, startsAt } });
      const id = `demo-vet-${startsAt.toISOString().slice(0, 13)}`;
      await db.appointment.upsert({ where: { id }, update: {}, create: { id, petId: pet.id, slotId: slot.id, serviceId: service.id, reason: "Cita ficticia creada para la demostración local." } });
    }
  }
  console.log(`Cuenta veterinaria de demostración disponible: ${email}. Las cuentas existentes conservaron su contraseña.`);
} finally {
  await db.$disconnect();
}

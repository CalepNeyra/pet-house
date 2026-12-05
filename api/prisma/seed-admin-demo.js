import "dotenv/config";
import bcrypt from "bcryptjs";
import { db } from "../src/db.js";
import { password } from "../src/validation.js";

const email = "admin-demo@pethouse.example";

try {
  if (process.env.NODE_ENV !== "development") throw new Error("La cuenta de demostración requiere NODE_ENV=development.");
  const database = new URL(process.env.DATABASE_URL);
  if (!["localhost", "127.0.0.1", "[::1]", "postgres"].includes(database.hostname)) throw new Error("Usa una base local para la demostración.");
  const credential = password.safeParse(process.env.DEMO_ADMIN_PASSWORD);
  if (!credential.success) throw new Error("Configura DEMO_ADMIN_PASSWORD para la cuenta local.");

  const previous = await db.user.findUnique({ where: { email }, select: { role: true, active: true, passwordHash: true } });
  if (previous) {
    if (previous.role !== "ADMIN" || !previous.active || !previous.passwordHash) throw new Error("Verifica la cuenta ya reservada para la demostración.");
    console.log("La cuenta administrativa de demostración ya existe. Se conservó su contraseña.");
  } else {
    await db.user.create({ data: {
      email, name: "Administración de demostración", role: "ADMIN", passwordHash: await bcrypt.hash(credential.data, 12),
    } });
    console.log("Cuenta administrativa local creada: " + email);
  }
} finally {
  await db.$disconnect();
}

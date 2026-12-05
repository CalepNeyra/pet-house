import express from "express";
import helmet from "helmet";
import cors from "cors";
import { config } from "./config.js";
import { db } from "./db.js";
import { HttpError, errorHandler, parse } from "./errors.js";
import { authenticate } from "./security.js";
import { id, slotDurationMinutes } from "./validation.js";
import { admin } from "./admin-routes.js";
import { auth } from "./auth-routes.js";
import { care } from "./care-routes.js";
import { contact } from "./contact-routes.js";

export const app = express();
app.disable("x-powered-by");
if (config.TRUST_PROXY) app.set("trust proxy", config.TRUST_PROXY);

app.use(helmet());
app.use((req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  const origin = req.get("origin");
  if (origin && !config.origins.has(origin)) throw new HttpError(403, "Origen no autorizado.");
  if (!["GET", "HEAD", "OPTIONS"].includes(req.method) && req.get("sec-fetch-site") === "cross-site") {
    throw new HttpError(403, "Solicitud de otro sitio.");
  }
  next();
});
app.use(cors({ origin: [...config.origins], credentials: true }));
app.use(express.json({ limit: "24kb" }));

app.get("/health", async (_req, res) => {
  try {
    await db.$queryRaw`SELECT 1`;
    res.json({ status: "ok", database: "connected" });
  } catch {
    res.status(503).json({ status: "unavailable", database: "unavailable" });
  }
});

const publicService = (service) => ({ ...service, durationMinutes: slotDurationMinutes });
app.get("/services", async (_req, res) => {
  const active = await db.service.findMany({ where: { active: true }, orderBy: { name: "asc" } });
  res.json(active.map(publicService));
});

app.get("/services/:id", async (req, res) => {
  const service = await db.service.findFirst({ where: { id: parse(id, req.params.id), active: true } });
  if (!service) throw new HttpError(404, "Servicio no disponible.");
  res.json(publicService(service));
});

app.use("/auth", auth);
app.use("/contact", contact);
app.use("/admin", authenticate, admin);
app.use(["/pets", "/appointments", "/dashboard", "/history", "/slots"], authenticate);
app.use(care);
app.use((_req, _res, next) => next(new HttpError(404, "Ruta no encontrada.")));
app.use(errorHandler);

export default app;

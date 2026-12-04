import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { db } from "./db.js";
import { HttpError, parse } from "./errors.js";
import { authenticate, clearSession, comparePassword, hashPassword, issueSession, publicUser } from "./security.js";
import { login, registration } from "./validation.js";

export const auth = Router();
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 25, standardHeaders: "draft-8", legacyHeaders: false,
  message: { error: "Demasiados intentos. Vuelve a intentarlo más tarde." },
});

auth.post("/register", limiter, async (req, res) => {
  const { name, email, password } = parse(registration, req.body);
  const user = await db.user.create({
    data: { name, email, passwordHash: await hashPassword(password), role: "CLIENT" }, select: publicUser,
  });
  issueSession(res, user);
  res.status(201).json(user);
});

auth.post("/login", limiter, async (req, res) => {
  const { email, password } = parse(login, req.body);
  const account = await db.user.findUnique({ where: { email } });
  const valid = await comparePassword(account, password);
  if (!valid || !account?.active) throw new HttpError(401, "Correo o contraseña incorrectos.");
  const { id, name, role, active } = account;
  const user = { id, name, email, role, active };
  issueSession(res, user);
  res.json(user);
});

auth.get("/me", authenticate, (req, res) => res.json(req.user));

auth.post("/logout", (_req, res) => {
  clearSession(res);
  res.status(204).end();
});

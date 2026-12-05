import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { db } from "./db.js";
import { HttpError, parse } from "./errors.js";
import { allow, authenticate, clearSession, comparePassword, hashPassword, issueSession, publicUser } from "./security.js";
import { login, passwordUpdate, profileUpdate, registration } from "./validation.js";
import { oauth } from "./oauth-routes.js";

export const auth = Router();
auth.use("/oauth", oauth);
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 25, standardHeaders: "draft-8", legacyHeaders: false,
  message: { error: "Demasiados intentos. Vuelve a intentarlo más tarde." },
});

auth.post("/register", authLimiter, async (req, res) => {
  const { name, email, password } = parse(registration, req.body);
  const user = await db.user.create({
    data: { name, email, passwordHash: await hashPassword(password), role: "CLIENT" }, select: publicUser,
  });
  issueSession(res, user);
  res.status(201).json(user);
});

auth.post("/login", authLimiter, async (req, res) => {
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

const client = allow("CLIENT");

export async function readProfile(req, res) {
  const account = await db.user.findUniqueOrThrow({ where: { id: req.user.id }, select: { passwordHash: true } });
  res.json({ ...req.user, hasLocalPassword: Boolean(account.passwordHash) });
}

export async function saveProfile(req, res) {
  const data = parse(profileUpdate, req.body);
  res.json(await db.user.update({ where: { id: req.user.id, role: req.user.role, active: true }, data, select: publicUser }));
}

export async function changePassword(req, res) {
  const { currentPassword, newPassword } = parse(passwordUpdate, req.body);
  const account = await db.user.findUniqueOrThrow({ where: { id: req.user.id }, select: { passwordHash: true } });
  if (!account.passwordHash) throw new HttpError(409, "Gestiona tu contraseña en tu proveedor de acceso.");
  if (!await comparePassword(account, currentPassword)) throw new HttpError(400, "La contraseña actual es incorrecta.");
  const result = await db.user.updateMany({
    where: { id: req.user.id, role: req.user.role, active: true, passwordHash: account.passwordHash },
    data: { passwordHash: await hashPassword(newPassword) },
  });
  if (!result.count) throw new HttpError(409, "La contraseña cambió. Vuelve a intentarlo.");
  res.status(204).end();
}

auth.get("/profile", authenticate, client, readProfile);
auth.put("/profile", authenticate, client, saveProfile);
auth.put("/password", authenticate, client, authLimiter, changePassword);

auth.post("/logout", (_req, res) => {
  clearSession(res);
  res.status(204).end();
});

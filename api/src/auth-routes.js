import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { db } from "./db.js";
import { HttpError, parse } from "./errors.js";
import { allow, authenticate, clearSession, comparePassword, hashPassword, issueSession, publicUser } from "./security.js";
import { login, passwordUpdate, profileUpdate, registration, text } from "./validation.js";
import { oauth } from "./oauth-routes.js";
import { photoInput, photoSummary, preparePhoto, savePhoto, sendPhoto } from "./private-photos.js";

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
  const account = await db.user.findUniqueOrThrow({ where: { id: req.user.id }, select: {
    passwordHash: true, phone: true, address: true, photo: photoSummary, createdAt: true,
    externalIdentities: { select: { provider: true } },
  } });
  const { passwordHash, externalIdentities, ...profile } = account;
  res.json({ ...req.user, ...profile, hasLocalPassword: Boolean(passwordHash), providers: externalIdentities.map(({ provider }) => provider) });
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
const profileDetails = profileUpdate.extend({
  phone: text("Teléfono", 40).regex(/^[+\d() .-]+$/, "Escribe un teléfono válido.").nullish(),
  address: text("Dirección", 250).nullish(),
  image: photoInput,
});
const adminProfileDetails = profileDetails.omit({ address: true });

export async function saveProfile(req, res) {
  const { image, ...details } = parse(req.user.role === "ADMIN" ? adminProfileDetails : profileDetails, req.body);
  const content = await preparePhoto(image);
  const userId = req.user.id;
  const profile = await db.$transaction(async (tx) => {
    const user = await tx.user.update({
      where: { id: userId, role: req.user.role, active: true },
      data: { ...details, googlePhotoHandled: image === undefined ? undefined : true },
      select: { ...publicUser, phone: true, address: true },
    });
    await savePhoto(tx, { userId }, content);
    const photo = await tx.privatePhoto.findUnique({ where: { userId }, select: { updatedAt: true } });
    return { ...user, photo };
  });
  res.json(profile);
}

auth.put("/profile", authenticate, client, saveProfile);

auth.get("/profile/photo", authenticate, client, async (req, res) => {
  sendPhoto(res, await db.privatePhoto.findUnique({ where: { userId: req.user.id }, select: { content: true } }));
});
auth.put("/password", authenticate, client, authLimiter, changePassword);

auth.post("/logout", (_req, res) => {
  clearSession(res);
  res.status(204).end();
});

import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { db } from "./db.js";
import { config } from "./config.js";
import { HttpError } from "./errors.js";

export const publicUser = { id: true, name: true, email: true, role: true, active: true };
const cookieName = config.production ? "__Host-pethouse" : "pethouse_session";
const cookieOptions = { httpOnly: true, secure: config.production, sameSite: "lax", path: "/" };
const claims = { issuer: "pethouse-api", audience: "pethouse-web" };
const sessionSeconds = 8 * 60 * 60;
const dummyHash = bcrypt.hashSync("pethouse-timing-guard", 12);

export function hashPassword(password) {
  return bcrypt.hash(password, 12);
}

export async function comparePassword(user, password) {
  const matches = await bcrypt.compare(password, user?.passwordHash || dummyHash);
  return Boolean(user?.passwordHash && matches);
}

export function issueSession(res, user) {
  const token = jwt.sign({}, config.JWT_SECRET, {
    ...claims, subject: user.id, algorithm: "HS256", expiresIn: sessionSeconds,
  });
  res.cookie(cookieName, token, { ...cookieOptions, maxAge: sessionSeconds * 1000 });
}

export function clearSession(res) {
  res.clearCookie(cookieName, cookieOptions);
}

export async function authenticate(req, res, next) {
  const cookies = (req.get("cookie") || "").split(";").map((part) => part.trim());
  const token = cookies.find((part) => part.startsWith(cookieName + "="))?.slice(cookieName.length + 1);
  if (!token) throw new HttpError(401, "Inicia sesión para continuar.");

  let subject;
  try {
    const verified = jwt.verify(token, config.JWT_SECRET, { ...claims, algorithms: ["HS256"] });
    subject = verified.sub;
    if (typeof subject !== "string") throw new Error("Sesión inválida.");
  } catch {
    throw new HttpError(401, "La sesión expiró. Vuelve a ingresar.");
  }

  const user = await db.user.findUnique({ where: { id: subject }, select: { ...publicUser, photo: { select: { updatedAt: true } } } });
  if (!user?.active) throw new HttpError(401, "La sesión ya no está disponible.");
  req.user = user;
  return next();
}

export function allow(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) throw new HttpError(403, "Tu rol no tiene permiso para esta operación.");
    next();
  };
}

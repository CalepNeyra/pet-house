import { createHash, randomBytes } from "node:crypto";
import { Router, urlencoded } from "express";
import { rateLimit } from "express-rate-limit";
import { config } from "./config.js";
import { db } from "./db.js";
import { HttpError } from "./errors.js";
import { issueSession, publicUser } from "./security.js";
import { authorizationUrl, exchangeIdentity, oauthOrigin, oauthProviders } from "./oauth-providers.js";
import { importGooglePhoto } from "./private-photos.js";

export const oauth = Router();
const lifetime = 10 * 60 * 1000;
const cookie = config.production ? "__Host-pethouse_oauth" : "pethouse_oauth";
const cookieOptions = { httpOnly: true, secure: config.production, sameSite: "lax", path: "/" };
const limiter = rateLimit({ windowMs: lifetime, limit: 30, standardHeaders: "draft-8", legacyHeaders: false });
const random = () => randomBytes(32).toString("base64url");
const digest = (value, encoding = "hex") => createHash("sha256").update(value).digest(encoding);
const isRandom = (value) => typeof value === "string" && /^[\w-]{43}$/.test(value);

function browserToken(req) {
  const value = req.get("cookie")?.split(";").map((item) => item.trim()).find((item) => item.startsWith(`${cookie}=`))?.slice(cookie.length + 1);
  return isRandom(value) ? value : null;
}

function destination(path, intent, problem) {
  const params = new URLSearchParams();
  if (intent?.booking) {
    params.set("reserva", "1");
    if (intent.serviceId) params.set("servicio", intent.serviceId);
  }
  if (problem) params.set("oauth", problem);
  return params.size ? `${path}?${params}` : path;
}

function fail(res, intent, problem) {
  return res.redirect(303, destination(intent?.signup ? "/registro" : "/ingresar", intent, problem));
}

oauth.get("/providers", (_req, res) => res.json({ providers: [...oauthProviders.keys()], origin: oauthOrigin }));

oauth.post("/:name/start", limiter, urlencoded({ extended: false, limit: "2kb" }), async (req, res) => {
  const provider = oauthProviders.get(req.params.name);
  if (!provider) throw new HttpError(404, "Proveedor no disponible.");
  if (req.get("origin") !== oauthOrigin) throw new HttpError(403, "Origen no autorizado.");
  const { mode, reserva, servicio } = req.body ?? {};
  const booking = reserva === "1";
  const intent = { signup: mode === "signup", booking, serviceId: booking && typeof servicio === "string" && servicio.length <= 64 ? servicio : null };
  const browser = browserToken(req) || random();
  const state = random();
  const nonce = random();
  const verifier = random();
  try {
    await db.oAuthAttempt.deleteMany({ where: { expiresAt: { lte: new Date() } } });
    await db.oAuthAttempt.create({ data: {
      stateHash: digest(state), browserHash: digest(browser), provider: provider.name, nonce, verifier,
      expiresAt: new Date(Date.now() + lifetime), ...intent,
    } });
  } catch (error) {
    console.error("No se pudo iniciar OAuth", { name: error.name, code: error.code });
    return fail(res, intent, "unavailable");
  }
  res.cookie(cookie, browser, { ...cookieOptions, maxAge: lifetime });
  res.set("Referrer-Policy", "no-referrer");
  return res.redirect(303, authorizationUrl(provider, { state, nonce, challenge: digest(verifier, "base64url") }));
});

oauth.get("/:name/callback", async (req, res) => {
  const provider = oauthProviders.get(req.params.name);
  if (!provider) throw new HttpError(404, "Proveedor no disponible.");
  res.set("Referrer-Policy", "no-referrer");
  const { state, code, error } = req.query;
  const browser = browserToken(req);
  if (!isRandom(state) || !browser) return fail(res, null, "expired");

  let attempt;
  try {
    const [consumed] = await db.$queryRaw`
      DELETE FROM "OAuthAttempt"
      WHERE "stateHash" = ${digest(state)} AND "browserHash" = ${digest(browser)}
        AND "provider" = ${provider.name} AND "expiresAt" > NOW()
      RETURNING "verifier", "nonce", "signup", "booking", "serviceId"
    `;
    attempt = consumed;
    if (!attempt) return fail(res, null, "expired");
    if (error === "access_denied") return fail(res, attempt, "cancelled");
    if (error || typeof code !== "string" || !code || code.length > 4096) return fail(res, attempt, "unavailable");
    const identity = await exchangeIdentity(provider, code, attempt);
    const user = await resolveExternalUser(provider.name, identity);
    if (provider.name === "google") await importGooglePhoto(db, user.id, identity.picture);
    issueSession(res, user);
    return res.redirect(303, destination("/panel/cliente", attempt));
  } catch (failure) {
    const problem = failure instanceof OAuthAccountError ? failure.reason : "unavailable";
    return fail(res, attempt, problem);
  }
});

class OAuthAccountError extends Error {
  constructor(reason) { super(reason); this.reason = reason; }
}

async function resolveExternalUser(provider, { subject, email, name }) {
  const key = { provider_subject: { provider, subject } };
  const existing = () => db.externalIdentity.findUnique({ where: key, select: { user: { select: publicUser } } });
  const known = await existing();
  if (known) return activeClient(known.user);
  if (!email) throw new OAuthAccountError("email");
  const displayName = typeof name === "string" ? name.trim().slice(0, 100) : "";
  try {
    return await db.user.create({ data: {
      email, name: displayName.length >= 2 ? displayName : "Cliente Pet House", role: "CLIENT",
      externalIdentities: { create: { provider, subject } },
    }, select: publicUser });
  } catch (error) {
    if (error.code !== "P2002") throw error;
    const concurrent = await existing();
    if (concurrent) return activeClient(concurrent.user);
    throw new OAuthAccountError("account");
  }
}

function activeClient(user) {
  if (!user.active || user.role !== "CLIENT") throw new OAuthAccountError("account");
  return user;
}

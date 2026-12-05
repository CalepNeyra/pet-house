import { createHmac, createPublicKey } from "node:crypto";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { config } from "./config.js";

const microsoftTenant = "9188040d-6c67-4c5b-b112-36a304b66dad";
const facebookVersion = process.env.FACEBOOK_GRAPH_VERSION?.trim() || "v27.0";
const definitions = {
  google: {
    authorize: "https://accounts.google.com/o/oauth2/v2/auth",
    token: "https://oauth2.googleapis.com/token",
    keys: "https://www.googleapis.com/oauth2/v3/certs",
    issuers: ["https://accounts.google.com", "accounts.google.com"],
  },
  microsoft: {
    authorize: "https://login.microsoftonline.com/consumers/oauth2/v2.0/authorize",
    token: "https://login.microsoftonline.com/consumers/oauth2/v2.0/token",
    keys: "https://login.microsoftonline.com/consumers/discovery/v2.0/keys",
    issuers: [`https://login.microsoftonline.com/${microsoftTenant}/v2.0`],
  },
  facebook: {
    authorize: `https://www.facebook.com/${facebookVersion}/dialog/oauth`,
    token: `https://graph.facebook.com/${facebookVersion}/oauth/access_token`,
  },
};

function publicOrigin(value) {
  if (!value || !config.origins.has(value)) return null;
  const origin = new URL(value);
  return origin.protocol === "https:" || (!config.production && ["localhost", "127.0.0.1"].includes(origin.hostname)) ? value : null;
}

export const oauthOrigin = publicOrigin(process.env.OAUTH_PUBLIC_ORIGIN?.trim());
export const oauthProviders = new Map();
for (const [name, profile] of Object.entries(definitions)) {
  const id = process.env[`${name.toUpperCase()}_CLIENT_ID`]?.trim();
  const secret = process.env[`${name.toUpperCase()}_CLIENT_SECRET`]?.trim();
  if (oauthOrigin && id && secret && (name !== "facebook" || (/^v\d+\.0$/.test(facebookVersion) && oauthOrigin.startsWith("https://")))) {
    oauthProviders.set(name, { ...profile, name, id, secret });
  }
}

const emailAddress = z.email().max(254);
const profileId = z.string().min(1).max(512);

export const callbackUrl = (provider) => `${oauthOrigin}/api/auth/oauth/${provider.name}/callback`;

export function authorizationUrl(provider, { state, nonce, challenge }) {
  const url = new URL(provider.authorize);
  url.search = new URLSearchParams({
    client_id: provider.id,
    redirect_uri: callbackUrl(provider),
    response_type: "code",
    scope: provider.keys ? "openid email profile" : "public_profile,email",
    state,
    ...(provider.keys ? { nonce, code_challenge: challenge, code_challenge_method: "S256" } : {}),
  });
  return url.href;
}

async function providerJson(url, options) {
  const response = await fetch(url, { ...options, redirect: "error", signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw new Error("El proveedor rechazó la solicitud.");
  return response.json();
}

export async function exchangeIdentity(provider, code, attempt) {
  const tokenRequest = new URLSearchParams({
    client_id: provider.id,
    client_secret: provider.secret,
    redirect_uri: callbackUrl(provider),
    code,
  });
  if (provider.keys) {
    tokenRequest.set("grant_type", "authorization_code");
    tokenRequest.set("code_verifier", attempt.verifier);
    const tokens = await providerJson(provider.token, { method: "POST", body: tokenRequest });
    return oidcIdentity(provider, tokens.id_token, attempt.nonce);
  }
  const url = new URL(provider.token);
  url.search = tokenRequest;
  const tokens = await providerJson(url);
  return facebookIdentity(provider, tokens.access_token);
}

async function oidcIdentity(provider, token, nonce) {
  if (typeof token !== "string" || token.length > 24000) throw new Error("Identidad inválida.");
  const header = jwt.decode(token, { complete: true })?.header;
  if (header?.alg !== "RS256" || typeof header.kid !== "string") throw new Error("Firma inválida.");
  const { keys } = await providerJson(provider.keys);
  const key = keys?.find((item) => item.kid === header.kid && item.kty === "RSA" && (!item.use || item.use === "sig") &&
    (!item.issuer || provider.issuers.includes(item.issuer.replace("{tenantid}", microsoftTenant))));
  if (!key) throw new Error("Clave de firma desconocida.");
  const profile = jwt.verify(token, createPublicKey({ key, format: "jwk" }), {
    algorithms: ["RS256"], audience: provider.id, issuer: provider.issuers, clockTolerance: 30, maxAge: "10m",
  });
  if (typeof profile !== "object" || !Number.isInteger(profile.exp) || !Number.isInteger(profile.iat) || profile.iat > Date.now() / 1000 + 30 ||
      profile.nonce !== nonce || ((profile.azp !== undefined || Array.isArray(profile.aud)) && profile.azp !== provider.id) ||
      (provider.name === "microsoft" && profile.tid !== microsoftTenant)) throw new Error("Identidad inválida.");
  return {
    subject: profileId.parse(profile.sub), name: profile.name,
    picture: provider.name === "google" ? profile.picture : undefined,
    email: provider.name !== "google" || profile.email_verified === true ? normalizeEmail(profile.email) : null,
  };
}

async function facebookIdentity(provider, token) {
  if (typeof token !== "string" || !token || token.length > 10000) throw new Error("Token inválido.");
  const graph = `https://graph.facebook.com/${facebookVersion}`;
  const proof = createHmac("sha256", provider.secret).update(token).digest("hex");
  const appToken = `${provider.id}|${provider.secret}`;
  const debug = new URL(`${graph}/debug_token`);
  debug.searchParams.set("input_token", token);
  const { data } = await providerJson(debug, {
    headers: { Authorization: `Bearer ${appToken}` },
  });
  const now = Date.now() / 1000;
  if (!data?.is_valid || data.type !== "USER" || data.app_id !== provider.id || !(data.expires_at > now) ||
      (data.data_access_expires_at && data.data_access_expires_at <= now)) throw new Error("Token ajeno o expirado.");
  const subject = profileId.parse(data.user_id);
  const profileUrl = new URL(`${graph}/me`);
  profileUrl.search = new URLSearchParams({ fields: "id,name,email", appsecret_proof: proof });
  const profile = await providerJson(profileUrl, { headers: { Authorization: `Bearer ${token}` } });
  if (profile.id !== subject) throw new Error("Identidad inválida.");
  return { subject, name: profile.name, email: normalizeEmail(profile.email) };
}

function normalizeEmail(value) {
  const result = emailAddress.safeParse(typeof value === "string" ? value.trim().toLowerCase() : value);
  return result.success ? result.data : null;
}

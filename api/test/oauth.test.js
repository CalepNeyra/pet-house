import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createHash, createHmac, generateKeyPairSync, randomUUID } from "node:crypto";
import { once } from "node:events";
import jwt from "jsonwebtoken";
import sharp from "sharp";

const origin = "https://pethouse.example";
const tenant = "9188040d-6c67-4c5b-b112-36a304b66dad";
const testId = `oauth-${randomUUID()}`;
const email = (label) => `${testId}-${label}@example.com`;
process.env.FRONTEND_ORIGINS = origin;
process.env.OAUTH_PUBLIC_ORIGIN = origin;
for (const provider of ["GOOGLE", "MICROSOFT", "FACEBOOK"]) {
  process.env[`${provider}_CLIENT_ID`] = provider.toLowerCase() + "-fixture";
  process.env[`${provider}_CLIENT_SECRET`] = provider.toLowerCase() + "-test-only";
}
process.env.FACEBOOK_GRAPH_VERSION = "v27.0";

const { app } = await import("../src/app.js");
const { db } = await import("../src/db.js");
const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const signingKey = { ...publicKey.export({ format: "jwk" }), kid: "fixture-key", use: "sig" };
const networkFetch = globalThis.fetch;
const fixtures = new Map();
const consumedStates = [];
const avatarBytes = await sharp({ create: { width: 32, height: 32, channels: 3, background: "#256d4c" } }).png().toBuffer();
let server;
let base;

before(async () => {
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  base = `http://127.0.0.1:${server.address().port}`;
  globalThis.fetch = async (target, options) => {
    const url = new URL(target);
    if (url.origin === base) return networkFetch(target, options);
    if (url.origin === "https://lh3.googleusercontent.com") return new Response(avatarBytes, { headers: { "content-type": "image/png" } });
    if (url.pathname.endsWith("/keys") || url.pathname.endsWith("/certs")) return Response.json({ keys: [signingKey] });
    if (url.pathname.endsWith("/token")) {
      const body = options.body;
      const fixture = fixtures.get(body.get("code"));
      assert(fixture);
      assert.equal(body.get("client_secret"), `${fixture.provider}-test-only`);
      assert.equal(createHash("sha256").update(body.get("code_verifier")).digest("base64url"), fixture.challenge);
      return Response.json({ id_token: jwt.sign(fixture.claims, privateKey, {
        keyid: "fixture-key", algorithm: "RS256", expiresIn: 300,
      }) });
    }
    if (url.pathname.endsWith("/oauth/access_token")) return Response.json({ access_token: url.searchParams.get("code") });
    if (url.pathname.endsWith("/debug_token")) {
      const fixture = fixtures.get(url.searchParams.get("input_token"));
      assert.equal(options.headers.Authorization, "Bearer facebook-fixture|facebook-test-only");
      return Response.json({ data: { is_valid: true, type: "USER", app_id: fixture.appId, user_id: fixture.subject, expires_at: Date.now() / 1000 + 300 } });
    }
    if (url.pathname.endsWith("/me")) {
      const token = options.headers.Authorization.slice(7);
      const fixture = fixtures.get(token);
      assert.equal(url.searchParams.get("appsecret_proof"), createHmac("sha256", "facebook-test-only").update(token).digest("hex"));
      return Response.json({ id: fixture.subject, name: "Cliente Facebook", email: fixture.email });
    }
    throw new Error("Petición externa inesperada en la prueba.");
  };
});

after(async () => {
  globalThis.fetch = networkFetch;
  await new Promise((resolve) => server.close(resolve));
  try {
    await db.user.deleteMany({ where: { email: { startsWith: testId } } });
    await db.oAuthAttempt.deleteMany({ where: { stateHash: { in: consumedStates } } });
  } finally {
    await db.$disconnect();
  }
});

async function start(provider, extra = {}, source = origin) {
  return fetch(base + `/auth/oauth/${provider}/start`, {
    method: "POST", redirect: "manual", headers: { origin: source },
    body: new URLSearchParams({ mode: "signup", reserva: "1", servicio: "consulta-1", ...extra }),
  });
}

async function flow(provider, overrides = {}) {
  const response = await start(provider);
  assert.equal(response.status, 303);
  const location = new URL(response.headers.get("location"));
  assert.equal(location.searchParams.get("redirect_uri"), origin + `/api/auth/oauth/${provider}/callback`);
  const state = location.searchParams.get("state");
  consumedStates.push(createHash("sha256").update(state).digest("hex"));
  const code = randomUUID();
  if (provider === "facebook") {
    fixtures.set(code, { appId: "facebook-fixture", subject: testId, email: email("facebook"), ...overrides });
  } else {
    assert.equal(location.searchParams.get("code_challenge_method"), "S256");
    fixtures.set(code, { provider, challenge: location.searchParams.get("code_challenge"), claims: {
      iss: provider === "google" ? "https://accounts.google.com" : `https://login.microsoftonline.com/${tenant}/v2.0`,
      aud: `${provider}-fixture`, sub: testId, name: `Cliente ${provider}`, email: email(provider), email_verified: true,
      tid: tenant, nonce: location.searchParams.get("nonce"), ...overrides,
    } });
  }
  const tokenCookie = response.headers.get("set-cookie");
  assert.match(tokenCookie, /HttpOnly.*SameSite=Lax/i);
  return {
    url: base + `/auth/oauth/${provider}/callback?state=${state}&code=${code}`,
    cookie: tokenCookie.split(";")[0],
  };
}

const finish = ({ url, cookie }) => fetch(url, { redirect: "manual", headers: cookie ? { cookie } : {} });

async function session(response) {
  assert.equal(response.status, 303);
  assert.equal(response.headers.get("location"), "/panel/cliente?reserva=1&servicio=consulta-1");
  const cookie = response.headers.get("set-cookie").split(";")[0];
  const me = await fetch(base + "/auth/me", { headers: { cookie } });
  assert.equal(me.status, 200);
  const profile = await fetch(base + "/auth/profile", { headers: { cookie } });
  assert.equal((await profile.json()).hasLocalPassword, false);
  const password = await fetch(base + "/auth/password", {
    method: "PUT", headers: { cookie, "content-type": "application/json" },
    body: JSON.stringify({ currentPassword: "antigua", newPassword: "nueva-en-prueba" }),
  });
  assert.equal(password.status, 409);
  return me.json();
}

test("Google valida el navegador, consume state una vez y usa la sesión local para continuar la reserva", async () => {
  const discovery = await (await fetch(base + "/auth/oauth/providers")).json();
  assert.deepEqual(discovery, { providers: ["google", "microsoft", "facebook"], origin });
  assert.equal((await start("google", {}, "https://otro.example")).status, 403);
  assert.equal((await start("apple")).status, 404);
  const attempt = await flow("google");
  assert.equal((await finish({ url: attempt.url })).headers.get("location"), "/ingresar?oauth=expired");
  const user = await session(await finish(attempt));
  assert.equal(user.role, "CLIENT");
  assert.equal((await db.user.findUnique({ where: { id: user.id } })).passwordHash, null);
  assert.equal((await finish(attempt)).headers.get("location"), "/ingresar?oauth=expired");
  const repeat = await flow("google", { email: email("different") });
  assert.equal((await session(await finish(repeat))).id, user.id);
  const cancelled = await flow("google");
  const callback = new URL(cancelled.url);
  callback.searchParams.delete("code");
  callback.searchParams.set("error", "access_denied");
  const cancelledResponse = await finish({ ...cancelled, url: callback.href });
  assert.equal(cancelledResponse.headers.get("location"), "/registro?reserva=1&servicio=consulta-1&oauth=cancelled");
  assert.equal(cancelledResponse.headers.get("set-cookie"), null);
  const passwordLogin = await fetch(base + "/auth/login", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: user.email, password: "pethouse-timing-guard" }),
  });
  assert.equal(passwordLogin.status, 401);
});

test("Google rechaza nonce y audiencia inválidos, correo sin verificar y colisión con personal", async () => {
  const result = async (overrides) => finish(await flow("google", { sub: randomUUID(), ...overrides }));
  for (const invalid of [{ nonce: "incorrecto" }, { aud: "app-ajena" }]) {
    const response = await result(invalid);
    assert.match(response.headers.get("location"), /oauth=unavailable$/);
    assert.equal(response.headers.get("set-cookie"), null);
  }
  assert.match((await result({ email_verified: false })).headers.get("location"), /oauth=email$/);
  const staff = await db.user.create({ data: { email: email("staff"), name: "Personal", role: "ADMIN", passwordHash: "test-only" } });
  const response = await result({ email: staff.email });
  assert.match(response.headers.get("location"), /oauth=account$/);
  assert.equal(response.headers.get("set-cookie"), null);
  assert.equal(await db.externalIdentity.count({ where: { userId: staff.id } }), 0);
});

test("Microsoft verifica el emisor de cuentas personales y Facebook comprueba el token de la app", async () => {
  const wrongMicrosoft = await flow("microsoft", { tid: "otro-tenant" });
  assert.match((await finish(wrongMicrosoft)).headers.get("location"), /oauth=unavailable$/);
  const microsoft = await session(await finish(await flow("microsoft")));
  assert.equal(microsoft.role, "CLIENT");
  const wrongFacebook = await flow("facebook", { appId: "otra-app" });
  assert.match((await finish(wrongFacebook)).headers.get("location"), /oauth=unavailable$/);
  const facebook = await session(await finish(await flow("facebook")));
  assert.equal(facebook.role, "CLIENT");
  assert.notEqual(facebook.id, microsoft.id);
});

test("Google importa la foto inicial y respeta que el cliente la quite", async () => {
  const claims = { sub: randomUUID(), email: email("google-photo"), picture: "https://lh3.googleusercontent.com/a/fixture" };
  const signIn = async () => (await finish(await flow("google", claims))).headers.get("set-cookie").split(";")[0];
  const cookie = await signIn();
  const avatar = () => fetch(base + "/auth/profile/photo", { headers: { cookie } });
  assert.equal((await avatar()).status, 200);
  const profile = await (await fetch(base + "/auth/profile", { headers: { cookie } })).json();
  assert.deepEqual(profile.providers, ["google"]);
  assert.ok(profile.photo.updatedAt);
  const removed = await fetch(base + "/auth/profile", { method: "PUT", headers: { cookie, "content-type": "application/json" },
    body: JSON.stringify({ name: profile.name, image: null }),
  });
  assert.equal(removed.status, 200);
  await signIn();
  assert.equal((await avatar()).status, 404);
});

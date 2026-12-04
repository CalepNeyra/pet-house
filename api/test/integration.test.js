import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { app } from "../src/app.js";
import { db } from "../src/db.js";
import { hashPassword } from "../src/security.js";

const key = randomUUID().slice(0, 8);
const password = "PetHouse-integration-test!";
let server;
let base;
let admin;
let vet;
let otherVet;
let vetProfile;
let otherVetProfile;
let client;
let stranger;
let pet;
let foreignPet;
let service;
let slot;
let booking;
let clinicalAppointment;
const cookies = {};

function accountEmail(name) { return "test-" + key + "-" + name + "@pethouse.example"; }
function target(path) { return base + path; }
const halfHour = 1800000;
const future = (hours) => new Date(Math.floor((Date.now() + hours * 3600000) / halfHour) * halfHour);

async function call(path, method = "GET", body, actor, extra = {}) {
  const headers = { ...extra };
  if (actor) headers.cookie = cookies[actor];
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const response = await fetch(target(path), {
    method, headers, body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  return { status: response.status, json: response.status === 204 ? null : await response.json(), headers: response.headers };
}

async function staff(name, role, passwordHash) {
  return db.user.create({
    data: {
      name, email: accountEmail(name), passwordHash, role,
      ...(role === "VET" ? { vet: { create: { specialty: "Consulta general" } } } : {}),
    },
    include: { vet: true },
  });
}

async function signIn(name) {
  const session = await call("/auth/login", "POST", { email: accountEmail(name), password });
  assert.equal(session.status, 200);
  const cookie = session.headers.get("set-cookie");
  assert.match(cookie, /HttpOnly/i);
  assert.match(cookie, /SameSite=Lax/i);
  assert.equal(Object.hasOwn(session.json, "passwordHash"), false);
  cookies[name] = cookie.split(";")[0];
  return session.json;
}

async function register(name) {
  const session = await call("/auth/register", "POST", { name, email: accountEmail(name), password });
  assert.equal(session.status, 201);
  assert.equal(session.json.role, "CLIENT");
  cookies[name] = session.headers.get("set-cookie").split(";")[0];
  return session.json;
}

before(async () => {
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  base = "http://127.0.0.1:" + server.address().port;
  const hash = await hashPassword(password);
  [admin, vet, otherVet] = await Promise.all([staff("admin", "ADMIN", hash), staff("vet", "VET", hash), staff("vettwo", "VET", hash)]);
  vetProfile = vet.vet.id;
  otherVetProfile = otherVet.vet.id;
  await signIn("admin");
  await signIn("vet");
  await signIn("vettwo");
  client = await register("client");
  stranger = await register("stranger");
  pet = (await call("/pets", "POST", { name: "Sol", species: "DOG", birthDate: "2020-10-02" }, "client")).json;
  foreignPet = (await call("/pets", "POST", { name: "Lluvia", species: "CAT" }, "stranger")).json;
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  try {
    const users = await db.user.findMany({ where: { email: { startsWith: "test-" + key + "-" } }, select: { id: true } });
    const userIds = users.map(({ id }) => id);
    await db.vaccination.deleteMany({ where: { record: { appointment: { pet: { ownerId: { in: userIds } } } } } });
    await db.clinicalRecord.deleteMany({ where: { appointment: { pet: { ownerId: { in: userIds } } } } });
    await db.appointment.deleteMany({ where: { pet: { ownerId: { in: userIds } } } });
    await db.slot.deleteMany({ where: { vet: { userId: { in: userIds } } } });
    await db.vetProfile.deleteMany({ where: { userId: { in: userIds } } });
    await db.pet.deleteMany({ where: { ownerId: { in: userIds } } });
    await db.user.deleteMany({ where: { id: { in: userIds } } });
    await db.service.deleteMany({ where: { name: { startsWith: "Prueba " + key } } });
  } finally {
    await db.$disconnect();
  }
});

test("verifica conexión, CORS, cookie, credenciales y privilegios del registro", async () => {
  assert.deepEqual((await call("/health")).json, { status: "ok", database: "connected" });
  assert.equal((await call("/auth/me")).status, 401);
  assert.equal((await call("/auth/me", "GET", undefined, "client")).json.id, client.id);
  assert.equal((await call("/admin/users", "GET", undefined, "client")).status, 403);
  assert.equal((await call("/auth/login", "POST", { email: accountEmail("client"), password: "contraseña incorrecta" })).status, 401);
  assert.equal((await call("/auth/register", "POST", { name: "Inválido", email: accountEmail("bad"), password, role: "ADMIN" })).status, 400);
  const allowed = process.env.FRONTEND_ORIGINS?.split(",")[0] || "http://localhost:3000";
  const same = await call("/services", "GET", undefined, undefined, { origin: allowed });
  assert.equal(same.headers.get("access-control-allow-origin"), allowed);
  assert.equal((await call("/auth/logout", "POST", undefined, "client", { origin: "https://otro.example" })).status, 403);
  const out = await call("/auth/logout", "POST", undefined, "client");
  assert.equal(out.status, 204);
  assert.match(out.headers.get("set-cookie"), /Expires=Thu, 01 Jan 1970/i);
});

test("administra cuentas, servicios, horarios y resúmenes", async () => {
  const users = await call("/admin/users", "GET", undefined, "admin");
  assert.ok(users.json.some((item) => item.id === vet.id && item.vet.id === vetProfile));
  assert.ok(users.json.every((item) => !Object.hasOwn(item, "passwordHash")));
  const created = await call("/admin/users", "POST", { name: "Nuevo veterinario", email: accountEmail("newvet"), password, role: "VET", specialty: "Medicina preventiva" }, "admin");
  assert.equal(created.status, 201);
  assert.equal(created.json.vet.specialty, "Medicina preventiva");
  const edited = await call("/admin/users/" + created.json.id, "PUT", { name: "Veterinario inactivo", active: false, specialty: "Control preventivo" }, "admin");
  assert.equal(edited.status, 200);
  assert.equal(edited.json.active, false);
  assert.equal((await call("/admin/users/" + admin.id, "PUT", { name: "Admin", active: false }, "admin")).status, 409);

  const input = { name: "Prueba " + key, description: "Consulta de integración.", priceCents: 4300, active: false };
  const newService = await call("/admin/services", "POST", input, "admin");
  assert.equal(newService.status, 201);
  service = newService.json;
  assert.equal((await call("/services")).json.some((item) => item.id === service.id), false);
  const published = await call("/admin/services/" + service.id, "PUT", { ...input, active: true }, "admin");
  assert.equal(published.status, 200);
  assert.ok((await call("/services")).json.some((item) => item.id === service.id));

  const startsAt = future(24).toISOString();
  const createdSlot = await call("/admin/slots", "POST", { vetId: vetProfile, startsAt }, "admin");
  assert.equal(createdSlot.status, 201);
  slot = createdSlot.json;
  assert.equal((await call("/admin/slots", "POST", { vetId: vetProfile, startsAt }, "admin")).status, 409);
  const filter = async () => (await call("/slots", "GET", undefined, "client")).json.some((entry) => entry.id === slot.id);
  assert.equal(await filter(), true);
  assert.equal((await call("/admin/slots/" + slot.id, "PUT", { active: false }, "admin")).status, 200);
  assert.equal(await filter(), false);
  assert.equal((await call("/admin/slots/" + slot.id, "PUT", { active: true }, "admin")).status, 200);
  assert.equal(await filter(), true);
  assert.equal((await call("/dashboard", "GET", undefined, "admin")).status, 200);
});

test("aísla mascotas, acepta una sola reserva y vuelve a liberar el turno", async () => {
  assert.ok(pet.id && foreignPet.id);
  assert.deepEqual((await call("/pets", "GET", undefined, "client")).json.map((item) => item.id), [pet.id]);
  assert.equal((await call("/pets/" + foreignPet.id, "PUT", { name: "Otra", species: "CAT" }, "client")).status, 404);
  assert.equal((await call("/pets/" + pet.id, "PUT", { name: "Sol", species: "DOG", birthDate: "2099-01-01" }, "client")).status, 400);
  const details = { petId: pet.id, serviceId: service.id, slotId: slot.id, reason: "Revisión de rutina." };
  assert.equal((await call("/appointments", "POST", { ...details, petId: foreignPet.id }, "client")).status, 404);
  const results = await Promise.all([call("/appointments", "POST", details, "client"), call("/appointments", "POST", details, "client")]);
  assert.deepEqual(results.map((result) => result.status).sort(), [201, 409], JSON.stringify(results.map(({ status, json }) => [status, json])));
  booking = results.find((result) => result.status === 201).json;
  await assert.rejects(db.appointment.create({ data: { ...details } }), { code: "P2002" });
  assert.equal((await call("/admin/slots/" + slot.id, "PUT", { active: false }, "admin")).status, 409);
  assert.equal((await call("/pets/" + pet.id, "DELETE", undefined, "client")).status, 409);
  assert.equal((await call("/appointments/" + booking.id + "/cancel", "POST", undefined, "stranger")).status, 404);
  assert.equal((await call("/appointments/" + booking.id + "/cancel", "POST", undefined, "client")).status, 204);

  const close = await db.slot.create({ data: { vetId: vetProfile, startsAt: future(1) } });
  const soon = await call("/appointments", "POST", { ...details, slotId: close.id }, "client");
  assert.equal(soon.status, 201);
  assert.equal((await call("/appointments/" + soon.json.id + "/cancel", "POST", undefined, "client")).status, 409);
  assert.equal((await call("/appointments/" + soon.json.id + "/cancel", "POST", undefined, "admin")).status, 204);
  const replacement = await call("/appointments", "POST", details, "client");
  assert.equal(replacement.status, 201);
  assert.equal((await call("/appointments/" + replacement.json.id + "/cancel", "POST", undefined, "client")).status, 204);
});

test("verifica autoría veterinaria, publicación selectiva e historial de vacunación", async () => {
  const prior = await db.slot.create({ data: { vetId: vetProfile, startsAt: future(-4) } });
  clinicalAppointment = await db.appointment.create({
    data: { slotId: prior.id, petId: pet.id, serviceId: service.id, reason: "Consulta previa." },
  });
  const uri = "/appointments/" + clinicalAppointment.id;
  const chart = { diagnosis: "Paciente estable.", treatment: "Control domiciliario.", notes: "Información interna.", published: false };
  assert.equal((await call(uri + "/record", "PUT", chart, "client")).status, 403);
  assert.equal((await call(uri + "/record", "PUT", chart, "vettwo")).status, 404);
  assert.equal((await call(uri + "/record", "PUT", chart, "vet")).status, 200);
  assert.equal((await call("/history", "GET", undefined, "client")).json.length, 0);
  assert.equal((await call("/appointments", "GET", undefined, "vet")).json.find((item) => item.id === clinicalAppointment.id).status, "COMPLETED");
  const applied = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const vaccine = { name: "Vacuna de demostración", batch: "FICTICIO", appliedOn: applied };
  assert.equal((await call(uri + "/vaccinations", "POST", vaccine, "vet")).status, 201);
  assert.equal((await call(uri + "/record", "PUT", { ...chart, diagnosis: "Paciente en buen estado.", published: true }, "vet")).status, 200);
  const published = (await call("/history", "GET", undefined, "client")).json[0];
  assert.equal(published.record.diagnosis, "Paciente en buen estado.");
  assert.equal(published.record.vaccinations[0].batch, "FICTICIO");
  assert.equal(Object.hasOwn(published.record, "notes"), false);
  assert.equal((await call("/history", "GET", undefined, "stranger")).json.length, 0);
  assert.equal((await call("/history", "GET", undefined, "vettwo")).json.length, 0);
  assert.equal((await call("/pets", "GET", undefined, "vet")).json[0].owner.name, "client");
  assert.equal((await call("/pets/" + pet.id, "DELETE", undefined, "client")).status, 204);
  assert.equal((await call("/history", "GET", undefined, "client")).json.length, 1);
  assert.equal((await call("/admin/users/" + stranger.id, "PUT", { name: "Cuenta inactiva", active: false }, "admin")).status, 200);
  assert.equal((await call("/auth/me", "GET", undefined, "stranger")).status, 401);
  assert.ok(otherVetProfile);
});

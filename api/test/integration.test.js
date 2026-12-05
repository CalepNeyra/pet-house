import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { app } from "../src/app.js";
import { db } from "../src/db.js";
import { hashPassword } from "../src/security.js";
import sharp from "sharp";
import { limaDay, limaStart } from "../src/scheduling.js";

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

test("autoriza el portal administrativo y sincroniza horarios, duración, asignación y reportes", async () => {
  for (const path of ["/overview", "/appointments", "/pets", "/users", "/services", "/slots", "/reports", "/settings", "/profile"]) {
    assert.equal((await call("/admin" + path)).status, 401);
    for (const actor of ["client", "vet"]) assert.equal((await call("/admin" + path, "GET", undefined, actor)).status, 403);
  }
  const newService = { name: "Prueba " + key + " 60", description: "Consulta con duración administrable.", priceCents: 6800, durationMinutes: 60, active: true };
  assert.equal((await call("/admin/services", "POST", { ...newService, durationMinutes: 20 }, "admin")).status, 400);
  const savedService = await call("/admin/services", "POST", newService, "admin");
  assert.equal(savedService.status, 201);
  const serviceId = savedService.json.id;
  assert.equal((await call("/services/" + serviceId)).json.durationMinutes, 60);

  const day = limaDay(future(96));
  const date = limaStart(day);
  const schedule = { from: day, to: day, start: "09:00", end: "12:00", weekdays: [date.getUTCDay()], mode: "OPEN" };
  const planned = await call("/admin/schedule/batch", "POST", { ...schedule, vetId: vetProfile, breakStart: "10:30", breakEnd: "11:00" }, "admin");
  assert.equal(planned.status, 200);
  assert.equal(planned.json.considered, 6);
  assert.equal((await call("/admin/schedule/batch", "POST", { ...schedule, vetId: otherVetProfile }, "admin")).status, 200);
  const slotsFor = async (actor, id) => (await call("/slots?serviceId=" + serviceId + "&petId=" + id, "GET", undefined, actor)).json;
  const scheduled = (await slotsFor("client", pet.id)).filter((item) => limaDay(new Date(item.startsAt)) === day && item.vet.id === vetProfile);
  assert.deepEqual(scheduled.map((item) => item.startsAt.slice(11, 16)), ["14:00", "14:30", "16:00"]);
  const requested = { petId: pet.id, serviceId, slotId: scheduled[0].id, reason: "Reserva con duración real." };
  assert.equal((await call("/appointments", "POST", { ...requested, expectedDurationMinutes: 30 }, "client")).status, 409);
  const result = await call("/appointments", "POST", { ...requested, expectedDurationMinutes: 60, expectedPriceCents: 6800 }, "client");
  assert.equal(result.status, 201);
  const visitId = result.json.id;
  assert.equal(result.json.durationMinutes, 60);
  assert.equal((await slotsFor("client", pet.id)).some((item) => item.id === scheduled[1].id), false);
  const blocked = await call("/admin/schedule/batch", "POST", { ...schedule, vetId: vetProfile, mode: "BLOCK", start: "09:30", end: "10:00" }, "admin");
  assert.equal(blocked.status, 409);
  const action = "/admin/appointments/" + visitId;
  const alternate = await call(action + "/availability?day=" + day + "&vetId=" + otherVetProfile, "GET", undefined, "admin");
  assert.equal(alternate.status, 200);
  const move = { slotId: alternate.json[0].id };
  assert.equal((await call(action + "/assignment", "PUT", move, "vet")).status, 403);
  assert.equal((await call(action + "/assignment", "PUT", move, "client")).status, 403);
  assert.equal((await call(action + "/assignment", "PUT", move, "admin")).json.slot.vet.id, otherVetProfile);
  const visible = async (actor) => (await call("/appointments", "GET", undefined, actor)).json.find((item) => item.id === visitId);
  assert.equal(await visible("vet"), undefined);
  assert.equal((await visible("vettwo")).id, visitId);
  assert.equal((await visible("client")).slot.vet.id, otherVetProfile);
  const list = await call("/admin/appointments?from=" + day + "&to=" + day + "&status=BOOKED&serviceId=" + serviceId + "&vetId=" + otherVetProfile, "GET", undefined, "admin");
  assert.deepEqual(list.json.items.map(({ id }) => id), [visitId]);
  assert.equal(Object.hasOwn(list.json.items[0], "record"), false);
  assert.equal((await call("/admin/pets?ownerId=" + client.id, "GET", undefined, "admin")).json.items.find(({ id }) => id === pet.id).owner.email, client.email);
  const overview = (await call("/admin/overview", "GET", undefined, "admin")).json;
  assert.ok(overview.vetsActive >= 2 && overview.clients >= 2 && overview.pets >= 2);
  assert.equal((await call("/appointments/" + visitId + "/cancel", "POST", undefined, "admin")).status, 204);
  const report = await call("/admin/reports?from=" + day + "&to=" + day, "GET", undefined, "admin");
  assert.ok(report.json.services.some(({ name, count }) => name === newService.name && count === 1));
  assert.ok(report.json.totals.CANCELLED >= 1);
  assert.equal((await call("/appointments/" + visitId + "/record", "PUT", { diagnosis: "Privado", treatment: "Privado" }, "admin")).status, 403);
  assert.equal((await call("/appointments/" + visitId + "/vaccinations", "POST", {}, "admin")).status, 403);
  assert.equal((await call("/admin/profile", "PUT", { name: "Administración de prueba" }, "admin")).json.id, admin.id);
  assert.equal((await call("/admin/profile/password", "PUT", { currentPassword: "incorrecta", newPassword: password }, "admin")).status, 400);
  assert.equal((await call("/admin/profile/password", "PUT", { currentPassword: password, newPassword: password + "-actualizada" }, "admin")).status, 204);
});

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
  assert.equal((await call("/services/" + service.id)).status, 404);
  const published = await call("/admin/services/" + service.id, "PUT", { ...input, active: true }, "admin");
  assert.equal(published.status, 200);
  const listed = (await call("/services")).json.find((item) => item.id === service.id);
  assert.equal(listed.durationMinutes, 30);
  assert.equal(listed.priceCents, input.priceCents);
  assert.deepEqual((await call("/services/" + service.id)).json, listed);

  const startsAt = future(24).toISOString();
  const createdSlot = await call("/admin/slots", "POST", { vetId: vetProfile, startsAt }, "admin");
  assert.equal(createdSlot.status, 201);
  slot = createdSlot.json;
  assert.equal((await call("/admin/slots", "POST", { vetId: vetProfile, startsAt }, "admin")).status, 409);
  const filter = async () => (await call("/slots", "GET", undefined, "client")).json.some((entry) => entry.id === slot.id);
  assert.equal(await filter(), true);
  assert.equal((await call("/slots", "GET", undefined, "client")).json.find((entry) => entry.id === slot.id).durationMinutes, 30);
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
  assert.equal((await call("/appointments", "POST", details)).status, 401);
  for (const role of ["vet", "admin"]) {
    assert.equal((await call("/appointments", "POST", details, role)).status, 403);
  }
  assert.equal((await call("/appointments", "POST", { ...details, petId: foreignPet.id }, "client")).status, 404);
  try {
    await db.user.update({ where: { id: vet.id }, data: { active: false } });
    assert.equal((await call("/slots", "GET", undefined, "client")).json.some(({ id }) => id === slot.id), false);
    assert.equal((await call("/appointments", "POST", details, "client")).status, 409);
  } finally { await db.user.update({ where: { id: vet.id }, data: { active: true } }); }
  try {
    await db.service.update({ where: { id: service.id }, data: { active: false } });
    assert.equal((await call("/appointments", "POST", details, "client")).status, 404);
  } finally { await db.service.update({ where: { id: service.id }, data: { active: true } }); }
  const changedPrice = await call("/appointments", "POST", { ...details, expectedPriceCents: service.priceCents - 1 }, "client");
  assert.equal(changedPrice.status, 409);
  assert.equal(changedPrice.json.details[0].field, "priceCents");
  assert.equal(await db.appointment.count({ where: { slotId: slot.id } }), 0);
  const wizardPayload = { ...details, expectedPriceCents: service.priceCents };
  const results = await Promise.all([call("/appointments", "POST", wizardPayload, "client"), call("/appointments", "POST", wizardPayload, "client")]);
  assert.deepEqual(results.map((result) => result.status).sort(), [201, 409], JSON.stringify(results.map(({ status, json }) => [status, json])));
  booking = results.find((result) => result.status === 201).json;
  assert.equal(booking.priceCents, service.priceCents);
  assert.equal(booking.durationMinutes, 30);
  assert.ok(booking.id);
  const sameTime = await db.slot.create({ data: { vetId: otherVetProfile, startsAt: new Date(slot.startsAt) } });
  assert.equal((await call("/appointments", "POST", { ...wizardPayload, slotId: sameTime.id }, "client")).status, 409);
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
  assert.equal((await call("/vet/profile")).status, 401);
  for (const actor of ["admin", "client"]) assert.equal((await call("/vet/profile", "GET", undefined, actor)).status, 403);
  assert.equal((await call("/vet/profile", "GET", undefined, "vet")).json.specialty, "Consulta general");
  assert.equal((await call("/pets", "GET", undefined, "vettwo")).json.length, 0);
  const prior = await db.slot.create({ data: { vetId: vetProfile, startsAt: future(-4) } });
  clinicalAppointment = await db.appointment.create({
    data: { slotId: prior.id, petId: pet.id, serviceId: service.id, reason: "Consulta previa." },
  });
  const uri = "/appointments/" + clinicalAppointment.id;
  const chart = { diagnosis: "Paciente estable.", treatment: "Control domiciliario.", instructions: "Revisar las indicaciones de la visita.", notes: "Información interna." };
  assert.equal((await call(uri + "/record", "PUT", chart, "client")).status, 403);
  assert.equal((await call(uri + "/record", "PUT", chart, "vettwo")).status, 404);
  assert.equal((await call(uri + "/record", "PUT", chart, "vet")).status, 200);
  assert.equal((await call("/history", "GET", undefined, "client")).json.length, 0);
  assert.equal((await call("/appointments", "GET", undefined, "vet")).json.find((item) => item.id === clinicalAppointment.id).status, "COMPLETED");
  const applied = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const vaccine = { name: "Vacuna de demostración", batch: "FICTICIO", appliedOn: applied };
  assert.equal((await call(uri + "/vaccinations", "POST", vaccine, "vettwo")).status, 404);
  assert.equal((await call(uri + "/vaccinations", "POST", vaccine, "client")).status, 403);
  assert.equal((await call(uri + "/vaccinations", "POST", vaccine, "vet")).status, 201);
  assert.equal((await call(uri + "/publication", "PUT", { published: true }, "client")).status, 403);
  assert.equal((await call(uri + "/publication", "PUT", { published: true }, "vettwo")).status, 404);
  assert.equal((await call(uri + "/publication", "PUT", {}, "vet")).status, 400);
  assert.equal((await call(uri + "/publication", "PUT", { published: true }, "vet")).json.published, true);
  assert.equal((await call(uri + "/record", "PUT", { ...chart, diagnosis: "Paciente en buen estado." }, "vet")).json.published, true);
  const published = (await call("/history", "GET", undefined, "client")).json[0];
  assert.equal(published.record.diagnosis, "Paciente en buen estado.");
  assert.equal(published.record.instructions, chart.instructions);
  assert.equal(published.record.vaccinations[0].batch, "FICTICIO");
  assert.equal(Object.hasOwn(published.record, "notes"), false);
  assert.equal((await call("/history", "GET", undefined, "stranger")).json.length, 0);
  assert.equal((await call("/history", "GET", undefined, "vettwo")).json.length, 0);
  assert.equal((await call(uri + "/publication", "PUT", { published: false }, "vet")).json.published, false);
  assert.equal((await call("/history", "GET", undefined, "client")).json.length, 0);
  assert.equal((await call(uri + "/publication", "PUT", { published: true }, "vet")).json.published, true);
  assert.equal((await call("/pets", "GET", undefined, "vet")).json[0].owner.name, "client");
  assert.equal((await call("/pets/" + pet.id, "DELETE", undefined, "client")).status, 204);
  assert.equal((await call("/history", "GET", undefined, "client")).json.length, 1);
  assert.equal((await call("/admin/users/" + stranger.id, "PUT", { name: "Cuenta inactiva", active: false }, "admin")).status, 200);
  assert.equal((await call("/auth/me", "GET", undefined, "stranger")).status, 401);
  assert.ok(otherVetProfile);
});

test("conserva la reserva pasada pendiente y protege la ficha y el historial de una mascota archivada", async () => {
  const owner = await register("owner-archive");
  const savedPet = await call("/pets", "POST", { name: "Trufa", species: "DOG", breed: "Mestiza" }, "owner-archive");
  assert.equal(savedPet.status, 201);
  const petId = savedPet.json.id;
  assert.equal(savedPet.json.ownerId, owner.id);
  assert.equal((await call("/pets/" + petId, "PUT", { name: "Trufa adulta", species: "DOG" }, "owner-archive")).status, 200);
  const previous = await db.slot.create({ data: { vetId: vetProfile, startsAt: future(-22) } });
  const prior = await db.appointment.create({ data: { slotId: previous.id, petId, serviceId: service.id, reason: "Pendiente de cierre." } });
  assert.equal((await call("/pets/" + petId, "DELETE", undefined, "client")).status, 404);
  assert.equal((await call("/pets/" + petId, "DELETE", undefined, "owner-archive")).status, 204);
  assert.equal((await call("/appointments", "GET", undefined, "owner-archive")).json.find(({ id }) => id === prior.id).status, "BOOKED");
  assert.equal((await call("/appointments", "GET", undefined, "client")).json.some(({ id }) => id === prior.id), false);
  assert.equal((await call("/pets", "GET", undefined, "owner-archive")).json[0].active, false);
  assert.equal((await call("/history", "GET", undefined, "owner-archive")).json.length, 0);
});

test("protege el perfil de cliente y admite un cambio de contraseña con la clave actual", async () => {
  assert.equal((await call("/auth/profile")).status, 401);
  assert.equal((await call("/auth/profile", "GET", undefined, "vet")).status, 403);
  assert.equal((await call("/auth/password", "PUT", { currentPassword: password, newPassword: "Otra-prueba-segura" }, "admin")).status, 403);
  const profile = await call("/auth/profile", "GET", undefined, "client");
  assert.equal(profile.json.hasLocalPassword, true);
  assert.equal(Object.hasOwn(profile.json, "passwordHash"), false);
  assert.equal((await call("/auth/profile", "PUT", { name: "Nombre", role: "ADMIN" }, "client")).status, 400);
  assert.equal((await call("/auth/profile", "PUT", { name: "Nombre", email: admin.email }, "client")).status, 400);
  const edit = await call("/auth/profile", "PUT", { name: "Cliente actualizado" }, "client");
  assert.equal(edit.json.name, "Cliente actualizado");
  assert.equal(edit.json.role, "CLIENT");
  const newPassword = "PetHouse-current-integration-2!";
  assert.equal((await call("/auth/password", "PUT", { currentPassword: "incorrecta", newPassword }, "client")).status, 400);
  assert.equal((await call("/auth/password", "PUT", { currentPassword: password, newPassword }, "client")).status, 204);
  assert.equal((await call("/auth/login", "POST", { email: client.email, password })).status, 401);
  assert.equal((await call("/auth/login", "POST", { email: client.email, password: newPassword })).status, 200);
});

test("guarda la ficha ampliada y protege las modificaciones de la mascota", async () => {
  const actor = "pet-details";
  await register(actor);
  const details = {
    name: "Nube", species: "OTHER", otherSpecies: "Tortuga", breed: "Desconocida", sex: "FEMALE", approximateAgeMonths: 18,
    weightKg: 0.743, sterilized: false, ownerNotes: "Suele esconderse al llegar.",
  };
  for (const invalid of [
    { birthDate: "2099-01-01" }, { birthDate: "2020-01-01" }, { weightKg: 0 }, { weightKg: .0005 }, { weightKg: 4.1234 },
    { approximateAgeMonths: -1 }, { sex: "desconocido" }, { species: "CAT" }, { ownerId: client.id }, { record: { diagnosis: "No permitido" } },
  ]) assert.equal((await call("/pets", "POST", { ...details, ...invalid }, actor)).status, 400);
  const created = await call("/pets", "POST", details, actor);
  assert.equal(created.status, 201);
  for (const [field, value] of Object.entries(details)) assert.deepEqual(created.json[field], value, field);
  const route = "/pets/" + created.json.id;
  assert.equal((await call(route, "PUT", details, "client")).status, 404);
  const edit = await call(route, "PUT", { name: "Nube", species: "RABBIT", birthDate: "2025-01-02" }, actor);
  assert.equal(edit.status, 200);
  assert.equal(edit.json.otherSpecies, null);
  assert.equal(edit.json.approximateAgeMonths, null);
  assert.equal(edit.json.birthDate.slice(0, 10), "2025-01-02");
  assert.equal(edit.json.ownerNotes, details.ownerNotes);
  const persisted = (await call("/pets", "GET", undefined, actor)).json[0];
  assert.equal(persisted.weightKg, .743);
  assert.equal(persisted.species, "RABBIT");
  for (const species of ["BIRD", "RODENT"]) assert.equal((await call("/pets", "POST", { name: "Otra mascota", species }, actor)).status, 201);
});

test("recibe consultas reales, deduplica y limita envíos, y protege la bandeja administrativa", async () => {
  const email = accountEmail("inquiry");
  const data = { requestId: randomUUID(), name: "Titular de prueba", email, phone: "+51 987 654 321", topic: "APPOINTMENTS", message: "Quisiera consultar el flujo de reserva de citas.", consent: true };
  try {
    for (const invalid of [{ consent: false }, { message: "Corto" }, { name: "x" }, { topic: "INVALID" }]) {
      assert.equal((await call("/contact", "POST", { ...data, ...invalid })).status, 400);
    }
    const otherRequest = { ...data, requestId: randomUUID() };
    const attempts = await Promise.all([call("/contact", "POST", data), call("/contact", "POST", otherRequest)]);
    assert.deepEqual(attempts.map(({ status }) => status).sort(), [200, 201]);
    for (const { json } of attempts) assert.deepEqual(json, { received: true });
    const replay = await call("/contact", "POST", data);
    assert.equal(replay.status, 200);
    const stored = attempts[0].status === 201 ? data : otherRequest;
    assert.equal((await call("/contact", "POST", { ...stored, message: "Se modificó el mensaje." })).status, 409);
    assert.equal((await call("/contact")).status, 404);
    assert.equal((await call("/admin/contacts")).status, 401);
    for (const actor of ["client", "vet"]) assert.equal((await call("/admin/contacts", "GET", undefined, actor)).status, 403);
    const search = (await call(`/admin/contacts?q=${encodeURIComponent(email)}&topic=APPOINTMENTS&status=PENDING`, "GET", undefined, "admin")).json;
    assert.equal(search.total, 1);
    const [item] = search.items;
    const path = "/admin/contacts/" + item.id;
    const detail = (await call(path, "GET", undefined, "admin")).json;
    assert.equal(detail.message, data.message);
    assert.ok(detail.consentAt && detail.receivedAt);
    assert.equal(Object.hasOwn(detail, "fingerprint"), false);
    const update = "/admin/contacts/" + detail.id + "/status";
    assert.equal((await call(update, "PUT", { status: "RESOLVED" }, "vet")).status, 403);
    assert.equal((await call(update, "PUT", { status: "IN_REVIEW" }, "admin")).json.status, "IN_REVIEW");
    assert.equal((await call(update, "PUT", { status: "RESOLVED" }, "admin")).json.status, "RESOLVED");
    let limit;
    for (let index = 0; index < 15; index++) {
      limit = await call("/contact", "POST", data);
      if (limit.status === 429) break;
    }
    assert.equal(limit?.status, 429);
  } finally {
    await db.contactInquiry.deleteMany({ where: { email } });
  }
});

test("normaliza fotos privadas y protege perfil y mascotas de otros clientes", async () => {
  await register("photo-other");
  const picture = (await sharp({ create: { width: 1400, height: 900, channels: 3, background: "#42654e" } }).png().toBuffer()).toString("base64");
  const imageResponse = (path, actor) => fetch(target(path), { headers: actor ? { cookie: cookies[actor] } : {} });
  const profilePath = "/auth/profile";
  const profileImage = profilePath + "/photo";
  const details = { name: "Cliente con foto", phone: "+51 987 654 321", address: "Dirección de prueba", image: picture };
  assert.equal((await imageResponse(profileImage)).status, 401);
  assert.equal((await imageResponse(profileImage, "vet")).status, 403);
  const saved = await call(profilePath, "PUT", details, "client");
  assert.equal(saved.status, 200);
  assert.equal(saved.json.phone, details.phone);
  assert.equal(saved.json.address, details.address);
  assert.ok(saved.json.photo.updatedAt);
  assert.deepEqual(Object.keys(saved.json.photo), ["updatedAt"]);
  const avatar = await imageResponse(profileImage, "client");
  assert.equal(avatar.status, 200);
  assert.match(avatar.headers.get("content-type"), /image\/webp/);
  assert.match(avatar.headers.get("cache-control"), /no-store/);
  const metadata = await sharp(Buffer.from(await avatar.arrayBuffer())).metadata();
  assert.equal(metadata.width, 900);
  assert.equal(metadata.format, "webp");
  assert.equal((await imageResponse(profileImage, "photo-other")).status, 404);
  assert.equal((await call(profilePath, "PUT", { ...details, name: "Sin guardar", image: Buffer.from("texto").toString("base64") }, "client")).status, 400);
  assert.equal((await call(profilePath, "GET", undefined, "client")).json.name, details.name);
  await call(profilePath, "PUT", { name: details.name, image: null }, "client");
  assert.equal((await imageResponse(profileImage, "client")).status, 404);

  const petDetails = { name: "Foto de prueba", species: "CAT", image: picture };
  const created = await call("/pets", "POST", petDetails, "client");
  assert.equal(created.status, 201);
  assert.ok(created.json.photo.updatedAt);
  const petPath = "/pets/" + created.json.id;
  assert.equal((await imageResponse(petPath + "/photo", "client")).status, 200);
  assert.equal((await imageResponse("/admin" + petPath + "/photo", "admin")).status, 200);
  assert.equal((await imageResponse("/admin" + petPath + "/photo", "client")).status, 403);
  const catalog = await call("/admin/pets?species=CAT&active=true", "GET", undefined, "admin");
  assert.ok(catalog.json.items.some(({ id, photo }) => id === created.json.id && photo.updatedAt));
  assert.equal((await imageResponse(petPath + "/photo", "photo-other")).status, 404);
  assert.equal((await imageResponse(petPath + "/photo", "vet")).status, 404);
  assert.equal((await call(petPath, "PUT", { ...petDetails, image: null }, "photo-other")).status, 404);
  assert.equal((await call(petPath, "PUT", { ...petDetails, image: null }, "client")).json.photo, null);
  assert.equal((await imageResponse(petPath + "/photo", "client")).status, 404);

  const adminPhoto = "/admin/users/" + admin.id + "/photo";
  const adminSettings = { name: "Administración actualizada", phone: "+51 987 654 300", image: picture };
  assert.equal((await call("/admin/profile", "PUT", { ...adminSettings, role: "CLIENT" }, "admin")).status, 400);
  assert.equal((await call("/admin/profile", "PUT", { ...adminSettings, email: "nuevo@example.test" }, "admin")).status, 400);
  assert.equal((await call("/admin/profile", "PUT", adminSettings, "client")).status, 403);
  const savedAdmin = await call("/admin/profile", "PUT", adminSettings, "admin");
  assert.equal(savedAdmin.status, 200);
  assert.equal(savedAdmin.json.role, "ADMIN");
  assert.equal(savedAdmin.json.email, admin.email);
  assert.ok(savedAdmin.json.photo.updatedAt);
  const account = (await call("/admin/profile", "GET", undefined, "admin")).json;
  assert.equal(account.phone, adminSettings.phone);
  assert.ok(account.createdAt);
  assert.equal((await imageResponse(adminPhoto, "admin")).status, 200);
  assert.equal((await imageResponse(adminPhoto, "vet")).status, 403);
  await call("/admin/profile", "PUT", { name: adminSettings.name, image: null }, "admin");
  assert.equal((await imageResponse(adminPhoto, "admin")).status, 404);

  const vetPhoto = "/vet/profile/photo";
  assert.equal((await call(vetPhoto, "PUT", { image: picture, specialty: "Ajena" }, "vet")).status, 400);
  assert.equal((await call(vetPhoto, "PUT", { image: picture }, "admin")).status, 403);
  assert.equal((await call(vetPhoto, "PUT", { image: picture }, "client")).status, 403);
  const savedVet = await call(vetPhoto, "PUT", { image: picture }, "vet");
  assert.equal(savedVet.status, 200);
  assert.ok(savedVet.json.photo.updatedAt);
  assert.equal((await imageResponse(vetPhoto, "vet")).status, 200);
  assert.equal((await imageResponse(vetPhoto, "vettwo")).status, 404);
  assert.equal((await call(vetPhoto, "PUT", { image: null }, "vet")).status, 200);
  assert.equal((await imageResponse(vetPhoto, "vet")).status, 404);
});

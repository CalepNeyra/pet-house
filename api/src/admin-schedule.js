import { Router } from "express";
import { z } from "zod";
import { db } from "./db.js";
import { HttpError, parse } from "./errors.js";
import { id } from "./validation.js";
import { appointmentsNear, dayMs, isolation, limaStart, overlaps, step } from "./scheduling.js";

export const schedule = Router();
const time = z.string().regex(/^(?:[01]\d|2[0-3]):(?:00|30)$/, "Selecciona una hora en punto o a la media hora.");
const block = z.strictObject({
  vetId: id, from: z.iso.date(), to: z.iso.date(), start: time, end: z.union([time, z.literal("24:00")]),
  mode: z.enum(["OPEN", "BLOCK"]), weekdays: z.array(z.number().int().min(0).max(6)).min(1).max(7),
  breakStart: time.optional(), breakEnd: time.optional(),
}).refine((rule) => rule.from <= rule.to && rule.start < rule.end, "Revisa las fechas y el intervalo de horas.")
  .refine((rule) => !rule.breakStart && !rule.breakEnd || rule.mode === "OPEN" && rule.breakStart && rule.breakEnd &&
    rule.start <= rule.breakStart && rule.breakStart < rule.breakEnd && rule.breakEnd <= rule.end, "Revisa el intervalo de descanso.");

const offset = (time) => {
  const [hour, minute] = time.split(":").map(Number);
  return (hour * 60 + minute) * 60_000;
};

schedule.post("/schedule/batch", async (req, res) => {
  const rule = parse(block, req.body);
  const from = +limaStart(rule.from);
  const to = +limaStart(rule.to);
  if (to - from > 30 * dayMs) throw new HttpError(400, "El intervalo admite hasta 31 días.");
  const candidate = [];
  const rest = [];
  const weekday = new Set(rule.weekdays);
  const now = Date.now();
  for (let day = from; day <= to; day += dayMs) {
    if (!weekday.has(new Date(day).getUTCDay())) continue;
    for (let tick = offset(rule.start); tick < offset(rule.end); tick += step) {
      if (day + tick <= now) continue;
      const isRest = rule.breakStart && tick >= offset(rule.breakStart) && tick < offset(rule.breakEnd);
      (isRest ? rest : candidate).push(day + tick);
    }
  }
  if (!candidate.length) throw new HttpError(400, "El intervalo debe contener turnos futuros en los días elegidos.");
  const active = rule.mode === "OPEN";
  const blocked = active ? rest : candidate;
  const result = await db.$transaction(async (tx) => {
    const vet = await tx.vetProfile.findUnique({ where: { id: rule.vetId }, select: { user: { select: { active: true } } } });
    if (!vet || (active && !vet.user.active)) throw new HttpError(404, "Veterinario disponible no encontrado.");
    if (blocked.length) {
      const visits = await appointmentsNear(tx, blocked[0], blocked.at(-1) + step);
      if (visits.some((item) => item.slot.vetId === rule.vetId && blocked.some((time) => overlaps(item, time, time + step)))) {
        throw new HttpError(409, "El bloqueo coincide con una cita. Reprograma o cancela la atención primero.");
      }
    }
    const payload = [...candidate.map((time) => ({ vetId: rule.vetId, startsAt: new Date(time), active })),
      ...rest.map((time) => ({ vetId: rule.vetId, startsAt: new Date(time), active: false }))];
    const added = await tx.slot.createMany({ data: payload, skipDuplicates: true });
    const changed = !blocked.length ? { count: 0 } : await tx.slot.updateMany({
      where: { vetId: rule.vetId, active: true, startsAt: { in: blocked.map((time) => new Date(time)) } },
      data: { active: false },
    });
    return { changed: added.count + changed.count, considered: payload.length };
  }, isolation);
  res.json(result);
});

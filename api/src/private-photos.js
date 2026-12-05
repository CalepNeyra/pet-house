import sharp from "sharp";
import { z } from "zod";
import { HttpError } from "./errors.js";

export const photoMaxBytes = 5 * 1024 * 1024;
export const photoJsonLimit = Math.ceil(photoMaxBytes / 3) * 4 + 24 * 1024;
export const photoInput = z.string().min(1).max(Math.ceil(photoMaxBytes / 3) * 4).nullish();
export const photoSummary = { select: { updatedAt: true } };

async function optimize(buffer) {
  if (buffer.length > photoMaxBytes) throw new HttpError(413, "La imagen supera el máximo de 5 MB.");
  try {
    const image = sharp(buffer, { limitInputPixels: 32_000_000, failOn: "warning" });
    const { format, pages } = await image.metadata();
    if (!["jpeg", "png", "webp"].includes(format) || (pages ?? 1) > 1) throw new Error("Formato no admitido");
    return await image.rotate().resize({ width: 900, height: 900, fit: "inside", withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
  } catch {
    throw new HttpError(400, "Selecciona una imagen JPEG, PNG o WebP estática y válida.", [{ field: "image", message: "La imagen no se pudo procesar." }]);
  }
}

export async function preparePhoto(value) {
  if (value == null) return value;
  const buffer = Buffer.from(value, "base64");
  if (buffer.toString("base64") !== value) throw new HttpError(400, "La imagen no tiene una codificación válida.");
  return optimize(buffer);
}

export async function savePhoto(tx, key, content) {
  if (content === undefined) return;
  if (content === null) {
    await tx.privatePhoto.deleteMany({ where: key });
    return;
  }
  await tx.privatePhoto.upsert({ where: key, create: { ...key, content }, update: { content } });
}

export function sendPhoto(res, photo) {
  if (!photo) throw new HttpError(404, "Fotografía no disponible.");
  res.set({ "Content-Type": "image/webp", "Cache-Control": "private, no-store", "Cross-Origin-Resource-Policy": "same-origin" });
  res.send(Buffer.from(photo.content));
}

export async function importGooglePhoto(db, userId, picture, download = fetch) {
  try {
    if (typeof picture !== "string") return;
    const link = new URL(picture);
    if (link.origin !== "https://lh3.googleusercontent.com" || link.username || link.password) return;
    const user = await db.user.findUnique({ where: { id: userId }, select: { role: true, googlePhotoHandled: true } });
    if (user?.role !== "CLIENT" || user.googlePhotoHandled) return;
    const response = await download(link, { redirect: "error", signal: AbortSignal.timeout(1800) });
    if (!response.ok || !response.body || Number(response.headers.get("content-length")) > photoMaxBytes) return;
    const reader = response.body.getReader();
    let size = 0;
    const chunks = [];
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > photoMaxBytes) { await reader.cancel(); return; }
        chunks.push(value);
      }
    } finally { reader.releaseLock(); }
    const content = await optimize(Buffer.concat(chunks, size));
    await db.$transaction(async (tx) => {
      const claim = await tx.user.updateMany({ where: { id: userId, role: "CLIENT", googlePhotoHandled: false }, data: { googlePhotoHandled: true } });
      if (claim.count) await savePhoto(tx, { userId }, content);
    });
  } catch { /* Importación opcional. El inicio de sesión puede continuar. */ }
}

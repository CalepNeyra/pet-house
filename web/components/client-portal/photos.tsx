"use client";

import { ImagePlus, Trash2 } from "lucide-react";
import { useEffect, useId, useState, type ReactNode } from "react";
import type { PhotoRef } from "@/lib/api";

const maxBytes = 5 * 1024 * 1024;

export function photoUrl(path: string, photo?: PhotoRef | null) {
  return photo ? "/api" + path + "?v=" + encodeURIComponent(photo.updatedAt) : undefined;
}

export function PrivatePicture({ src, fallback }: { src?: string; fallback: ReactNode }) {
  const [failed, setFailed] = useState("");
  if (!src || src === failed) return fallback;
  return <img src={src} alt="" decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(src)} />;
}

export async function validPhoto(file: File) {
  if (!file.size || file.size > maxBytes) throw new Error("Selecciona una fotografía de hasta 5 MB.");
  const header = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const jpeg = header[0] === 255 && header[1] === 216 && header[2] === 255;
  const png = [137, 80, 78, 71, 13, 10, 26, 10].every((byte, index) => byte === header[index]);
  const webp = String.fromCharCode(...header.slice(0, 4)) === "RIFF" && String.fromCharCode(...header.slice(8, 12)) === "WEBP";
  if (!jpeg && !png && !webp) throw new Error("Selecciona una imagen JPEG, PNG o WebP válida.");
}

export async function encodedPhoto(selection?: File | null) {
  if (selection == null) return selection;
  await validPhoto(selection);
  let bitmap: ImageBitmap;
  try { bitmap = await createImageBitmap(selection); } catch { throw new Error("No se pudo abrir la fotografía."); }
  try {
    const scale = Math.min(1, 900 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const painter = canvas.getContext("2d");
    if (!painter) throw new Error("No se pudo preparar la fotografía.");
    painter.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const data = canvas.toDataURL("image/webp", .83);
    if (!data.includes(";base64,")) throw new Error("No se pudo comprimir la fotografía.");
    return data.split(",")[1];
  } finally { bitmap.close(); }
}

export function PhotoPicker({ existing, selection, choose, fallback }: {
  existing?: string; selection?: File | null; choose: (value?: File | null) => void; fallback: ReactNode;
}) {
  const id = useId();
  const [preview, setPreview] = useState<string>();
  const [error, setError] = useState("");
  const file = selection instanceof File ? selection : undefined;
  useEffect(() => {
    if (!file) { setPreview(undefined); return; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  const source = selection === null ? undefined : file ? preview : existing;
  return <div className="portal-photo-picker">
    <div className="portal-photo-preview"><PrivatePicture src={source} fallback={fallback} /></div>
    <div className="portal-photo-controls">
      <label htmlFor={id} className="portal-field-label">Fotografía opcional</label>
      <input id={id} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only portal-photo-input"
        aria-describedby={id + "-help"} onChange={async (event) => {
          const picked = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (!picked) return;
          setError("");
          try { await validPhoto(picked); choose(picked); } catch (failure) {
            setError(failure instanceof Error ? failure.message : "No se pudo abrir la imagen.");
          }
        }} />
      <div className="portal-actions">
        <label htmlFor={id} className="button button-outline button-small portal-photo-trigger"><ImagePlus size={16} aria-hidden="true" /> {source ? "Cambiar foto" : "Elegir foto"}</label>
        {(source || selection === null) && <button className="button button-outline button-small" type="button" onClick={() => {
          setError("");
          choose(selection === null ? undefined : existing ? null : undefined);
        }}>{selection === null ? "Conservar foto" : <><Trash2 size={15} aria-hidden="true" /> Quitar foto</>}</button>}
      </div>
      <p id={id + "-help"} className="muted">JPEG, PNG o WebP · Hasta 5 MB. Los cambios se aplican al guardar.</p>
      {error && <p className="portal-field-error" role="alert">{error}</p>}
    </div>
  </div>;
}

import { cookies } from "next/headers";
import { apiBase } from "./express-origin";
import type { User } from "./api";

export async function getServerViewer(): Promise<User | null> {
  const jar = await cookies();
  if (!jar.has("__Host-pethouse") && !jar.has("pethouse_session")) return null;
  const response = await fetch(new URL("auth/me", apiBase()), {
    headers: { cookie: jar.toString() }, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(5000),
  });
  if (response.status === 401) return null;
  if (!response.ok) throw new Error("No se pudo validar la sesión de PetHouse.");
  return response.json();
}

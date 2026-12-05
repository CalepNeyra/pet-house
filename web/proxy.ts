import { NextResponse, type NextRequest } from "next/server";
import { bookingAuthHref, readBookingIntent } from "@/lib/booking-intent";
import { apiBase } from "@/lib/express-origin";
import type { Role } from "@/lib/api";

const sections: Record<string, { role: Role; routes: string[] }> = {
  administracion: { role: "ADMIN", routes: ["citas", "veterinarios", "clientes", "mascotas", "servicios", "horarios", "reportes", "consultas", "configuracion", "perfil"] },
  veterinario: { role: "VET", routes: ["agenda", "pacientes", "consultas", "historial", "vacunacion", "perfil"] },
  cliente: { role: "CLIENT", routes: ["mascotas", "citas", "historial", "vacunas", "perfil"] },
};

function knownSection(portal: string, parts: string[]) {
  const [area, id, action] = parts;
  if (!area) return true;
  if (!sections[portal].routes.includes(area)) return false;
  if (!id) return true;
  if (portal === "veterinario") return parts.length === 2 && ["pacientes", "consultas"].includes(area);
  if (portal !== "cliente") return false;
  if (area === "citas") return parts.length === 2 && id === "reservar";
  return area === "mascotas" && (parts.length === 2 || (parts.length === 3 && id !== "nueva" && action === "editar"));
}

const headers = { "Cache-Control": "private, no-store" };

export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (path === "/acceso-denegado") return NextResponse.next({ status: 403, headers });
  const [, , portal, ...encoded] = path.split("/");
  const rules = sections[portal];
  if (!rules) return NextResponse.next();
  let parts: string[];
  try { parts = encoded.filter(Boolean).map((part) => decodeURIComponent(part)); }
  catch { return NextResponse.rewrite(new URL("/_not-found", request.url), { status: 404, headers }); }
  if (!knownSection(portal, parts)) return NextResponse.rewrite(new URL("/_not-found", request.url), { status: 404, headers });

  function signIn() {
    const query = request.nextUrl.searchParams;
    const intent = portal === "cliente" ? readBookingIntent({
      reserva: query.get("reserva") ?? (parts[0] === "citas" && parts[1] === "reservar" ? "1" : undefined),
      servicio: query.get("servicio") ?? undefined,
    }) : null;
    return NextResponse.redirect(new URL(bookingAuthHref("/ingresar", intent), request.url), { status: 307, headers });
  }
  if (!request.cookies.has("__Host-pethouse") && !request.cookies.has("pethouse_session")) return signIn();
  if (request.headers.get("rsc") === "1") return NextResponse.next();
  try {
    const response = await fetch(new URL("auth/me", apiBase()), {
      headers: { cookie: request.headers.get("cookie") ?? "" }, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(4500),
    });
    if (response.status === 401) return signIn();
    if (response.ok && (await response.json()).role !== rules.role) {
      return NextResponse.rewrite(new URL("/acceso-denegado", request.url), { status: 403, headers });
    }
  } catch { /* El portal maneja los errores de conexión en su límite de error. */ }
  return NextResponse.next();
}

export const config = { matcher: ["/panel/cliente/:path*", "/panel/veterinario/:path*", "/panel/administracion/:path*", "/acceso-denegado"] };

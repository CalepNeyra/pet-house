import { apiBase } from "@/lib/express-origin";

const requestHeaders = ["content-type", "cookie", "origin", "sec-fetch-site", "access-control-request-method", "access-control-request-headers"];
const responseHeaders = ["content-type", "retry-after", "ratelimit", "ratelimit-policy", "allow", "cross-origin-resource-policy"];
const maxBodyBytes = 24 * 1024;
const oauthHosts: Record<string, string> = {
  google: "https://accounts.google.com",
  microsoft: "https://login.microsoftonline.com",
  facebook: "https://www.facebook.com",
};

function oauthRedirect(path: string[], location: string) {
  if (/^\/(?:ingresar|registro|panel\/cliente)(?:\?[A-Za-z0-9%&+=.*_-]*)?$/.test(location)) return true;
  if (path[3] !== "start") return false;
  const target = new URL(location);
  if (target.origin !== oauthHosts[path[2]] || target.username || target.password || target.hash) return false;
  return path[2] === "google" ? target.pathname === "/o/oauth2/v2/auth" : path[2] === "microsoft"
    ? target.pathname === "/consumers/oauth2/v2.0/authorize" : /^\/v\d+\.0\/dialog\/oauth$/.test(target.pathname);
}

function failure(status: number, error: string) {
  return Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
}

async function readBody(stream: ReadableStream<Uint8Array>, limit: number) {
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;

  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        await reader.cancel().catch(() => {});
        return null;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const body = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body.buffer;
}

async function forward(request: Request, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  if (!path.length || path.some((segment) => !segment || segment === "." || segment === "..")) {
    return failure(404, "Ruta no encontrada.");
  }

  try {
    const oauth = path.length === 4 && path[0] === "auth" && path[1] === "oauth" && Object.hasOwn(oauthHosts, path[2]) &&
      ((path[3] === "start" && request.method === "POST") || (path[3] === "callback" && request.method === "GET"));
    const address = new URL("./" + path.map(encodeURIComponent).join("/"), apiBase());
    address.search = new URL(request.url).search;
    const headers = new Headers();
    for (const name of requestHeaders) {
      const value = request.headers.get(name);
      if (value !== null) headers.set(name, value);
    }

    const photoRoute = (request.method === "PUT" && path.length === 2 && (path[0] === "pets" || (["auth", "admin"].includes(path[0]) && path[1] === "profile"))) ||
      (request.method === "PUT" && path.join("/") === "vet/profile/photo") ||
      (request.method === "POST" && path.length === 1 && path[0] === "pets");
    const photoLimit = Math.ceil((5 * 1024 * 1024) / 3) * 4 + maxBodyBytes;
    const body = request.body ? await readBody(request.body, photoRoute ? photoLimit : maxBodyBytes) : undefined;
    if (body === null) return failure(413, "La solicitud excede el tamaño permitido.");

    const upstream = await fetch(address, {
      method: request.method,
      headers,
      body,
      cache: "no-store",
      redirect: oauth ? "manual" : "error",
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(20_000)]),
    });

    const outgoing = new Headers({ "Cache-Control": "no-store" });
    if (oauth && upstream.status === 303) {
      const location = upstream.headers.get("location");
      if (!location || !oauthRedirect(path, location)) return failure(502, "No se pudo continuar con la autenticación.");
      outgoing.set("Location", location);
      outgoing.set("Referrer-Policy", "no-referrer");
    }
    for (const name of responseHeaders) {
      const value = upstream.headers.get(name);
      if (value !== null) outgoing.set(name, value);
    }
    for (const cookie of upstream.headers.getSetCookie()) outgoing.append("Set-Cookie", cookie);
    return new Response(upstream.body, { status: upstream.status, headers: outgoing });
  } catch {
    return failure(502, "No pudimos conectar con el servicio de Pet House.");
  }
}

export { forward as GET, forward as HEAD, forward as POST, forward as PUT, forward as DELETE, forward as OPTIONS };

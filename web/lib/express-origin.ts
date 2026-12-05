export function apiBase() {
  const address = process.env.PET_HOUSE_API_URL || process.env.API_ORIGIN ||
    (process.env.VERCEL === "1" ? undefined : "http://127.0.0.1:4000");
  if (!address) throw new Error("Falta el enlace con Express.");
  const url = new URL(address);
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
    throw new Error("URL de Express inválida.");
  }
  if (!url.pathname.endsWith("/")) url.pathname += "/";
  return url;
}

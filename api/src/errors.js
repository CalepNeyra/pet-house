export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export function parse(schema, payload) {
  const parsed = schema.safeParse(payload);
  if (!parsed.success) {
    throw new HttpError(400, parsed.error.issues[0]?.message || "Datos inválidos.", parsed.error.issues.map(({ path, message }) => ({
      field: path.join("."),
      message,
    })));
  }
  return parsed.data;
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error instanceof HttpError) return res.status(error.status).json({ error: error.message, details: error.details });
  if (error.type === "entity.parse.failed") return res.status(400).json({ error: "El cuerpo JSON no es válido." });
  if (error.type === "entity.too.large") return res.status(413).json({ error: "La solicitud excede el tamaño permitido." });
  if (["P2002", "P2003", "P2034"].includes(error.code)) {
    return res.status(409).json({ error: "La operación entra en conflicto con otro registro o cambio. Actualiza e intenta de nuevo." });
  }
  if (error.code === "P2025") return res.status(404).json({ error: "Registro no encontrado." });
  console.error("Error interno de Pet House", { name: error.name, code: error.code });
  return res.status(500).json({ error: "Ocurrió un error interno." });
}

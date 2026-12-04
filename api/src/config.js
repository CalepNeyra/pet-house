import "dotenv/config";
import { z } from "zod";

const env = z.object({
  DATABASE_URL: z.url(),
  JWT_SECRET: z.string().min(32),
  FRONTEND_ORIGINS: z.string().default("http://localhost:3000"),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  TRUST_PROXY: z.coerce.number().int().min(0).max(3).default(0),
}).parse(process.env);

const origins = new Set(env.FRONTEND_ORIGINS.split(",").map((value) => {
  const origin = new URL(value.trim());
  if (!["http:", "https:"].includes(origin.protocol) || origin.origin !== value.trim()) {
    throw new Error("FRONTEND_ORIGINS debe contener orígenes exactos, sin barra final.");
  }
  return origin.origin;
}));

export const config = {
  ...env,
  origins,
  production: env.NODE_ENV === "production",
};

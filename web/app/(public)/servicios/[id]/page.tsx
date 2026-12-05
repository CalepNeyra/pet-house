import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ServiceDetail } from "@/components/catalog";
import type { PublicService } from "@/lib/api";
import { apiBase } from "@/lib/express-origin";
import "../services.css";

export const metadata: Metadata = { title: "Detalle del servicio" };

export default async function ServicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!id.trim() || id.length > 64 || id === "." || id === "..") notFound();
  const response = await fetch(new URL("services/" + encodeURIComponent(id), apiBase()), {
    cache: "no-store", redirect: "error", signal: AbortSignal.timeout(5000),
  });
  if (response.status === 404 || response.status === 400) notFound();
  if (!response.ok) throw new Error("No se pudo consultar el servicio.");
  const service: PublicService = await response.json();
  return <main className="public-main services-public" id="contenido"><ServiceDetail service={service} /></main>;
}

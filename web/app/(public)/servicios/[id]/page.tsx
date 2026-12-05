import type { Metadata } from "next";
import { ServiceDetail } from "@/components/catalog";
import "../services.css";

export const metadata: Metadata = { title: "Detalle del servicio" };

export default async function ServicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <main className="public-main services-public" id="contenido"><ServiceDetail key={id} id={id} /></main>;
}

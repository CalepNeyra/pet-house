import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { rolePath } from "@/lib/api";
import { getServerViewer } from "@/lib/server-session";
import { VetPortal } from "@/components/vet-portal/shell";
import "../cliente/portal.css";
import "../cliente/fields.css";
import "./vet.css";

export const metadata = { title: "Portal veterinario" };

export default async function Layout({ children }: { children: ReactNode }) {
  let viewer: Awaited<ReturnType<typeof getServerViewer>>;
  try { viewer = await getServerViewer(); } catch {
    return <main id="contenido" className="panel-pending"><p className="feedback error" role="alert">No pudimos comprobar tu sesión. Intenta abrir el portal nuevamente.</p><a href="/panel/veterinario" className="button button-outline">Reintentar</a></main>;
  }
  if (!viewer) redirect("/ingresar");
  if (viewer.role !== "VET") redirect("/panel/" + rolePath[viewer.role]);
  return <VetPortal viewer={viewer}>{children}</VetPortal>;
}

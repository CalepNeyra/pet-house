import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { AdminPortal } from "@/components/admin-portal/shell";
import { rolePath } from "@/lib/api";
import { getServerViewer } from "@/lib/server-session";
import "../cliente/portal.css";
import "../cliente/fields.css";
import "./admin.css";

export const metadata = { title: "Portal administrativo" };

export default async function Layout({ children }: { children: ReactNode }) {
  let viewer: Awaited<ReturnType<typeof getServerViewer>>;
  try { viewer = await getServerViewer(); } catch {
    return <main id="contenido" className="panel-pending"><p className="feedback error" role="alert">No pudimos verificar tu sesión.</p><a className="button button-outline" href="/panel/administracion">Reintentar</a></main>;
  }
  if (!viewer) redirect("/ingresar");
  if (viewer.role !== "ADMIN") redirect("/panel/" + rolePath[viewer.role]);
  return <AdminPortal initialViewer={viewer}>{children}</AdminPortal>;
}

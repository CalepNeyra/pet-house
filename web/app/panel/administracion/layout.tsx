import type { ReactNode } from "react";
import { AdminPortal } from "@/components/admin-portal/shell";
import { requirePortalRole } from "@/lib/server-session";
import "../cliente/portal.css";
import "../cliente/fields.css";
import "../workspace.css";
import "../profile.css";
import "./admin.css";

export const metadata = { title: "Portal administrativo" };

export default async function Layout({ children }: { children: ReactNode }) {
  const viewer = await requirePortalRole("ADMIN");
  return <AdminPortal initialViewer={viewer}>{children}</AdminPortal>;
}

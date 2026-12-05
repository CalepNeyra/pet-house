import type { ReactNode } from "react";
import { requirePortalRole } from "@/lib/server-session";
import { VetPortal } from "@/components/vet-portal/shell";
import "../cliente/portal.css";
import "../cliente/fields.css";
import "../workspace.css";
import "../profile.css";
import "./vet.css";

export const metadata = { title: "Portal veterinario" };

export default async function Layout({ children }: { children: ReactNode }) {
  const viewer = await requirePortalRole("VET");
  return <VetPortal viewer={viewer}>{children}</VetPortal>;
}

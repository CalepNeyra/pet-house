import type { ReactNode } from "react";
import { ClientPortal } from "@/components/client-portal/shell";
import "./portal.css";
import "./fields.css";
import "./booking.css";
import "../profile.css";

export const metadata = { title: "Mi espacio" };

export default function Layout({ children }: { children: ReactNode }) {
  return <ClientPortal>{children}</ClientPortal>;
}

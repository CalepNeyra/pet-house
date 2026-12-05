import type { Metadata } from "next";
import { ErrorScreen } from "@/components/error-screen";

export const metadata: Metadata = { title: "Acceso denegado", robots: { index: false, follow: false } };

export default function AccessDenied() {
  return <ErrorScreen code={403} />;
}

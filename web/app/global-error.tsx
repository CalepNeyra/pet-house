"use client";

import { ErrorScreen } from "@/components/error-screen";
import "./globals.css";
import "./error-page.css";

export default function GlobalError() {
  return <html lang="es-PE"><body><ErrorScreen code={500} retry={() => window.location.reload()} /></body></html>;
}

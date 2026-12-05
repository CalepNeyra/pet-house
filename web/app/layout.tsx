import type { Metadata } from "next";
import "./globals.css";
import "./error-page.css";

export const metadata: Metadata = {
  title: { default: "Pet House | Clínica veterinaria", template: "%s | Pet House" },
  description: "Agenda una consulta veterinaria y mantén en un solo lugar el cuidado de tu mascota.",
};

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-PE">
      <body>
        <a className="skip-link" href="#contenido">Saltar al contenido</a>
        {children}
      </body>
    </html>
  );
}

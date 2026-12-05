import { ArrowLeft } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Brand } from "@/components/brand";
import "./auth.css";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="auth-layout">
      <aside className="auth-story" aria-labelledby="auth-story-title">
        <div className="auth-story-inner">
          <div className="auth-story-brand"><Brand /></div>
          <picture className="auth-story-photo">
            <source media="(max-width: 767px)" srcSet="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" />
            <Image
              src="/fotos/mascotas-portal.webp"
              alt="Un perro y un gato descansan juntos en un sofá"
              fill
              sizes="(min-width: 1440px) 600px, 43vw"
            />
          </picture>
          <div className="auth-story-copy">
            <h2 id="auth-story-title">Su bienestar comienza contigo</h2>
            <p>Reserva sus próximas citas, organiza el cuidado de tus mascotas y consulta las vacunas que comparte su veterinario.</p>
          </div>
        </div>
      </aside>
      <main id="contenido" className="auth-side">
        <header className="auth-topbar">
          <div className="auth-mobile-brand"><Brand /></div>
          <Link href="/" className="auth-back"><ArrowLeft size={18} aria-hidden="true" /> Volver al inicio</Link>
        </header>
        {children}
      </main>
    </div>
  );
}

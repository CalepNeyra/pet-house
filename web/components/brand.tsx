import { PawPrint } from "lucide-react";
import Link from "next/link";

export function Brand({ footer = false }: { footer?: boolean }) {
  return (
    <Link href="/" className={footer ? "brand footer-brand" : "brand"} aria-label="Pet House, inicio">
      <span className="brand-mark"><PawPrint aria-hidden="true" size={22} strokeWidth={2.25} /></span>
      <span>Pet <span>House</span></span>
    </Link>
  );
}

export function PublicHeader() {
  return (
    <header className="public-header">
      <div className="site-width header-inner">
        <Brand />
        <nav className="public-nav" aria-label="Navegación principal">
          <Link href="/">Inicio</Link>
          <Link href="/#servicios">Servicios</Link>
          <Link href="/#como-funciona">Cómo funciona</Link>
        </nav>
        <div className="header-actions">
          <Link href="/ingresar" className="button button-text">Iniciar sesión</Link>
          <Link href="/registro" className="button button-primary header-register">Crear cuenta</Link>
        </div>
      </div>
    </header>
  );
}

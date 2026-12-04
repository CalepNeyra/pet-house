import Image from "next/image";
import Link from "next/link";

export function Brand({ footer = false }: { footer?: boolean }) {
  return (
    <Link href="/" className="brand" aria-label="Pet House, inicio">
      <Image
        src="/logo-pet-house.png"
        alt=""
        width={2172}
        height={724}
        sizes="(max-width: 760px) 146px, 176px"
        loading={footer ? "lazy" : "eager"}
        className="brand-logo"
      />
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

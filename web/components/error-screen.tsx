"use client";

import { ArrowLeft, ArrowRight, Home, LockKeyhole, RotateCw, Stethoscope } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Brand } from "./brand";

const messages = {
  404: { label: "Página no encontrada", title: "¡Ups! Parece que perdimos el rastro", description: "No encontramos la página que buscas. Puedes volver al inicio o seguir por donde venías." },
  403: { label: "Acceso denegado", title: "Esta sección requiere otro permiso", description: "Tu cuenta no tiene acceso a esta página. Puedes regresar a la página anterior o abrir el portal de tu cuenta." },
  500: { label: "Error inesperado", title: "Algo salió mal", description: "No pudimos cargar esta página. Intenta de nuevo en unos momentos." },
};

export function ErrorScreen({ code, retry, embedded = false }: { code: keyof typeof messages; retry?: () => void; embedded?: boolean }) {
  const { label, title, description } = messages[code];
  const Frame = embedded ? "section" : "main";
  const Icon = code === 403 ? LockKeyhole : Stethoscope;

  return <div className={embedded ? "error-page error-page-embedded" : "error-page"}>
    {!embedded && <header className="error-header"><div className="site-width"><Brand /></div></header>}
    <Frame id={embedded ? undefined : "contenido"} className="site-width error-layout" aria-labelledby="error-page-title">
      <div className="error-copy">
        <p className="error-kicker"><strong>{code}</strong><span>{label}</span></p>
        <h1 id="error-page-title">{title}</h1>
        <p className="error-description">{description}</p>
        <div className="error-actions">
          {code === 403 ? <Link href="/panel" className="button button-primary">Ir a mi portal <ArrowRight size={18} aria-hidden="true" /></Link>
            : retry ? <button type="button" onClick={retry} className="button button-primary"><RotateCw size={18} aria-hidden="true" /> Reintentar</button>
            : <Link href="/" className="button button-primary"><Home size={18} aria-hidden="true" /> Volver al inicio</Link>}
          {code === 404 || code === 403 ? <button type="button" className="button button-outline" onClick={() => {
            if (window.history.length > 1) window.history.back();
            else window.location.assign("/");
          }}><ArrowLeft size={18} aria-hidden="true" /> Regresar a la página anterior</button>
            : <Link href="/" className="button button-outline"><Home size={18} aria-hidden="true" /> Volver al inicio</Link>}
        </div>
      </div>
      {code === 404 ? <div className="error-photo"><Image src="/errores/perrito-404.png" alt="Cachorro dorado mirando a través de una lupa" width={554} height={554} sizes="(min-width: 1000px) 520px, (min-width: 721px) 44vw, (min-width: 480px) 420px, 88vw" /></div>
        : <div className="error-symbol" aria-hidden="true"><Icon size={82} strokeWidth={1.35} /></div>}
    </Frame>
  </div>;
}

import Image from "next/image";
import Link from "next/link";
import { CalendarDays, ClipboardPlus, Clock3, HeartPulse, PawPrint, ShieldCheck, Stethoscope } from "lucide-react";
import { Brand, PublicHeader } from "@/components/brand";
import { Catalog } from "@/components/catalog";

export default function Home() {
  return (
    <>
      <PublicHeader />
      <main id="contenido">
        <section className="hero" aria-labelledby="hero-title">
          <div className="site-width hero-grid">
            <div className="hero-copy">
              <p className="eyebrow"><PawPrint size={15} aria-hidden="true" /> Clínica veterinaria</p>
              <h1 id="hero-title">Cuidamos a quienes <em>más quieres.</em></h1>
              <p>Agenda consultas, organiza sus vacunas y consulta su historial clínico desde un solo lugar.</p>
              <div className="hero-actions">
                <Link href="/ingresar" className="button button-primary"><CalendarDays size={19} aria-hidden="true" /> Agendar una cita</Link>
                <Link href="#servicios" className="button button-outline">Ver servicios</Link>
              </div>
            </div>
            <div className="hero-visual">
              <Image src="/portada.webp" fill priority sizes="(max-width: 760px) 100vw, 54vw" alt="Una veterinaria acompaña a un golden retriever durante su consulta" />
              <div className="hero-caption">
                <span className="caption-icon"><HeartPulse size={21} aria-hidden="true" /></span>
                <div><strong>Atención veterinaria</strong><span>Para cada etapa de su vida</span></div>
              </div>
            </div>
          </div>
        </section>
        <section aria-label="Ventajas de la plataforma" className="benefits">
          <div className="site-width benefit-grid">
            <div><CalendarDays aria-hidden="true" /><span><strong>Reservas en línea</strong><small>Elige el turno que mejor te convenga</small></span></div>
            <div><ClipboardPlus aria-hidden="true" /><span><strong>Historial en un solo lugar</strong><small>Revisa consultas y vacunas publicadas</small></span></div>
            <div><ShieldCheck aria-hidden="true" /><span><strong>Información privada</strong><small>Acceso según tu cuenta y tu rol</small></span></div>
          </div>
        </section>
        <section className="site-width public-section" id="servicios" aria-labelledby="services-title">
          <div className="section-heading">
            <p className="section-label">Servicios veterinarios</p>
            <h2 id="services-title">¿Qué necesita tu mascota?</h2>
            <p>Encuentra el tipo de atención adecuado y reserva un turno disponible.</p>
          </div>
          <Catalog />
        </section>
        <section className="how-section" id="como-funciona" aria-labelledby="steps-title">
          <div className="site-width">
            <div className="section-heading">
              <h2 id="steps-title">Tu próxima cita, en tres pasos</h2>
            </div>
            <div className="service-grid">
              <article><PawPrint aria-hidden="true" /><h3>Registra a tu mascota</h3><p>Crea tu cuenta y añade a tus compañeros.</p></article>
              <article><Clock3 aria-hidden="true" /><h3>Elige un turno</h3><p>Selecciona el servicio y un horario disponible.</p></article>
              <article><Stethoscope aria-hidden="true" /><h3>Consulta su historial</h3><p>Revisa lo que tu veterinario publique después de la visita.</p></article>
            </div>
          </div>
        </section>
      </main>
      <footer className="public-footer"><div className="site-width footer-inner"><Brand footer /><p>Proyecto académico · Laboratorio 16 · TECSUP</p></div></footer>
    </>
  );
}

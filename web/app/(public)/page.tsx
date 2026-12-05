import Image from "next/image";
import Link from "next/link";
import { CalendarDays, ClipboardPlus, ShieldCheck } from "lucide-react";
import { Catalog } from "@/components/catalog";
import { BookingButton } from "@/components/booking-auth-modal";
import { BookingBanner } from "@/components/public-sections";

const benefits = [
  { icon: CalendarDays, title: "Reserva en línea", text: "Consulta los horarios y elige un turno." },
  { icon: ClipboardPlus, title: "Seguimiento clínico", text: "Revisa consultas y vacunas publicadas." },
  { icon: ShieldCheck, title: "Portal del cliente", text: "Accede al historial desde tu cuenta." },
];

const steps = [
  { title: "Registra a tu mascota", text: "Crea tu cuenta y agrega el perfil de tu mascota en el portal." },
  { title: "Reserva su consulta", text: "Elige un servicio, un veterinario y un horario disponible." },
  { title: "Consulta su historial", text: "Después de la visita, revisa la información que el veterinario publique en tu cuenta." },
];

export default function Home() {
  return (
    <main className="public-main" id="contenido">
      <section className="hero" id="inicio" aria-labelledby="hero-title">
        <div className="site-width hero-grid">
          <div className="hero-copy">
            <p className="section-label hero-label">Clínica veterinaria</p>
            <h1 id="hero-title">Su salud, <em>en buenas manos.</em></h1>
            <p className="hero-intro">Agenda su consulta y lleva el seguimiento de sus vacunas e historial en el portal de Pet House.</p>
            <div className="hero-actions">
              <BookingButton className="button button-primary">
                <CalendarDays size={19} aria-hidden="true" /> Reservar una cita
              </BookingButton>
              <Link href="/servicios" className="button button-outline">Ver servicios</Link>
            </div>
          </div>
          <div className="hero-visual">
            <Image
              src="/portada.webp"
              fill
              preload
              sizes="(min-width: 1280px) 630px, (min-width: 900px) 54vw, (min-width: 640px) calc(100vw - 64px), calc(100vw - 32px)"
              alt="Una veterinaria acompaña a un golden retriever durante su consulta"
            />
          </div>
        </div>
      </section>

      <section className="benefits" aria-label="Ventajas del portal">
        <ul className="site-width benefit-list" role="list">
          {benefits.map(({ icon: Icon, title, text }, index) => (
            <li key={title} data-reveal data-reveal-order={index}>
              <Icon size={24} aria-hidden="true" />
              <div><strong>{title}</strong><span>{text}</span></div>
            </li>
          ))}
        </ul>
      </section>

      <section className="site-width home-intro" id="sobre-pethouse" aria-labelledby="intro-title" data-reveal>
        <div>
          <h2 id="intro-title">Cuidado que continúa después de la consulta</h2>
          <p>Pet House reúne la atención veterinaria y un portal donde puedes organizar las citas de tu mascota y volver a consultar la información que su veterinario comparta contigo.</p>
          <Link className="public-text-link" href="/nosotros">Conoce PetHouse</Link>
        </div>
        <div className="about-photo">
          <Image
            src="/fotos/seguimiento-en-casa.webp"
            alt="Una mujer mira su teléfono mientras su perro descansa junto a ella"
            fill
            sizes="(min-width: 1280px) 600px, (min-width: 740px) 50vw, calc(100vw - 32px)"
          />
        </div>
      </section>

      <section className="featured-section" id="servicios" aria-labelledby="featured-title">
        <div className="site-width home-section">
          <div className="home-heading heading-with-action" data-reveal>
            <div>
              <h2 id="featured-title">Servicios destacados</h2>
              <p>Encuentra la atención que necesita tu mascota.</p>
            </div>
            <Link href="/servicios" className="button button-outline">Ver todos los servicios</Link>
          </div>
          <Catalog featured />
        </div>
      </section>

      <section className="site-width home-section steps-section" id="como-funciona" aria-labelledby="steps-title">
        <div className="home-heading" data-reveal>
          <h2 id="steps-title">Cómo funciona</h2>
        </div>
        <ol className="steps-list" role="list">
          {steps.map(({ title, text }, index) => (
            <li key={title} data-reveal data-reveal-order={index}>
              <span className="step-number" aria-hidden="true">{index + 1}</span>
              <div><h3>{title}</h3><p>{text}</p></div>
            </li>
          ))}
        </ol>
      </section>
      <BookingBanner />
    </main>
  );
}

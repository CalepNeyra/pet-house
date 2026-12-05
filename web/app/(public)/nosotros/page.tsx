import type { Metadata } from "next";
import { ArrowDown, ClipboardList, Compass, HeartHandshake, HeartPulse, MessageCircleHeart, Route, ShieldCheck, Target } from "lucide-react";
import Image from "next/image";
import { BookingBanner } from "@/components/public-sections";
import "./about.css";

export const metadata: Metadata = { title: "Nosotros" };

const purpose = [
  { title: "Misión", icon: Target, text: "Ofrecer una atención veterinaria cercana y clara para que cada familia pueda participar en el cuidado de su mascota." },
  { title: "Visión", icon: Compass, text: "Dar a la prevención y al seguimiento un lugar en cada etapa de la vida de las mascotas." },
];

const approach = [
  { title: "Atención cercana", icon: HeartHandshake, text: "Escuchamos a la familia y tenemos en cuenta las necesidades de cada mascota." },
  { title: "Prevención", icon: ShieldCheck, text: "La consulta ayuda a conversar sobre los cuidados y controles que corresponden a cada etapa." },
  { title: "Seguimiento", icon: ClipboardList, text: "Puedes volver a consultar en tu portal las indicaciones y los registros que comparte el veterinario." },
];

const values = [
  { title: "Bienestar animal", icon: HeartPulse, text: "Cuidamos a cada mascota con respeto y atención a sus necesidades." },
  { title: "Comunicación clara", icon: MessageCircleHeart, text: "Explicamos lo que observamos durante la consulta y los cuidados que siguen." },
  { title: "Continuidad", icon: Route, text: "El historial y las vacunas registradas ayudan a retomar el cuidado en la siguiente visita." },
];

export default function AboutPage() {
  return (
    <main className="public-main institutional-page" id="contenido">
      <section className="institutional-hero" aria-labelledby="about-title">
        <div className="site-width institutional-split">
          <div className="institutional-hero-copy">
            <p className="section-label">Conoce PetHouse</p>
            <h1 id="about-title" className="public-heading-title">Cuidamos a tu mascota <em>en cada etapa.</em></h1>
            <p>Empezamos por escuchar a su familia. Después de la consulta, puedes organizar sus citas y revisar los registros que el veterinario comparte en tu portal.</p>
            <a className="public-text-link institutional-jump" href="#filosofia">Cómo cuidamos <ArrowDown size={16} aria-hidden="true" /></a>
          </div>
          <div className="institutional-photo institutional-hero-photo public-feature-photo">
            <Image
              src="/sobre-pethouse.webp"
              fill
              preload
              sizes="(min-width: 1280px) 600px, (min-width: 760px) 50vw, (min-width: 640px) calc(100vw - 64px), calc(100vw - 32px)"
              alt="Una veterinaria conversa con la tutora de un perro durante una consulta"
            />
          </div>
        </div>
      </section>

      <section className="site-width institutional-section" id="proposito" aria-labelledby="purpose-title">
        <header className="institutional-heading" data-reveal><h2 id="purpose-title">Lo que nos guía</h2></header>
        <div className="institutional-purpose">
          {purpose.map(({ title, icon: Icon, text }, index) => (
            <article key={title} data-reveal data-reveal-order={index}>
              <span className="institutional-icon"><Icon size={24} aria-hidden="true" /></span>
              <div><h3>{title}</h3><p>{text}</p></div>
            </article>
          ))}
        </div>
      </section>

      <section className="institutional-care" id="filosofia" aria-labelledby="care-title">
        <div className="site-width institutional-section institutional-split institutional-care-grid">
          <div className="institutional-care-copy">
            <header className="institutional-heading" data-reveal><h2 id="care-title">Nuestra filosofía de atención</h2></header>
            <ul className="institutional-approach" role="list">
              {approach.map(({ title, icon: Icon, text }, index) => (
                <li key={title} data-reveal data-reveal-order={index}>
                  <Icon size={22} aria-hidden="true" /><div><h3>{title}</h3><p>{text}</p></div>
                </li>
              ))}
            </ul>
          </div>
          <div className="institutional-photo institutional-care-photo" data-reveal>
            <Image
              src="/fotos/cuidado-preventivo.webp"
              fill
              sizes="(min-width: 1280px) 560px, (min-width: 760px) 47vw, (min-width: 640px) calc(100vw - 64px), calc(100vw - 32px)"
              alt="Una veterinaria revisa la oreja de un perro durante una consulta"
            />
          </div>
        </div>
      </section>

      <section className="site-width institutional-section institutional-split institutional-team" id="equipo" aria-labelledby="team-title">
        <div className="institutional-heading" data-reveal>
          <h2 id="team-title">El equipo detrás del cuidado</h2>
          <p>Una consulta empieza al conocer a la mascota y escuchar lo que su familia ha observado. Quien la atiende explica los hallazgos y comparte las indicaciones que podrán consultar después de la visita.</p>
        </div>
        <figure className="institutional-team-figure" data-reveal data-reveal-order="1">
          <div className="institutional-photo institutional-team-photo">
            <Image
              src="/fotos/equipo-veterinario-ilustrativo.webp"
              alt="Retrato ilustrativo de tres profesionales veterinarios junto a un perro"
              fill
              sizes="(min-width: 1280px) 630px, (min-width: 760px) 53vw, (min-width: 640px) calc(100vw - 64px), calc(100vw - 32px)"
            />
          </div>
          <figcaption>Imagen ilustrativa de personal veterinario, generada con IA.</figcaption>
        </figure>
      </section>

      <section className="institutional-values" id="valores" aria-labelledby="values-title">
        <div className="site-width institutional-section">
          <header className="institutional-heading" data-reveal><h2 id="values-title">Nuestros valores</h2></header>
          <ul className="institutional-values-list" role="list">
            {values.map(({ title, icon: Icon, text }, index) => (
              <li key={title} data-reveal data-reveal-order={index}><Icon size={29} aria-hidden="true" /><h3>{title}</h3><p>{text}</p></li>
            ))}
          </ul>
        </div>
      </section>
      <BookingBanner photo={{ src: "/fotos/contacto-mascota.webp", alt: "Un perro pequeño descansa en el regazo de su tutor" }} />
    </main>
  );
}

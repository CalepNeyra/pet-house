import type { Metadata } from "next";
import { CalendarDays, ClipboardCheck, PawPrint } from "lucide-react";
import { Catalog } from "@/components/catalog";
import { BookingBanner, PublicPageHeading } from "@/components/public-sections";
import { ServiceFaq } from "@/components/service-faq";
import "./services.css";

export const metadata: Metadata = { title: "Servicios veterinarios" };

const steps = [
  { title: "Selecciona un servicio", icon: ClipboardCheck, text: "Revisa la descripción, el precio y la duración antes de continuar." },
  { title: "Elige tu mascota y horario", icon: PawPrint, text: "Accede a tu cuenta y consulta los turnos disponibles." },
  { title: "Confirma tu cita", icon: CalendarDays, text: "Revisa la reserva. El portal comprueba el turno al confirmar." },
];

export default function ServicesPage() {
  return (
    <main className="public-main services-public" id="contenido">
      <PublicPageHeading
        title="Servicios veterinarios"
        label="Cuidado veterinario"
        description="Encuentra la atención que necesita tu mascota y reserva un turno desde tu cuenta de PetHouse."
        anchor={{ href: "#catalogo", label: "Explorar el catálogo" }}
        photo={{ src: "/fotos/consulta-felina.webp", alt: "Una veterinaria examina a un gato con un estetoscopio" }}
      />
      <section id="catalogo" className="site-width services-section" aria-labelledby="catalog-title">
        <header className="services-heading" data-reveal><h2 id="catalog-title">Catálogo de servicios</h2></header>
        <Catalog />
      </section>
      <section className="services-booking" aria-labelledby="book-steps-title">
        <div className="site-width services-section">
          <header className="services-heading" data-reveal><h2 id="book-steps-title">Cómo reservar</h2></header>
          <ol className="services-steps" role="list">{steps.map(({ title, text, icon: Icon }, index) => <li key={title} data-reveal data-reveal-order={index}>
            <span className="service-icon"><Icon size={21} aria-hidden="true" /></span><div><h3>{title}</h3><p>{text}</p></div>
          </li>)}</ol>
        </div>
      </section>
      <section className="site-width services-section services-help" aria-labelledby="service-faq-title">
        <header className="services-heading" data-reveal><h2 id="service-faq-title">Preguntas frecuentes</h2></header>
        <ServiceFaq />
      </section>
      <BookingBanner />
    </main>
  );
}

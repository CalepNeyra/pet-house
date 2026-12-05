import { CalendarDays } from "lucide-react";
import Image from "next/image";
import { bookingLabel } from "@/lib/site-links";
import { BookingButton } from "./booking-auth-modal";

export function PublicPageHeading({ title, description, photo, label, anchor }: {
  title: string; description: string; photo?: { src: string; alt: string }; label?: string; anchor?: { href: string; label: string };
}) {
  return (
    <section className="public-page-heading" aria-labelledby="page-title">
      <div className={photo ? "site-width public-heading-with-photo" : "site-width"}>
        <div>
          {label && <span className="section-label public-heading-label">{label}</span>}
          <h1 id="page-title" className="public-heading-title">{title}</h1>
          <p>{description}</p>
          {anchor && <a className="public-text-link" href={anchor.href}>{anchor.label}</a>}
        </div>
        {photo && (
          <div className="public-heading-photo public-feature-photo">
            <Image src={photo.src} alt={photo.alt} fill sizes="(min-width: 1280px) 440px, (min-width: 740px) 40vw, calc(100vw - 32px)" />
          </div>
        )}
      </div>
    </section>
  );
}

export function BookingBanner({ photo }: { photo?: { src: string; alt: string } } = {}) {
  const action = <BookingButton className="button booking-cta-button">
    <CalendarDays size={19} aria-hidden="true" /> {bookingLabel}
  </BookingButton>;
  return (
    <section className="site-width cta-section" aria-labelledby="cta-title">
      <div className={photo ? "booking-cta booking-cta-with-photo" : "booking-cta"} data-reveal>
        <div className={photo ? "booking-cta-copy" : undefined}>
          <h2 id="cta-title">Reserva su próxima consulta</h2>
          <p>{photo ? "Elige el servicio y encuentra un horario para tu mascota." : "Ingresa al portal y elige un horario disponible."}</p>
          {photo && action}
        </div>
        {photo ? <div className="booking-cta-photo">
          <Image src={photo.src} alt={photo.alt} fill sizes="(min-width: 1280px) 450px, (min-width: 760px) 42vw, (min-width: 640px) calc(100vw - 64px), calc(100vw - 32px)" />
        </div> : action}
      </div>
    </section>
  );
}

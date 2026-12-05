import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Info } from "lucide-react";
import { BookingButton } from "@/components/booking-auth-modal";
import { ContactForm } from "@/components/contact-form";
import { PublicPageHeading } from "@/components/public-sections";
import { bookingLabel } from "@/lib/site-links";

export const metadata: Metadata = { title: "Contacto" };

export default function ContactPage() {
  return (
    <main className="public-main contact-page" id="contenido">
      <PublicPageHeading
        title="¿En qué podemos ayudarte?"
        label="Contacto"
        description="Escríbenos si tienes dudas sobre nuestros servicios, tus citas o tu cuenta de PetHouse."
        photo={{ src: "/fotos/previo-a-la-visita.webp", alt: "Un perro espera sentado junto a su tutor" }}
      />
      <div className="site-width home-section contact-grid">
        <section className="contact-sheet" aria-labelledby="contact-title" data-reveal>
          <h2 id="contact-title">Envíanos tu consulta</h2>
          <p>Cuéntanos qué necesitas e incluye un correo donde podamos contactarte.</p>
          <ContactForm />
        </section>
        <aside className="contact-portal" aria-labelledby="contact-portal-title" data-reveal data-reveal-order="1">
          <h2 id="contact-portal-title">Reservas y seguimiento</h2>
          <p>Si deseas coordinar una consulta o revisar una cita, puedes hacerlo desde el portal del cliente.</p>
          <BookingButton className="button button-primary">{bookingLabel}</BookingButton>
          <Link href="/servicios" className="public-text-link">Consultar los servicios</Link>
          <p className="contact-advisory"><Info size={18} aria-hidden="true" /> <strong>Este formulario no atiende emergencias veterinarias.</strong></p>
          <div className="contact-photo">
            <Image
              src="/fotos/contacto-mascota.webp"
              alt="Un perro pequeño descansa en el regazo de su tutor"
              fill
              sizes="(min-width: 1280px) 440px, (min-width: 860px) 40vw, calc(100vw - 72px)"
            />
          </div>
        </aside>
      </div>
    </main>
  );
}

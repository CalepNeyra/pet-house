import Link from "next/link";
import { Brand } from "@/components/brand";
import { FooterServiceLinks } from "@/components/catalog";
import { mainLinks, portalLinks } from "@/lib/site-links";

export function PublicFooter() {
  return (
    <footer className="public-footer">
      <div className="site-width">
        <div className="footer-grid">
          <div className="footer-brand">
            <Brand footer />
            <p>Clínica veterinaria y portal para el cuidado de tu mascota.</p>
          </div>
          <nav aria-labelledby="footer-navigation">
            <h2 id="footer-navigation">Explora</h2>
            <ul>{mainLinks.map(({ href, label }) => <li key={href}><Link href={href}>{label}</Link></li>)}</ul>
          </nav>
          <nav aria-labelledby="footer-services">
            <h2 id="footer-services">Servicios</h2>
            <ul><FooterServiceLinks /></ul>
          </nav>
          <nav aria-labelledby="footer-portal">
            <h2 id="footer-portal">Portal del cliente</h2>
            <ul>{portalLinks.map(({ href, label }) => <li key={href}><Link href={href}>{label}</Link></li>)}</ul>
          </nav>
        </div>
        <p className="footer-note">Proyecto académico · Laboratorio 16 · TECSUP</p>
      </div>
    </footer>
  );
}

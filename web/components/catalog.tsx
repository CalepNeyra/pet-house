"use client";

import { ArrowLeft, ArrowRight, Clock3 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { api, ApiError, errorMessage, showPrice, type PublicService } from "@/lib/api";
import { BookingButton } from "./booking-auth-modal";

type CatalogState =
  | { status: "loading" }
  | { status: "ready"; services: PublicService[] }
  | { status: "error"; message: string };

const ServiceContext = createContext<{ state: CatalogState; retry: () => void } | null>(null);

export function ServiceCatalogProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<CatalogState>({ status: "loading" });
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    api<PublicService[]>("/services", "GET", undefined, controller.signal).then((services) => {
      if (!controller.signal.aborted) setState({ status: "ready", services: services.filter(({ active }) => active) });
    }).catch((failure) => {
      if (!controller.signal.aborted) setState({ status: "error", message: errorMessage(failure) });
    });
    return () => controller.abort();
  }, [revision]);

  function retry() {
    setState({ status: "loading" });
    setRevision((previous) => previous + 1);
  }

  return <ServiceContext.Provider value={{ state, retry }}>{children}</ServiceContext.Provider>;
}

function useCatalog() {
  const data = useContext(ServiceContext);
  if (!data) throw new Error("El catálogo requiere un proveedor de servicios.");
  return data;
}

function photoFor(name: string) {
  if (/vacun|inmuniz/i.test(name)) return "/servicios/vacunacion.webp";
  if (/prevent|control/i.test(name)) return "/servicios/prevencion.webp";
  return "/servicios/consulta.webp";
}

function serviceAnchor(id: string) {
  return "servicio-" + encodeURIComponent(id);
}

function ServiceFacts({ service }: { service: PublicService }) {
  return <div className="service-price">
    <strong>{showPrice(service.priceCents)}</strong>
    <small><Clock3 size={15} aria-hidden="true" /> {service.durationMinutes} min por turno</small>
  </div>;
}

export function ServiceDetail({ id }: { id: string }) {
  const [service, setService] = useState<PublicService>();
  const [failure, setFailure] = useState<{ message: string; unavailable: boolean }>();
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    api<PublicService>("/services/" + encodeURIComponent(id), "GET", undefined, controller.signal)
      .then((entry) => { if (!controller.signal.aborted) setService(entry); })
      .catch((error) => { if (!controller.signal.aborted) setFailure({ message: errorMessage(error), unavailable: error instanceof ApiError && [400, 404].includes(error.status) }); });
    return () => controller.abort();
  }, [id, revision]);

  return <section className="site-width service-detail">
    <Link href="/servicios#catalogo" className="public-text-link service-back"><ArrowLeft size={17} aria-hidden="true" /> Volver al catálogo</Link>
    {!service && <h1 className="public-heading-title service-detail-placeholder">Detalle del servicio</h1>}
    {failure ? <div className="feedback error" role="alert"><span>{failure.unavailable ? "Este servicio ya no está disponible en el catálogo." : failure.message}</span>
      {!failure.unavailable && <button className="button button-outline" type="button" onClick={() => { setFailure(undefined); setRevision(revision + 1); }}>Reintentar</button>}</div>
      : !service ? <p className="empty" role="status">Cargando detalles del servicio…</p> : <div className="service-detail-grid">
        <div className="service-photo service-detail-photo"><Image src={photoFor(service.name)} alt="" fill sizes="(min-width: 1280px) 530px, (min-width: 760px) 44vw, calc(100vw - 32px)" /></div>
        <div>
          <p className="section-label">Cuidado veterinario</p>
          <h1 className="public-heading-title">{service.name}</h1>
          <p className="service-detail-description">{service.description}</p>
          <ServiceFacts service={service} />
          <p className="service-detail-note">Consulta los turnos disponibles al elegir la mascota y el horario en el portal.</p>
          <BookingButton className="button button-primary" serviceId={service.id} label={`Reservar cita para ${service.name}`}>Reservar cita</BookingButton>
        </div>
      </div>}
  </section>;
}

export function Catalog({ featured = false }: { featured?: boolean }) {
  const { state, retry } = useCatalog();

  useEffect(() => {
    if (featured || state.status !== "ready" || !window.location.hash) return;
    const service = state.services.find(({ id }) => window.location.hash === "#" + encodeURIComponent(serviceAnchor(id)));
    if (service) document.getElementById(serviceAnchor(service.id))?.scrollIntoView({ block: "start" });
  }, [featured, state]);

  if (state.status === "loading") return featured ? <p className="empty" role="status">Cargando servicios…</p> : <div role="status" className="catalog-loading"><p>Cargando servicios…</p><div className="service-grid service-grid-full" aria-hidden="true"><span /><span /><span /></div></div>;
  if (state.status === "error") return (
    <div className="feedback error" role="alert">
      <span>{state.message}</span>
      <button className="button button-outline" onClick={retry}>Reintentar</button>
    </div>
  );
  if (!state.services.length) return <p className="empty">Pronto publicaremos los servicios disponibles.</p>;

  const visible = featured ? state.services.slice(0, 2) : state.services;
  const sizes = featured
    ? "(min-width: 1280px) 590px, (min-width: 720px) 50vw, calc(100vw - 32px)"
    : "(min-width: 1280px) 390px, (min-width: 980px) 33vw, (min-width: 640px) 50vw, calc(100vw - 32px)";

  return (
    <div className={featured ? "service-grid service-grid-featured" : "service-grid service-grid-full"}>
      {visible.map((service, index) => (
        <article key={service.id} id={serviceAnchor(service.id)} className="service-card" data-reveal data-reveal-order={index % 3}>
          <div className="service-photo">
            <Image
              src={photoFor(service.name)}
              alt=""
              fill
              sizes={sizes}
            />
          </div>
          <div className="service-body">
            <h3>{service.name}</h3>
            <p>{service.description}</p>
            <div className="service-bottom">
              <ServiceFacts service={service} />
              {featured ? <BookingButton className="button button-outline service-book" serviceId={service.id} label={"Reservar " + service.name}>Reservar</BookingButton> : <div className="catalog-card-actions">
                <Link className="public-text-link" href={`/servicios/${encodeURIComponent(service.id)}`} aria-label={`Ver detalles de ${service.name}`}>Ver detalles <ArrowRight size={15} aria-hidden="true" /></Link>
                <BookingButton className="button button-primary service-book" serviceId={service.id} label={`Reservar cita para ${service.name}`}>Reservar cita</BookingButton>
              </div>}
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}

export function FooterServiceLinks() {
  const { state } = useCatalog();
  if (state.status !== "ready" || !state.services.length) {
    return <li><Link href="/servicios">Ver servicios</Link></li>;
  }
  return state.services.map(({ id, name }) => (
    <li key={id}><Link href={"/servicios#" + encodeURIComponent(serviceAnchor(id))}>{name}</Link></li>
  ));
}

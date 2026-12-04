"use client";

import { useEffect, useState } from "react";
import { CalendarDays, HeartPulse, Stethoscope, Syringe } from "lucide-react";
import Link from "next/link";
import { api, errorMessage, Service, showPrice } from "@/lib/api";

function iconFor(name: string) {
  if (/vacun/i.test(name)) return Syringe;
  if (/prevent|control/i.test(name)) return HeartPulse;
  return Stethoscope;
}

export function Catalog() {
  const [services, setServices] = useState<Service[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    api<Service[]>("/services", "GET", undefined, controller.signal).then((items) => {
      setServices(items);
      setState("ready");
    }).catch((failure) => {
      if (controller.signal.aborted) return;
      setError(errorMessage(failure));
      setState("error");
    });
    return () => controller.abort();
  }, [revision]);

  if (state === "loading") return <p className="empty" role="status">Cargando servicios…</p>;
  if (state === "error") return (
    <div className="feedback error" role="alert">
      <span>{error}</span>
      <button className="button button-outline" onClick={() => { setState("loading"); setRevision(revision + 1); }}>Reintentar</button>
    </div>
  );
  if (!services.length) return <p className="empty">Pronto publicaremos los servicios disponibles.</p>;

  return (
    <div className="service-grid">
      {services.map((service) => {
        const Icon = iconFor(service.name);
        return (
          <article key={service.id} className="service-card">
            <span className="service-icon"><Icon size={25} aria-hidden="true" /></span>
            <h3>{service.name}</h3>
            <p>{service.description}</p>
            <div className="service-bottom">
              <span>{showPrice(service.priceCents)} <small>· 30 min</small></span>
              <Link className="service-book" href="/ingresar" aria-label={"Reservar " + service.name}><CalendarDays size={19} aria-hidden="true" /></Link>
            </div>
          </article>
        );
      })}
    </div>
  );
}

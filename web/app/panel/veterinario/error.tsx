"use client";

export default function VetPortalError({ reset }: { reset: () => void }) {
  return <main id="contenido" className="panel-pending"><p className="feedback error" role="alert">No pudimos cargar el portal veterinario.</p><button type="button" className="button button-outline" onClick={reset}>Reintentar</button></main>;
}

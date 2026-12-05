"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return <section className="panel-block"><h1>Esta sección no está disponible</h1><p>Vuelve a intentarlo para cargar los datos.</p><button type="button" className="button button-outline" onClick={reset}>Reintentar</button></section>;
}

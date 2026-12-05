"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";

const questions = [
  { question: "¿Necesito una cuenta para reservar?", answer: "Sí. Crea una cuenta de cliente o inicia sesión para elegir una mascota de tu perfil y reservar un turno." },
  { question: "¿Cómo sé si hay un horario disponible?", answer: "El portal muestra los turnos disponibles durante la reserva. La cita queda registrada cuando confirmas y el portal verifica el turno." },
  { question: "¿Puedo cancelar una cita?", answer: "Puedes cancelarla desde Mis citas con al menos dos horas de anticipación." },
];

export function ServiceFaq() {
  const [open, setOpen] = useState<number | null>(null);
  return <div className="services-faq" data-reveal data-reveal-order="1">{questions.map(({ question, answer }, index) => {
    const expanded = index === open;
    const id = `service-faq-${index}`;
    return <section key={id} className="services-faq-item">
      <h3><button type="button" id={id + "-title"} aria-expanded={expanded} aria-controls={id} onClick={() => setOpen(expanded ? null : index)}>
        {question}<ChevronDown size={20} aria-hidden="true" />
      </button></h3>
      <div id={id} aria-labelledby={id + "-title"} inert={!expanded} className="services-faq-answer" data-open={expanded}><div><p>{answer}</p></div></div>
    </section>;
  })}</div>;
}

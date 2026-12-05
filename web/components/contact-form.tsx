"use client";

import { CheckCircle2, Send } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { api, ApiError, errorMessage } from "@/lib/api";
import { contactSchema, contactTopics, topicLabels } from "@/lib/contact";

const fields = [
  { id: "name", label: "Nombre completo", type: "text", autoComplete: "name", max: 100 },
  { id: "email", label: "Correo electrónico", type: "email", autoComplete: "email", max: 254 },
  { id: "phone", label: "Teléfono (opcional)", type: "tel", autoComplete: "tel", max: 30 },
] as const;

export function ContactForm() {
  const [ready, setReady] = useState(false);
  const [sent, setSent] = useState(false);
  const [pending, setPending] = useState(false);
  const [length, setLength] = useState(0);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const request = useRef<{ payload: string; id: string }>(null);
  const busy = useRef(false);
  const feedback = useRef<HTMLParagraphElement>(null);
  const confirmation = useRef<HTMLHeadingElement>(null);
  const firstField = useRef<HTMLInputElement>(null);

  useEffect(() => setReady(true), []);
  useEffect(() => { if (sent) confirmation.current?.focus(); }, [sent]);

  function showErrors(values: Record<string, string>) {
    setErrors(values);
    setError("Revisa los campos señalados.");
    requestAnimationFrame(() => feedback.current?.focus());
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current || sent) return;
    setError(""); setErrors({});
    const form = new FormData(event.currentTarget);
    const result = contactSchema.safeParse({ ...Object.fromEntries(form), consent: form.has("consent") });
    if (!result.success) {
      showErrors(Object.fromEntries(result.error.issues.map(({ path, message }) => [String(path[0]), message])));
      return;
    }
    const payload = JSON.stringify(result.data);
    const samePayload = request.current?.payload === payload;
    try {
      if (!samePayload) request.current = { payload, id: crypto.randomUUID() };
      busy.current = true; setPending(true);
      const response = await api<{ received: boolean }>("/contact", "POST", { ...result.data, requestId: request.current?.id });
      if (response.received !== true) throw new Error("Todavía no pudimos confirmar la recepción del mensaje.");
      setSent(true);
    } catch (failure) {
      if (failure instanceof ApiError && failure.status === 400 && failure.details?.some(({ field }) => field !== "requestId")) {
        showErrors(Object.fromEntries(failure.details.map(({ field, message }) => [field, message])));
      } else {
        if (failure instanceof ApiError && failure.status === 409) request.current = null;
        setError(errorMessage(failure));
      }
    } finally { busy.current = false; setPending(false); }
  }

  const issue = (name: string) => errors[name] ? <p className="contact-error" id={"contact-error-" + name}>{errors[name]}</p> : null;
  const described = (name: string) => errors[name] ? "contact-error-" + name : undefined;

  if (sent) return <section className="contact-confirmation" aria-labelledby="contact-confirmation-title">
    <CheckCircle2 size={31} aria-hidden="true" />
    <h3 id="contact-confirmation-title" tabIndex={-1} ref={confirmation}>Recibimos tu mensaje</h3>
    <p>Tu consulta quedó registrada en PetHouse.</p>
    <button type="button" className="button button-outline" onClick={() => {
      setSent(false); setLength(0); request.current = null; requestAnimationFrame(() => firstField.current?.focus());
    }}>Enviar otra consulta</button>
  </section>;

  return <form className="contact-form" method="post" onSubmit={send} noValidate aria-busy={pending}>
    {error && <p className="feedback error" role="alert" tabIndex={-1} ref={feedback}>{error}</p>}
    <fieldset disabled={pending} className="contact-fields">
      <div className="contact-inputs">
        {fields.map(({ id, label, type, autoComplete, max }) => <div className="contact-field" key={id}>
          <label htmlFor={"contact-" + id}>{label}</label>
          <input ref={id === "name" ? firstField : undefined} id={"contact-" + id} name={id} type={type} autoComplete={autoComplete} maxLength={max}
            required={id !== "phone"} aria-invalid={Boolean(errors[id])} aria-describedby={described(id)} />
          {issue(id)}
        </div>)}
      </div>
      <fieldset className="contact-topics" aria-describedby={described("topic")} aria-invalid={Boolean(errors.topic)}>
        <legend>Motivo de consulta</legend>
        <div>{contactTopics.map((topic) => <label key={topic}><input type="radio" name="topic" value={topic} required /><span>{topicLabels[topic]}</span></label>)}</div>
        {issue("topic")}
      </fieldset>
      <div className="contact-field">
        <label htmlFor="contact-message">Mensaje</label>
        <textarea id="contact-message" name="message" rows={5} maxLength={2000} required onChange={(event) => setLength(event.currentTarget.value.length)}
          aria-invalid={Boolean(errors.message)} aria-describedby={described("message") || "contact-message-limit"} />
        <span className="contact-count" id="contact-message-limit">{length} / 2000 caracteres</span>
        {issue("message")}
      </div>
      <div>
        <label className="contact-consent"><input type="checkbox" name="consent" required aria-invalid={Boolean(errors.consent)} aria-describedby={described("consent")} />
          <span>Acepto que PetHouse trate estos datos para gestionar mi consulta.</span>
        </label>
        {issue("consent")}
      </div>
    </fieldset>
    <button type="submit" className="button button-primary" disabled={!ready || pending}>
      <Send size={17} aria-hidden="true" /> {pending ? "Enviando…" : "Enviar mensaje"}
    </button>
  </form>;
}

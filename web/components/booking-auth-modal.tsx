"use client";

import { CalendarDays, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { api, ApiError, errorMessage, type Role, type User } from "@/lib/api";
import { bookingAuthHref, panelAfterAuth, type BookingIntent } from "@/lib/booking-intent";

type ModalContent =
  | { kind: "guest"; booking: BookingIntent }
  | { kind: "staff"; role: Exclude<Role, "CLIENT"> }
  | { kind: "error"; message: string };

function BookingAuthModal({ content, onClose }: { content: ModalContent; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const startedOutside = useRef(false);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const element = dialog.current;
    if (!element?.open) element?.showModal();
    title.current?.focus({ preventScroll: true });
  }, []);

  function close() { dialog.current?.close(); }

  return (
    <dialog
      className="booking-dialog"
      ref={dialog}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onClose={onClose}
      onPointerDown={(event) => { startedOutside.current = event.target === event.currentTarget; }}
      onClick={(event) => { if (startedOutside.current && event.target === event.currentTarget) close(); }}
    >
      <div className="booking-dialog-body">
        <button className="booking-close" type="button" aria-label="Cerrar ventana" onClick={close}><X size={22} aria-hidden="true" /></button>
        <span className="booking-dialog-icon"><CalendarDays size={28} aria-hidden="true" /></span>
        <h2 ref={title} tabIndex={-1} id={titleId}>¡Reserva tu próxima cita!</h2>
        <div id={descriptionId} className="booking-dialog-copy">
          {content.kind === "guest" ? <>
            <p>Para reservar una cita, debes estar registrado como cliente de PetHouse.</p>
            <p>Crea tu cuenta y comienza a gestionar el cuidado de tus mascotas.</p>
          </> : content.kind === "staff" ? <p>Las reservas están disponibles para las cuentas de cliente.</p> : <p>{content.message}</p>}
        </div>
        <div className="booking-dialog-actions">
          {content.kind === "guest" && <>
            <Link className="button button-primary" href={bookingAuthHref("/registro", content.booking)}>Crear cuenta</Link>
            <Link className="button button-outline" href={bookingAuthHref("/ingresar", content.booking)}>Ya tengo una cuenta</Link>
          </>}
          {content.kind === "staff" && <Link className="button button-primary" href={panelAfterAuth(content.role, null)}>Ir a mi panel</Link>}
          <button className="button button-text" type="button" onClick={close}>{content.kind === "error" ? "Cerrar" : "Ahora no"}</button>
        </div>
      </div>
    </dialog>
  );
}

const BookingContext = createContext<{
  pending: string | null;
  start: (id: string, serviceId?: string) => void;
} | null>(null);

export function BookingAuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const request = useRef<AbortController | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [modal, setModal] = useState<{ path: string; content: ModalContent } | null>(null);

  useEffect(() => {
    setModal(null);
    setPending(null);
    return () => request.current?.abort();
  }, [pathname]);

  async function start(id: string, serviceId?: string) {
    if ((request.current && !request.current.signal.aborted) || modal?.path === pathname) return;
    const controller = new AbortController();
    request.current = controller;
    setPending(id);
    const booking = serviceId ? { serviceId } : {};
    try {
      const user = await api<User>("/auth/me", "GET", undefined, controller.signal);
      if (controller.signal.aborted) return;
      if (user.role === "CLIENT") router.push(panelAfterAuth(user.role, booking));
      else setModal({ path: pathname, content: { kind: "staff", role: user.role } });
    } catch (failure) {
      if (controller.signal.aborted) return;
      const content: ModalContent = failure instanceof ApiError && failure.status === 401
        ? { kind: "guest", booking }
        : { kind: "error", message: errorMessage(failure) };
      setModal({ path: pathname, content });
    } finally {
      if (request.current === controller) {
        request.current = null;
        if (!controller.signal.aborted) setPending(null);
      }
    }
  }

  return <BookingContext.Provider value={{ pending, start }}>
    {children}
    {modal?.path === pathname && <BookingAuthModal content={modal.content} onClose={() => setModal(null)} />}
  </BookingContext.Provider>;
}

export function BookingButton({ serviceId, className, children, label, onStart }: {
  serviceId?: string; className: string; children: ReactNode; label?: string; onStart?: () => void;
}) {
  const id = useId();
  const booking = useContext(BookingContext);
  const busy = booking?.pending === id;
  return <button type="button" className={className} aria-haspopup="dialog" aria-label={busy ? "Verificando sesión" : label}
    aria-busy={busy} aria-disabled={booking?.pending != null} onClick={(event) => {
      if (!booking || booking.pending != null) return;
      event.currentTarget.focus({ preventScroll: true });
      onStart?.();
      booking.start(id, serviceId);
    }}>
    {children}
  </button>;
}

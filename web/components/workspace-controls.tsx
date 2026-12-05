"use client";

import { Ellipsis, Search, X } from "lucide-react";
import { createContext, useContext, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { limaDay } from "@/lib/client-portal";
import { PortalCalendar, PortalSelect } from "./client-portal/fields";

type Option = { label: string; value: string };
export const WorkspaceError = createContext("");

export const allOption = (label = "Todos"): Option => ({ label, value: "" });

export function AdminSelect({ name, label, options, initial = "", value, onChange }: {
  name?: string; label: string; options: readonly Option[]; initial?: string; value?: string; onChange?: (value: string) => void;
}) {
  const [draft, setDraft] = useState(initial);
  const current = value ?? draft;
  const valid = options.some((item) => item.value === current) ? current : "";
  return <div className="admin-field">
    {name && <input type="hidden" name={name} value={valid} />}
    <PortalSelect label={label} options={options} value={valid} onChange={(next) => { setDraft(next); onChange?.(next); }} />
  </div>;
}

export function dateOffset(value: string, days: number) {
  const date = new Date(value + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function weekStart(value: string) {
  return dateOffset(value, -(new Date(value + "T00:00:00Z").getUTCDay() + 6) % 7);
}

export function AdminDate({ name, label, initial = "", value, onChange, min = "1900-01-01", max = "2099-12-31", clearable = true }: {
  name?: string; label: string; initial?: string; value?: string; onChange?: (value: string) => void; min?: string; max?: string; clearable?: boolean;
}) {
  const [draft, setDraft] = useState(initial);
  const current = value ?? draft;
  return <div className="admin-field">
    {name && <input type="hidden" name={name} value={current} />}
    <PortalCalendar label={label} value={current} today={limaDay(new Date())} min={min} max={max} clearable={clearable}
      onChange={(next) => { setDraft(next); onChange?.(next); }} />
  </div>;
}

export function DateRange({ initialFrom = "", initialTo = "", min, required = false }: {
  initialFrom?: string; initialTo?: string; min?: string; required?: boolean;
}) {
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);
  return <>
    <AdminDate name="from" label="Desde" min={min} value={from} clearable={!required}
      onChange={(date) => { setFrom(date); if (to && date > to) setTo(date); }} />
    <AdminDate name="to" label="Hasta" min={from || min} value={to} clearable={!required} onChange={setTo} />
  </>;
}

export function SearchBox({ label, placeholder, name = "q", value, onChange }: {
  label: string; placeholder?: string; name?: string; value?: string; onChange?: (value: string) => void;
}) {
  return <label className="admin-search">{label}<span><Search size={17} aria-hidden="true" />
    <input type="search" name={name} maxLength={100} placeholder={placeholder} value={value}
      onChange={onChange ? (event) => onChange(event.target.value) : undefined} />
  </span></label>;
}

export function Check({ name, label, value, checked }: { name: string; label: string; value?: string; checked?: boolean }) {
  return <label className="admin-check checkbox-label"><input type="checkbox" name={name} value={value} defaultChecked={checked} /><span>{label}</span></label>;
}

export function AdminDialog({ title, description, close, children, busy = false }: {
  title: string; description?: string; close: () => void; children: ReactNode; busy?: boolean;
}) {
  const id = useId();
  const ref = useRef<HTMLDialogElement>(null);
  const focusOnClose = useRef<HTMLElement>(null);
  const error = useContext(WorkspaceError);
  useEffect(() => {
    const dialog = ref.current;
    focusOnClose.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (dialog && !dialog.open) dialog.showModal();
    return () => { if (dialog?.open) dialog.close(); if (focusOnClose.current?.isConnected) focusOnClose.current.focus(); };
  }, []);
  return <dialog className="admin-dialog" ref={ref} aria-labelledby={id} aria-describedby={description ? id + "-description" : undefined}
    onCancel={(event) => { event.preventDefault(); if (!busy) close(); }}
    onClick={(event) => { if (event.target === event.currentTarget && !busy) close(); }}>
    <div className="admin-dialog-body">
      <header><div><h2 id={id}>{title}</h2>{description && <p id={id + "-description"}>{description}</p>}</div>
        <button type="button" className="button button-outline button-small admin-icon-button" aria-label="Cerrar ventana" onClick={close} disabled={busy}><X size={18} /></button>
      </header>
      {error && <p className="feedback error" role="alert">{error}</p>}
      {children}
    </div>
  </dialog>;
}

export function RowMenu({ label, children }: { label: string; children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    function outside(event: PointerEvent) { if (event.target instanceof Node && ref.current?.open && !ref.current.contains(event.target)) ref.current.open = false; }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, []);
  return <details ref={ref} className="admin-row-menu" onKeyDown={(event) => {
    if (event.key === "Escape" && event.currentTarget.open) { event.currentTarget.open = false; event.currentTarget.querySelector("summary")?.focus(); }
  }}><summary className="button button-outline button-small admin-icon-button" aria-label={label}><Ellipsis size={20} aria-hidden="true" /></summary>
    <div className="admin-menu-items" onClick={(event) => {
      if (event.target instanceof Element && event.target.closest("button, a") && ref.current) {
        ref.current.open = false;
        ref.current.querySelector("summary")?.focus();
      }
    }}>{children}</div>
  </details>;
}

export function DataTable({ label, headers, children }: { label: string; headers: string[]; children: ReactNode }) {
  return <table className="admin-table"><caption className="sr-only">{label}</caption><thead><tr>{headers.map((name) => <th scope="col" key={name}>{name}</th>)}</tr></thead><tbody>{children}</tbody></table>;
}

export function Cell({ label, children }: { label: string; children: ReactNode }) {
  return <td><span className="admin-cell-label" aria-hidden="true">{label}</span>{children}</td>;
}

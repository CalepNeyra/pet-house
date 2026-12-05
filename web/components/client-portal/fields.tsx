"use client";

import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, Search } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { showDate } from "@/lib/api";

type Option = { value: string; label: string };

export function PortalSelect({ label, value, options, onChange, placeholder = "Selecciona una opción", error }: {
  label: string; value: string; options: readonly Option[]; onChange: (value: string) => void; placeholder?: string; error?: string;
}) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [index, setIndex] = useState<number | null>(null);
  const typed = useRef({ text: "", time: 0 });
  const selected = options.findIndex((item) => item.value === value);
  const open = index !== null;

  useEffect(() => { if (index !== null) list.current?.querySelectorAll("button")[index]?.focus(); }, [index]);

  function close() { setIndex(null); trigger.current?.focus(); }

  function keyDown(event: KeyboardEvent) {
    if (open && event.key === "Escape") { event.preventDefault(); event.stopPropagation(); close(); return; }
    if (!options.length || event.altKey || event.ctrlKey || event.metaKey) return;
    const move = { ArrowDown: open ? (index + 1) % options.length : Math.max(selected, 0), ArrowUp: open ? (index - 1 + options.length) % options.length : Math.max(selected, 0), Home: 0, End: options.length - 1 };
    if (Object.hasOwn(move, event.key)) {
      event.preventDefault();
      setIndex(move[event.key as keyof typeof move]);
    } else if (event.key.length === 1 && event.key !== " ") {
      const now = Date.now();
      const text = (now - typed.current.time < 800 ? typed.current.text : "") + event.key.toLocaleLowerCase("es-PE");
      typed.current = { text, time: now };
      const match = options.findIndex((option) => option.label.toLocaleLowerCase("es-PE").startsWith(text));
      if (match >= 0) { event.preventDefault(); setIndex(match); }
    }
  }

  return <div className="portal-field portal-select" onKeyDown={keyDown} onBlur={(event) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setIndex(null);
  }}>
    <span className="portal-field-label" id={id + "-label"}>{label}</span>
    <button type="button" className="portal-control" ref={trigger} disabled={!options.length} aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? id + "-list" : undefined} aria-labelledby={id + "-label " + id + "-value"} aria-invalid={Boolean(error)} aria-describedby={error ? id + "-error" : undefined} onClick={() => setIndex(open ? null : Math.max(selected, 0))}>
      <span id={id + "-value"}>{options[selected]?.label ?? placeholder}</span><ChevronDown size={17} aria-hidden="true" />
    </button>
    {open && <ul id={id + "-list"} ref={list} className="portal-options" role="listbox" aria-labelledby={id + "-label"}>
      {options.map((option) => <li key={option.value} role="presentation"><button type="button" role="option" aria-selected={option.value === value} tabIndex={-1} onMouseDown={(event) => event.preventDefault()} onClick={() => { onChange(option.value); close(); }}>{option.label}</button></li>)}
    </ul>}
    {error && <p className="portal-field-error" id={id + "-error"}>{error}</p>}
  </div>;
}

function fold(value: string) { return value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("es-PE"); }

export function SearchField({ value, options, onChange, error }: { value: string; options: readonly string[]; onChange: (value: string) => void; error?: string }) {
  const id = useId();
  const [focused, setFocused] = useState(false);
  const [active, setActive] = useState(-1);
  const query = fold(value.trim());
  const matches = options.filter((item) => fold(item).includes(query));
  const manual = value.trim() && !matches.some((item) => fold(item) === query);
  const list = manual ? [...matches, value.trim()] : matches;
  const open = focused && list.length > 0;
  useEffect(() => { if (open && active >= 0) document.getElementById(id + "-" + active)?.scrollIntoView({ block: "nearest" }); }, [active, id, open]);
  function choose(index: number) {
    if (list[index]) onChange(list[index]);
    setFocused(false); setActive(-1);
  }
  return <div className="portal-field portal-search" onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) { setFocused(false); setActive(-1); } }}>
    <label className="portal-field-label" htmlFor={id}>Raza <span>(opcional)</span></label>
    <div className="portal-search-input"><Search size={17} aria-hidden="true" />
      <input id={id} role="combobox" aria-autocomplete="list" aria-expanded={open} aria-controls={open ? id + "-list" : undefined} aria-activedescendant={open && active >= 0 ? id + "-" + active : undefined} aria-invalid={Boolean(error)} aria-describedby={error ? id + "-error" : undefined}
        name="breed" value={value} autoComplete="off" maxLength={80} placeholder="Busca o escribe la raza" onFocus={() => setFocused(true)} onClick={() => setFocused(true)} onChange={(event) => { onChange(event.target.value); setFocused(true); setActive(-1); }} onKeyDown={(event) => {
          if (event.key === "Escape" && open) { event.stopPropagation(); setFocused(false); setActive(-1); }
          else if (["ArrowDown", "ArrowUp"].includes(event.key) && list.length) {
            event.preventDefault(); setFocused(true);
            setActive(event.key === "ArrowDown" ? (active + 1) % list.length : (active < 0 ? list.length - 1 : (active - 1 + list.length) % list.length));
          } else if (event.key === "Enter" && open) { event.preventDefault(); choose(active >= 0 ? active : manual ? list.length - 1 : -1); }
        }} />
    </div>
    {open && <ul role="listbox" id={id + "-list"} className="portal-options" aria-label="Razas sugeridas">{list.map((item, index) => <li id={id + "-" + index} role="option" aria-selected={active === index} key={item} onPointerDown={(event) => event.preventDefault()} onClick={() => choose(index)}>{manual && index === list.length - 1 ? `Usar «${item}»` : item}</li>)}</ul>}
    {error && <p id={id + "-error"} className="portal-field-error">{error}</p>}
  </div>;
}

const months = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
const weekdays = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const utc = (iso: string) => new Date(iso + "T00:00:00Z");
const iso = (date: Date) => date.toISOString().slice(0, 10);
const pad = (value: number) => String(value).padStart(2, "0");
const yearOf = (date: string) => Number(date.slice(0, 4));
const monthOf = (date: string) => Number(date.slice(5, 7));

export function PortalCalendar({ label, value, onChange, min, max, today, allowedDates, error, clearable, inline = false }: {
  label: string; value: string; onChange: (value: string) => void; min: string; max: string; today: string;
  allowedDates?: readonly string[]; error?: string; clearable?: boolean; inline?: boolean;
}) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const keyboardDate = useRef(false);
  const [open, setOpen] = useState(false);
  const [placement, setPlacement] = useState<{ width: number; insetInlineStart: number }>();
  const [cursor, setCursor] = useState(value || allowedDates?.[0] || (today >= min && today <= max ? today : min));
  const currentDay = cursor < min ? min : cursor > max ? max : cursor;
  const visible = inline || open;
  const year = yearOf(currentDay);
  const month = monthOf(currentDay);
  const first = `${year}-${pad(month)}`;
  const minMonth = min.slice(0, 7);
  const maxMonth = max.slice(0, 7);
  const start = (utc(first + "-01").getUTCDay() + 6) % 7;
  const count = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const offset = (year - yearOf(min)) * 12 + month - monthOf(min);
  const years = Array.from({ length: yearOf(max) - yearOf(min) + 1 }, (_, index) => String(yearOf(max) - index));
  const monthOptions = months.map((name, index) => ({ value: String(index + 1), label: name })).filter(({ value }) => `${year}-${pad(Number(value))}` >= minMonth && `${year}-${pad(Number(value))}` <= maxMonth);
  const isAllowed = (date: string) => date >= min && date <= max && (!allowedDates || allowedDates.includes(date));

  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) { if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false); }
    function resized() { setOpen(false); }
    document.addEventListener("pointerdown", outside);
    window.addEventListener("resize", resized);
    return () => { document.removeEventListener("pointerdown", outside); window.removeEventListener("resize", resized); };
  }, [open]);

  useEffect(() => {
    if (visible && keyboardDate.current) {
      keyboardDate.current = false;
      root.current?.querySelector<HTMLButtonElement>(`[data-day="${currentDay}"]`)?.focus();
    }
  }, [currentDay, visible]);

  function close() { setOpen(false); trigger.current?.focus(); }
  function changeMonth(newYear: number, newMonth: number) {
    const target = iso(new Date(Date.UTC(newYear, newMonth - 1, 1)));
    setCursor(target.slice(0, 7) < minMonth ? min : target.slice(0, 7) > maxMonth ? max : target < min ? min : target);
  }
  function moveDate(event: KeyboardEvent, date: string) {
    const key = event.key;
    const day = utc(date);
    const current = (day.getUTCDay() + 6) % 7;
    const shifts = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7, Home: -current, End: 6 - current };
    if (!Object.hasOwn(shifts, key)) return;
    event.preventDefault();
    day.setUTCDate(day.getUTCDate() + shifts[key as keyof typeof shifts]);
    const next = iso(day);
    if (next >= min && next <= max && next !== currentDay) { keyboardDate.current = true; setCursor(next); }
  }

  return <div ref={root} className={`portal-field portal-calendar${inline ? " portal-calendar-inline" : ""}`} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }} onKeyDown={(event) => { if (event.key === "Escape" && open) { event.stopPropagation(); close(); } }}>
    <span className="portal-field-label" id={id + "-label"}>{label}</span>
    {!inline && <button type="button" className="portal-control" aria-expanded={open} aria-controls={open ? id + "-calendar" : undefined} aria-labelledby={id + "-label " + id + "-value"} aria-invalid={Boolean(error)} aria-describedby={error ? id + "-error" : undefined} ref={trigger} onClick={() => {
      if (!open) {
        const startDate = value || allowedDates?.[0] || (today >= min && today <= max ? today : min);
        setCursor(startDate < min ? min : startDate > max ? max : startDate);
        const anchor = root.current;
        if (anchor?.closest(".workspace")) {
          const dialog = anchor.closest("dialog")?.getBoundingClientRect();
          const left = dialog ? dialog.left + 13 : 14;
          const right = dialog ? dialog.right - 13 : window.innerWidth - 14;
          const width = Math.min(325, right - left);
          const x = anchor.getBoundingClientRect().left;
          setPlacement({ width, insetInlineStart: Math.max(left, Math.min(x, right - width)) - x });
        }
      }
      setOpen(!open);
    }}><span id={id + "-value"}>{value ? showDate(value) : "Elegir fecha"}</span><CalendarDays size={18} aria-hidden="true" /></button>}
    {visible && <div id={id + "-calendar"} className="portal-calendar-popup" style={inline ? undefined : placement} role="group" aria-labelledby={id + "-label"}>
      <div className="portal-calendar-nav">
        <button type="button" className="portal-icon-button" aria-label="Mes anterior" disabled={offset <= 0} onClick={() => changeMonth(year, month - 1)}><ChevronLeft size={18} /></button>
        <PortalSelect label="Mes" value={String(month)} options={monthOptions} onChange={(value) => changeMonth(year, Number(value))} />
        <PortalSelect label="Año" value={String(year)} options={years.map((value) => ({ value, label: value }))} onChange={(value) => changeMonth(Number(value), month)} />
        <button type="button" className="portal-icon-button" aria-label="Mes siguiente" disabled={first >= maxMonth} onClick={() => changeMonth(year, month + 1)}><ChevronRight size={18} /></button>
      </div>
      <div className="portal-calendar-grid" aria-label={`${months[month - 1]} ${year}`}>
        {weekdays.map((day) => <span className="portal-weekday" key={day} aria-hidden="true">{day}</span>)}
        {Array.from({ length: start }, (_, index) => <span key={"blank-" + index} />)}
        {Array.from({ length: count }, (_, index) => {
          const date = first + "-" + pad(index + 1);
          const allowed = isAllowed(date);
          return <button key={date} type="button" className="portal-day" data-day={date} tabIndex={date === currentDay ? 0 : -1} aria-label={showDate(date)} aria-current={date === today ? "date" : undefined} aria-pressed={date === value && allowed} aria-disabled={!allowed} onKeyDown={(event) => moveDate(event, date)} onClick={() => {
            if (!allowed) return;
            setCursor(date); onChange(date); if (!inline) close();
          }}>{index + 1}</button>;
        })}
      </div>
      {clearable && value && <button type="button" className="button button-text button-small" onClick={() => { onChange(""); close(); }}>Quitar fecha</button>}
    </div>}
    {error && <p id={id + "-error"} className="portal-field-error">{error}</p>}
  </div>;
}

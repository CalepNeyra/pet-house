"use client";

import { Check, Circle, Eye, EyeOff } from "lucide-react";
import { useId, useState } from "react";
import { api, roleLabel, showDateTime, type User } from "@/lib/api";
import { ActionForm, type Run } from "./panel-ui";
import { PrivatePicture, photoUrl } from "./client-portal/photos";

export type ProfileDetails = User & { phone: string | null; address: string | null; hasLocalPassword: boolean; providers: string[]; createdAt?: string };

export function ProfileBanner({ user, endpoint, subtitle }: { user: User; endpoint: string; subtitle?: string }) {
  const initials = user.name.trim().split(/\s+/).slice(0, 2).map((word) => Array.from(word)[0]).join("").toLocaleUpperCase("es-PE") || "P";
  return <section className="profile-banner">
    <span className="portal-avatar" aria-hidden="true"><PrivatePicture src={photoUrl(endpoint, user.photo)} fallback={initials} /></span>
    <div className="profile-banner-copy"><p className="section-label">{roleLabel[user.role]}</p><h2>{user.name}</h2><p>{user.email}</p>
      {subtitle && <p>{subtitle}</p>}
    </div>
    <span className={"status " + (user.active ? "status-completed" : "status-cancelled")}>{user.active ? "Cuenta activa" : "Cuenta inactiva"}</span>
  </section>;
}

export function AccountFacts({ user }: { user: Pick<ProfileDetails, "email" | "role" | "active" | "createdAt"> }) {
  return <dl className="portal-facts">
    <div><dt>Correo</dt><dd>{user.email}</dd></div>
    <div><dt>Rol de la cuenta</dt><dd>{roleLabel[user.role]}</dd></div>
    {user.createdAt && <div><dt>Registro de la cuenta</dt><dd><time dateTime={user.createdAt}>{showDateTime(user.createdAt)}</time></dd></div>}
  </dl>;
}

function PasswordField({ name, label, current = false, onChange, description }: {
  name: string; label: string; current?: boolean; onChange?: (value: string) => void; description?: string;
}) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  return <div className="portal-password-field">
    <label htmlFor={id}>{label}</label>
    <div>
      <input id={id} name={name} type={visible ? "text" : "password"} autoComplete={current ? "current-password" : "new-password"}
        minLength={current ? undefined : 8} maxLength={72} aria-describedby={description} required onChange={(event) => onChange?.(event.target.value)} />
      <button type="button" aria-label={(visible ? "Ocultar " : "Mostrar ") + label.toLocaleLowerCase("es-PE")} aria-controls={id} onClick={() => setVisible(!visible)}>
        {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
      </button>
    </div>
  </div>;
}

export function PasswordChange({ endpoint, run, busy }: { endpoint: string; run: Run; busy: boolean }) {
  const [next, setNext] = useState("");
  const [check, setCheck] = useState("");
  const [revision, restart] = useState(0);
  const id = useId();
  const rules = [
    ["Al menos 8 caracteres", next.length >= 8],
    ["Como máximo 72 bytes", next.length > 0 && new TextEncoder().encode(next).length <= 72],
    ["La confirmación coincide", next.length > 0 && next === check],
  ] as const;
  return <ActionForm key={revision} busy={busy} run={run} label="Actualizar contraseña" success="Contraseña actualizada." onSave={async (data) => {
    const currentPassword = String(data.get("currentPassword"));
    const newPassword = String(data.get("newPassword"));
    if (newPassword !== data.get("confirmPassword")) throw new Error("La nueva contraseña y su confirmación deben coincidir.");
    if (newPassword.length < 8 || new TextEncoder().encode(newPassword).length > 72) throw new Error("Revisa los requisitos de la nueva contraseña.");
    await api(endpoint, "PUT", { currentPassword, newPassword });
    setNext(""); setCheck(""); restart((value) => value + 1);
  }}>
    <PasswordField name="currentPassword" label="Contraseña actual" current />
    <PasswordField name="newPassword" label="Nueva contraseña" onChange={setNext} description={id} />
    <PasswordField name="confirmPassword" label="Confirmar contraseña" onChange={setCheck} description={id} />
    <ul id={id} className="profile-password-rules">{rules.map(([title, met]) => <li key={title} data-met={met}>
      {met ? <Check size={14} aria-hidden="true" /> : <Circle size={11} aria-hidden="true" />}<span className="sr-only">{met ? "Cumplido: " : "Pendiente: "}</span>{title}
    </li>)}</ul>
  </ActionForm>;
}

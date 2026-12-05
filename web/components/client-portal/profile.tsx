"use client";

import { Eye, EyeOff } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { api, type User } from "@/lib/api";
import { ActionForm, Block, field, type Run } from "../panel-ui";
import { PortalHeading, useClientPortal } from "./shell";

export function PasswordField({ name, label, current = false }: { name: string; label: string; current?: boolean }) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  return <div className="portal-password-field">
    <label htmlFor={id}>{label}</label>
    <div>
      <input id={id} name={name} type={visible ? "text" : "password"} autoComplete={current ? "current-password" : "new-password"} minLength={current ? undefined : 8} maxLength={72} required />
      <button type="button" aria-label={`${visible ? "Ocultar" : "Mostrar"} ${label.toLocaleLowerCase("es-PE")}`} aria-controls={id} onClick={() => setVisible((value) => !value)}>{visible ? <EyeOff size={19} aria-hidden="true" /> : <Eye size={19} aria-hidden="true" />}</button>
    </div>
  </div>;
}

export function ClientProfile() {
  const { user, updateUser, report } = useClientPortal();
  const [localPassword, setLocalPassword] = useState<boolean>();
  const [lookupError, setLookupError] = useState("");
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    api<User & { hasLocalPassword: boolean }>("/auth/profile", "GET", undefined, controller.signal)
      .then((profile) => { if (!controller.signal.aborted) setLocalPassword(profile.hasLocalPassword); })
      .catch((failure) => { if (!controller.signal.aborted) setLookupError(report(failure)); });
    return () => controller.abort();
  }, [revision, report]);

  const run: Run = async (action, message) => {
    if (busy) return false;
    setBusy(true); setError(""); setNotice("");
    try { await action(); setNotice(message); return true; }
    catch (failure) { setError(report(failure)); return false; }
    finally { setBusy(false); }
  };

  return <>
    <PortalHeading title="Mi perfil" description="Consulta los datos de tu cuenta y actualiza tu nombre." />
    {error && <p className="feedback error" role="alert">{error}</p>}
    {notice && <p className="feedback success" role="status">{notice}</p>}
    <div className="portal-columns">
      <Block title="Datos personales"><dl className="portal-facts"><div><dt>Correo electrónico</dt><dd>{user.email}</dd></div><div><dt>Tipo de cuenta</dt><dd>Cliente</dd></div></dl>
        <ActionForm busy={busy} run={run} label="Guardar nombre" success="Nombre actualizado." onSave={async (data) => {
          updateUser(await api<User>("/auth/profile", "PUT", { name: field(data, "name") }));
        }}><label>Nombre completo<input name="name" defaultValue={user.name} autoComplete="name" minLength={2} maxLength={100} required /></label></ActionForm>
      </Block>
      <Block title="Acceso a tu cuenta">
        {lookupError ? <p className="feedback error" role="alert">{lookupError} <button type="button" className="button button-outline button-small" onClick={() => { setLookupError(""); setRevision(revision + 1); }}>Reintentar</button></p>
          : localPassword === undefined ? <p role="status">Consultando método de acceso…</p>
          : localPassword ? <ActionForm busy={busy} run={run} label="Cambiar contraseña" success="Contraseña actualizada." reset onSave={async (data) => {
            const currentPassword = String(data.get("currentPassword") ?? "");
            const newPassword = String(data.get("newPassword") ?? "");
            if (newPassword !== data.get("confirmPassword")) throw new Error("Las contraseñas nuevas deben coincidir.");
            await api("/auth/password", "PUT", { currentPassword, newPassword });
          }}>
            <PasswordField name="currentPassword" label="Contraseña actual" current />
            <PasswordField name="newPassword" label="Nueva contraseña" />
            <PasswordField name="confirmPassword" label="Confirmación de contraseña" />
          </ActionForm> : <p>Tu cuenta usa un proveedor externo. Gestiona la contraseña desde ese proveedor.</p>}
      </Block>
    </div>
  </>;
}

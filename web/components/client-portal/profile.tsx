"use client";

import { UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { api, type User } from "@/lib/api";
import { ActionForm, Block, field, optional, type Run } from "../panel-ui";
import { encodedPhoto, PhotoPicker, photoUrl } from "./photos";
import { PortalHeading, useClientPortal } from "./shell";
import { AccountFacts, PasswordChange, ProfileBanner, type ProfileDetails } from "../profile-card";

export function ClientProfile() {
  const { user, updateUser, report } = useClientPortal();
  type Profile = ProfileDetails;
  const [profile, setProfile] = useState<Profile>();
  const [selection, choose] = useState<File | null>();
  const [lookupError, setLookupError] = useState("");
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    api<Profile>("/auth/profile", "GET", undefined, controller.signal)
      .then((profile) => { if (!controller.signal.aborted) setProfile(profile); })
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
    <PortalHeading title="Mi perfil" description="Actualiza tu información personal y administra el acceso a tu cuenta." />
    {error && <p className="feedback error" role="alert">{error}</p>}
    {notice && <p className="feedback success" role="status">{notice}</p>}
    {lookupError && <p className="feedback error" role="alert">{lookupError} <button type="button" className="button button-outline button-small" onClick={() => { setLookupError(""); setRevision(revision + 1); }}>Reintentar</button></p>}
    <ProfileBanner user={profile ?? user} endpoint="/auth/profile/photo" />
    <div className="profile-panels">
      <Block title="Datos personales">
        <AccountFacts user={profile ?? user} />
        {profile ? <ActionForm busy={busy} run={run} label="Guardar cambios" success="Tu perfil se actualizó." onSave={async (data) => {
          const saved = await api<Pick<Profile, "id" | "name" | "email" | "role" | "active" | "phone" | "address" | "photo">>("/auth/profile", "PUT", {
            name: field(data, "name"), phone: optional(data, "phone"), address: optional(data, "address"), image: await encodedPhoto(selection),
          });
          updateUser(saved); setProfile({ ...profile, ...saved }); choose(undefined);
        }}>
          <PhotoPicker existing={photoUrl("/auth/profile/photo", profile.photo)} selection={selection} choose={choose} fallback={<UserRound size={27} aria-hidden="true" />} />
          <label>Nombre completo<input name="name" defaultValue={profile.name} autoComplete="name" minLength={2} maxLength={100} required /></label>
          <label>Teléfono (opcional)<input type="tel" name="phone" defaultValue={profile.phone ?? ""} autoComplete="tel" maxLength={40} /></label>
          <label>Dirección (opcional)<input name="address" defaultValue={profile.address ?? ""} autoComplete="street-address" maxLength={250} /></label>
        </ActionForm> : !lookupError && <p role="status">Cargando datos personales…</p>}
      </Block>
      <Block title="Acceso a tu cuenta">
        {profile && <p className="portal-profile-provider">{profile.providers.includes("google") ? "Cuenta vinculada con Google" :
          profile.hasLocalPassword ? "Cuenta con correo y contraseña" : "Cuenta con proveedor externo"}</p>}
        {!profile ? !lookupError && <p role="status">Consultando método de acceso…</p>
          : profile.hasLocalPassword ? <PasswordChange endpoint="/auth/password" busy={busy} run={run} /> : <p>Tu cuenta usa un proveedor externo. Gestiona la contraseña desde ese proveedor.</p>}
      </Block>
    </div>
  </>;
}

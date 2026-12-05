"use client";

import { CalendarDays, ClipboardList, Home, PawPrint, Stethoscope, Syringe, UserRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { ApiError, api, errorMessage, type Appointment, type Pet, type User } from "@/lib/api";
import { vetPaths } from "@/lib/vet-portal";
import { PortalLoading, PrivatePortal } from "../private-portal";
import type { Run } from "../panel-ui";
import { WorkspaceError } from "../workspace-controls";

const sections = [
  ["Inicio", vetPaths.home, Home], ["Mi agenda", vetPaths.agenda, CalendarDays], ["Pacientes", vetPaths.patients, PawPrint],
  ["Consultas", vetPaths.consultations, Stethoscope], ["Historial clínico", vetPaths.history, ClipboardList],
  ["Vacunación", vetPaths.vaccines, Syringe], ["Mi perfil", vetPaths.profile, UserRound],
] as const;

async function readCare(signal?: AbortSignal) {
  const [profile, patients, visits] = await Promise.all([
    api<User & { specialty: string; hasLocalPassword: boolean; createdAt: string }>("/vet/profile", "GET", undefined, signal),
    api<Pet[]>("/pets", "GET", undefined, signal), api<Appointment[]>("/appointments", "GET", undefined, signal),
  ]);
  return { profile, patients, visits };
}

type Draft = { diagnosis: string; treatment: string; instructions: string; notes: string };
const VetContext = createContext<(Awaited<ReturnType<typeof readCare>> & {
  run: Run; busy: boolean; drafts: Map<string, Draft>;
}) | null>(null);

export function useVetPortal() {
  const state = useContext(VetContext);
  if (!state) throw new Error("El portal requiere una sesión veterinaria.");
  return state;
}

export function VetPortal({ viewer, children }: { viewer: User; children: ReactNode }) {
  const router = useRouter();
  const [data, setData] = useState<Awaited<ReturnType<typeof readCare>>>();
  const [revision, retry] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const saving = useRef(false);
  const drafts = useRef(new Map<string, Draft>());
  const report = useCallback((failure: unknown) => {
    if (failure instanceof ApiError && failure.status === 401) router.replace("/ingresar");
    return errorMessage(failure);
  }, [router]);

  useEffect(() => {
    const controller = new AbortController();
    readCare(controller.signal).then((next) => { if (!controller.signal.aborted) setData(next); })
      .catch((failure) => { if (!controller.signal.aborted) setError(report(failure)); });
    return () => controller.abort();
  }, [report, revision]);

  const run: Run = async (action, message) => {
    if (saving.current) return false;
    saving.current = true; setBusy(true); setError(""); setNotice("");
    try {
      await action();
      setNotice(message);
      try { setData(await readCare()); } catch (failure) {
        report(failure); setError("El cambio se guardó. Actualiza los datos antes de continuar."); setData(undefined);
      }
      return true;
    } catch (failure) { setError(report(failure)); return false; }
    finally { saving.current = false; setBusy(false); }
  };

  async function logout() {
    setSigningOut(true);
    try { await api("/auth/logout", "POST"); router.replace("/ingresar"); }
    catch (failure) { setError(report(failure)); setSigningOut(false); }
  }

  return <PrivatePortal title="Área veterinaria" label="Portal del veterinario" home={vetPaths.home} profileHref={vetPaths.profile}
    sections={sections} viewer={data?.profile ?? viewer} signingOut={signingOut} logout={logout} className="vet-portal workspace" collapsible>
    {error && <div className="feedback error" role="alert"><span>{error}</span>{!data && <button type="button" className="button button-outline" onClick={() => { setError(""); retry((value) => value + 1); }}>Actualizar datos</button>}</div>}
    {notice && <p className="feedback success" role="status">{notice}</p>}
    {data ? <WorkspaceError.Provider value={error}><VetContext.Provider value={{ ...data, run, busy, drafts: drafts.current }}>{children}</VetContext.Provider></WorkspaceError.Provider> : !error && <PortalLoading label="Cargando tu agenda y tus pacientes…" />}
  </PrivatePortal>;
}

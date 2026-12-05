"use client";

import { BarChart3, CalendarDays, CheckCircle2, CircleAlert, Clock3, Home, Inbox, PawPrint, Settings, Stethoscope, UserRound, Users, BriefcaseMedical, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { ApiError, api, errorMessage, type User } from "@/lib/api";
import { adminPath } from "@/lib/admin-portal";
import { PortalLoading, PrivatePortal } from "../private-portal";
import type { Run } from "../panel-ui";
import { WorkspaceError } from "../workspace-controls";

const sections = [
  ["Inicio", "", Home], ["Gestión de citas", "citas", CalendarDays], ["Veterinarios", "veterinarios", Stethoscope],
  ["Clientes", "clientes", Users], ["Mascotas", "mascotas", PawPrint], ["Servicios", "servicios", BriefcaseMedical],
  ["Horarios", "horarios", Clock3], ["Reportes", "reportes", BarChart3], ["Consultas recibidas", "consultas", Inbox],
  ["Configuración", "configuracion", Settings], ["Mi perfil", "perfil", UserRound],
] as const;

const context = createContext<{ run: Run; busy: boolean; revision: number; report: (error: unknown) => string; updateViewer: (user: User) => void } | null>(null);
export function useAdmin() {
  const value = useContext(context);
  if (!value) throw new Error("Se requiere una sesión administrativa.");
  return value;
}

export function AdminPortal({ initialViewer, children }: { initialViewer: User; children: ReactNode }) {
  const router = useRouter();
  const [viewer, updateViewer] = useState(initialViewer);
  const [revision, refresh] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  const report = useCallback((failure: unknown) => {
    if (failure instanceof ApiError && failure.status === 401) router.replace("/ingresar");
    return errorMessage(failure);
  }, [router]);

  const run: Run = async (action, message) => {
    if (saving.current) return false;
    saving.current = true; setBusy(true); setError(""); setNotice("");
    try {
      await action();
      setNotice(message);
      refresh((current) => current + 1);
      return true;
    } catch (failure) {
      setError(report(failure));
      return false;
    } finally {
      saving.current = false; setBusy(false);
    }
  };

  return <PrivatePortal title="Administración" label="Portal administrativo" home={adminPath("")} profileHref={adminPath("perfil")}
    viewer={viewer} signingOut={busy} logout={() => void run(async () => {
      await api("/auth/logout", "POST");
      router.replace("/ingresar");
    }, "Sesión cerrada.")} className="admin-portal workspace" collapsible sections={sections.map(([label, section, Icon]) => [label, adminPath(section), Icon])}>
    <context.Provider value={{ run, busy, report, revision, updateViewer }}>
      {error && <div className="feedback error workspace-alert" role="alert"><CircleAlert size={17} aria-hidden="true" /><p>{error}</p><button type="button" onClick={() => setError("")} aria-label="Cerrar aviso"><X size={17} /></button></div>}
      {notice && <div className="feedback success workspace-alert" role="status"><CheckCircle2 size={17} aria-hidden="true" /><p>{notice}</p><button type="button" onClick={() => setNotice("")} aria-label="Cerrar confirmación"><X size={17} /></button></div>}
      <WorkspaceError.Provider value={error}>{children}</WorkspaceError.Provider>
    </context.Provider>
  </PrivatePortal>;
}

type Result<T> = { data?: T; error?: string; reload: () => void };
export function useResource<T>(path: string): Result<T> {
  const { report, revision } = useAdmin();
  const [refresh, setRefresh] = useState(0);
  const [result, setResult] = useState<{ path: string; data?: T; error?: string }>();
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    api<T>(path, "GET", undefined, controller.signal)
      .then((data) => { if (!controller.signal.aborted) setResult({ path, data }); })
      .catch((error) => { if (!controller.signal.aborted) setResult((current) => ({ path, data: current?.path === path ? current.data : undefined, error: report(error) })); });
    return () => controller.abort();
  }, [path, report, revision, refresh]);
  return { ...(result?.path === path ? result : {}), reload: () => setRefresh((current) => current + 1) };
}

export function Resource<T>({ result, children }: { result: Result<T>; children: (data: T) => ReactNode }) {
  return <>
    {result.error && <div className="feedback error" role="alert"><p>{result.error}</p><button type="button" className="button button-outline button-small" onClick={result.reload}>Reintentar</button></div>}
    {result.data !== undefined ? children(result.data) : !result.error && <PortalLoading label="Consultando datos de la clínica…" />}
  </>;
}

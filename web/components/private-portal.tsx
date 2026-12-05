"use client";

import { ChevronDown, LogOut, Menu, PanelLeftClose, PanelLeftOpen, UserRound, X, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import type { User } from "@/lib/api";
import { Brand } from "./brand";
import { PrivatePicture, photoUrl } from "./client-portal/photos";

export type PortalNavigation = ReadonlyArray<readonly [string, string, LucideIcon]>;

export function PrivatePortal({ title, label, home, profileHref, sections, viewer, signingOut, logout, children, className = "", collapsible = false }: {
  title: string; label: string; home: string; profileHref: string; sections: PortalNavigation; viewer?: User;
  signingOut: boolean; logout: () => void; children: ReactNode; className?: string; collapsible?: boolean;
}) {
  const pathname = usePathname();
  const navigation = useId();
  const [menuPath, setMenuPath] = useState<string | null>(null);
  const [compact, setCompact] = useState(false);
  const menu = menuPath === pathname;
  const profile = useRef<HTMLDetailsElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    function dismiss(event: PointerEvent) {
      if (event.target instanceof Node && profile.current?.open && !profile.current.contains(event.target)) profile.current.open = false;
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, []);

  const signOut = <button type="button" className="portal-nav-item" onClick={logout} disabled={signingOut} title="Cerrar sesión"><LogOut size={18} aria-hidden="true" /><span>{signingOut ? "Cerrando sesión…" : "Cerrar sesión"}</span></button>;
  const photoEndpoint = viewer?.role === "ADMIN" ? "/admin/users/" + encodeURIComponent(viewer.id) + "/photo" : viewer?.role === "VET" ? "/vet/profile/photo" : "/auth/profile/photo";
  const photo = viewer && photoUrl(photoEndpoint, viewer.photo);
  const initial = Array.from(viewer?.name.trim() ?? "")[0]?.toLocaleUpperCase("es-PE") || "P";
  return <div className={`client-portal ${className}`.trim()} data-compact={collapsible && compact}>
    <aside className="portal-sidebar">
      <div className="portal-sidebar-head">
        <Brand />
        <button ref={trigger} type="button" className="button button-outline portal-menu-toggle" aria-expanded={menu} aria-controls={navigation} aria-label={menu ? "Cerrar navegación" : "Abrir navegación"} onClick={() => setMenuPath(menu ? null : pathname)}>
          {menu ? <X size={21} aria-hidden="true" /> : <Menu size={21} aria-hidden="true" />}
        </button>
      </div>
      <nav id={navigation} aria-label={label} data-open={menu} onKeyDown={(event) => { if (event.key === "Escape" && menu) { setMenuPath(null); trigger.current?.focus(); } }}>
        {sections.map(([text, href, Icon]) => <Link key={href} className="portal-nav-item" href={href} title={compact ? text : undefined} aria-current={pathname === href ? "page" : pathname.startsWith(href + "/") && href !== home ? "location" : undefined} onClick={() => setMenuPath(null)}>
          <Icon size={18} aria-hidden="true" /><span>{text}</span>
        </Link>)}
        {viewer && <div className="portal-signout">{signOut}</div>}
      </nav>
    </aside>
    <div className="portal-workspace">
      <header className="portal-topbar">
        <div className="portal-topbar-title">{collapsible && <button className="button button-outline button-small workspace-sidebar-toggle" type="button" aria-controls={navigation} aria-expanded={!compact} aria-label={compact ? "Expandir menú lateral" : "Contraer menú lateral"} onClick={() => setCompact(!compact)}>
          {compact ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
        </button>}<span>{title}</span></div>
        {viewer && <details className="portal-menu portal-user" key={pathname} ref={profile} onKeyDown={(event) => {
          if (event.key === "Escape" && event.currentTarget.open) {
            event.currentTarget.open = false;
            event.currentTarget.querySelector("summary")?.focus();
          }
        }}>
          <summary><span className="portal-avatar" aria-hidden="true"><PrivatePicture src={photo} fallback={initial} /></span><span>{viewer.name}</span><ChevronDown size={16} aria-hidden="true" /></summary>
          <div className="portal-dropdown"><Link href={profileHref} className="portal-nav-item" onClick={() => { if (profile.current) profile.current.open = false; }}>
            {photo ? <span className="portal-avatar portal-avatar-menu" aria-hidden="true"><PrivatePicture src={photo} fallback={initial} /></span> : <UserRound size={18} aria-hidden="true" />} Mi perfil</Link>{signOut}</div>
        </details>}
      </header>
      <main id="contenido" className="portal-content">{children}</main>
    </div>
  </div>;
}

export function PortalHeading({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return <header className="portal-heading"><div><h1>{title}</h1>{description && <p>{description}</p>}</div>{action}</header>;
}

export function PortalLoading({ label }: { label: string }) {
  return <div className="portal-loading" role="status"><span>{label}</span><div aria-hidden="true" /><div aria-hidden="true" /></div>;
}

"use client";

import { ChevronDown, LogOut, Menu, UserRound, X, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import type { User } from "@/lib/api";
import { Brand } from "./brand";

export type PortalNavigation = ReadonlyArray<readonly [string, string, LucideIcon]>;

export function PrivatePortal({ title, label, home, profileHref, sections, viewer, signingOut, logout, children, className = "" }: {
  title: string; label: string; home: string; profileHref: string; sections: PortalNavigation; viewer?: User;
  signingOut: boolean; logout: () => void; children: ReactNode; className?: string;
}) {
  const pathname = usePathname();
  const navigation = useId();
  const [menuPath, setMenuPath] = useState<string | null>(null);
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

  const signOut = <button type="button" className="portal-nav-item" onClick={logout} disabled={signingOut}><LogOut size={18} aria-hidden="true" /> {signingOut ? "Cerrando sesión…" : "Cerrar sesión"}</button>;
  return <div className={`client-portal ${className}`.trim()}>
    <aside className="portal-sidebar">
      <div className="portal-sidebar-head">
        <Brand />
        <button ref={trigger} type="button" className="button button-outline portal-menu-toggle" aria-expanded={menu} aria-controls={navigation} aria-label={menu ? "Cerrar navegación" : "Abrir navegación"} onClick={() => setMenuPath(menu ? null : pathname)}>
          {menu ? <X size={21} aria-hidden="true" /> : <Menu size={21} aria-hidden="true" />}
        </button>
      </div>
      <nav id={navigation} aria-label={label} data-open={menu} onKeyDown={(event) => { if (event.key === "Escape" && menu) { setMenuPath(null); trigger.current?.focus(); } }}>
        {sections.map(([text, href, Icon]) => <Link key={href} className="portal-nav-item" href={href} aria-current={pathname === href ? "page" : pathname.startsWith(href + "/") && href !== home ? "location" : undefined} onClick={() => setMenuPath(null)}>
          <Icon size={18} aria-hidden="true" /> {text}
        </Link>)}
        {viewer && <div className="portal-signout">{signOut}</div>}
      </nav>
    </aside>
    <div className="portal-workspace">
      <header className="portal-topbar">
        <span>{title}</span>
        {viewer && <details className="portal-menu portal-user" key={pathname} ref={profile} onKeyDown={(event) => {
          if (event.key === "Escape" && event.currentTarget.open) {
            event.currentTarget.open = false;
            event.currentTarget.querySelector("summary")?.focus();
          }
        }}>
          <summary><span className="portal-avatar" aria-hidden="true">{Array.from(viewer.name.trim())[0]?.toLocaleUpperCase("es-PE") || "P"}</span><span>{viewer.name}</span><ChevronDown size={16} aria-hidden="true" /></summary>
          <div className="portal-dropdown"><Link href={profileHref} className="portal-nav-item" onClick={() => { if (profile.current) profile.current.open = false; }}><UserRound size={18} aria-hidden="true" /> Mi perfil</Link>{signOut}</div>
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

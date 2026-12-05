"use client";

import { CalendarDays, ChevronDown, Menu, UserRound, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { bookingLabel, mainLinks, portalLinks } from "@/lib/site-links";
import { BookingButton } from "./booking-auth-modal";

type MenuName = "account" | "mobile";

function SectionLinks({ pathname, onSelect }: { pathname: string; onSelect?: () => void }) {
  return mainLinks.map(({ href, label }) => (
    <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined} onClick={onSelect}>
      {label}
    </Link>
  ));
}

function PortalLinks({ onSelect }: { onSelect: () => void }) {
  return portalLinks.map(({ href, label }) => <Link key={href} href={href} onClick={onSelect}>{label}</Link>);
}

export function PublicNavigation() {
  const pathname = usePathname();
  return <NavigationContent key={pathname} pathname={pathname} />;
}

function NavigationContent({ pathname }: { pathname: string }) {
  const [menu, setMenu] = useState<MenuName | null>(null);
  const actions = useRef<HTMLDivElement>(null);
  const accountTrigger = useRef<HTMLButtonElement>(null);
  const mobileTrigger = useRef<HTMLButtonElement>(null);
  const close = () => setMenu(null);

  function toggle(name: MenuName) {
    setMenu((current) => current === name ? null : name);
  }

  useEffect(() => {
    if (!menu) return;
    const trigger = menu === "account" ? accountTrigger : mobileTrigger;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenu(null);
        trigger.current?.focus();
      }
    }
    function onPointerDown(event: PointerEvent) {
      if (event.target instanceof Node && !actions.current?.contains(event.target)) setMenu(null);
    }

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [menu]);

  const accountOpen = menu === "account";
  const mobileOpen = menu === "mobile";

  return (
    <>
      <nav className="public-nav" aria-label="Navegación principal">
        <SectionLinks pathname={pathname} onSelect={close} />
      </nav>
      <div className="header-actions" ref={actions}>
        <div className="desktop-account">
          <button
            type="button"
            className="button button-text account-toggle"
            aria-expanded={accountOpen}
            aria-controls="header-account-links"
            onClick={() => toggle("account")}
            ref={accountTrigger}
          >
            <UserRound size={17} aria-hidden="true" />
            <span>Mi cuenta</span>
            <ChevronDown size={16} aria-hidden="true" />
          </button>
          <nav
            id="header-account-links"
            className="header-popup account-links"
            aria-label="Mi cuenta"
            data-open={accountOpen}
            inert={!accountOpen}
          >
            <PortalLinks onSelect={close} />
          </nav>
        </div>
        <BookingButton className="button button-primary header-book" onStart={close}>
          <CalendarDays size={17} aria-hidden="true" />
          <span>{bookingLabel}</span>
        </BookingButton>
        <button
          type="button"
          className="button button-outline mobile-menu-toggle"
          aria-label={mobileOpen ? "Cerrar menú" : "Abrir menú"}
          aria-expanded={mobileOpen}
          aria-controls="header-mobile-links"
          onClick={() => toggle("mobile")}
          ref={mobileTrigger}
        >
          {mobileOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
        </button>
        <nav
          id="header-mobile-links"
          className="header-popup mobile-menu-links"
          aria-label="Navegación móvil"
          data-open={mobileOpen}
          inert={!mobileOpen}
        >
          <div className="mobile-section-links">
            <SectionLinks pathname={pathname} onSelect={() => {
              close();
              mobileTrigger.current?.focus({ preventScroll: true });
            }} />
          </div>
          <div className="mobile-menu-portal">
            <p>Mi cuenta</p>
            <PortalLinks onSelect={close} />
          </div>
        </nav>
      </div>
    </>
  );
}

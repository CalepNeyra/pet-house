"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

export function PublicMotion() {
  const pathname = usePathname();
  useEffect(() => {
    const root = document.getElementById("contenido");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!root || reduced.matches || !("IntersectionObserver" in window)) return;

    const seen = new WeakSet<HTMLElement>();
    const pending = new Set<HTMLElement>();

    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const item = entry.target as HTMLElement;
        item.dataset.revealState = "visible";
        observer.unobserve(item);
        pending.delete(item);
      }
    }, { rootMargin: "0px 0px -20px", threshold: .08 });

    function registerItems() {
      root?.querySelectorAll<HTMLElement>("[data-reveal]").forEach((item) => {
        if (seen.has(item)) return;
        seen.add(item);
        // Keep items that have already painted within the viewport visible.
        if (item.getBoundingClientRect().top < window.innerHeight + 8) return;
        item.dataset.revealState = "waiting";
        pending.add(item);
        observer.observe(item);
      });
    }

    const mutations = new MutationObserver(registerItems);
    registerItems();
    mutations.observe(root, { childList: true, subtree: true });

    function revealImmediately() {
      mutations.disconnect();
      observer.disconnect();
      for (const item of pending) delete item.dataset.revealState;
      pending.clear();
    }

    function onPreferenceChange(event: MediaQueryListEvent) {
      if (event.matches) revealImmediately();
    }

    reduced.addEventListener("change", onPreferenceChange);
    return () => {
      reduced.removeEventListener("change", onPreferenceChange);
      revealImmediately();
    };
  }, [pathname]);

  return null;
}

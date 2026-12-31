import { useLayoutEffect } from "react";
import type { Language } from "../i18n/translations";

export function useBoardWriting(language: Language, homeVisible: boolean) {
  useLayoutEffect(() => {
    if (!homeVisible || !("IntersectionObserver" in window) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const groups = Array.from(document.querySelectorAll<HTMLElement>("[data-writing-group]"));
    let nextStart = 0;
    const observer = new IntersectionObserver(entries => {
      const ordered = entries.filter(entry => entry.isIntersecting).sort((a, b) =>
        a.target === b.target ? 0 : a.target.compareDocumentPosition(b.target) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);
      for (const entry of ordered) {
        if (!entry.isIntersecting) continue;
        const group = entry.target as HTMLElement;
        const now = performance.now();
        const start = Math.max(now, nextStart);
        group.style.setProperty("--group-delay", (start - now) + "ms");
        nextStart = start + group.querySelectorAll("[data-writing]").length * 1150;
        entry.target.classList.add("writing-visible");
        observer.unobserve(entry.target);
      }
    }, { threshold: 0.12 });
    for (const group of groups) {
      group.querySelectorAll<HTMLElement>("[data-writing]").forEach((element, index) => {
        element.style.setProperty("--write-order", String(index));
      });
      group.classList.add("writing-ready");
      observer.observe(group);
    }
    return () => {
      observer.disconnect();
      for (const group of groups) {
        group.classList.remove("writing-ready", "writing-visible");
        group.style.removeProperty("--group-delay");
        group.querySelectorAll<HTMLElement>("[data-writing]").forEach(element => {
          element.style.removeProperty("--write-order");
        });
      }
    };
  }, [language, homeVisible]);
}

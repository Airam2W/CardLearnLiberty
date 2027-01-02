import { useLayoutEffect } from "react";
import type { Language } from "../i18n/translations";

export function useBoardWriting(language: Language, homeVisible: boolean) {
  useLayoutEffect(() => {
    if (!homeVisible || !("IntersectionObserver" in window) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const words = Array.from(document.querySelectorAll<HTMLElement>("[data-writing]"));
    const observer = new IntersectionObserver(entries => {
      const visible = entries.filter(entry => entry.isIntersecting)
        .map(entry => entry.target as HTMLElement)
        .sort((a, b) => words.indexOf(a) - words.indexOf(b));
      visible.forEach((element, index) => {
        element.style.setProperty("--write-delay", Math.min(index, 3) * 1150 + "ms");
        element.classList.add("writing-visible");
        observer.unobserve(element);
      });
    }, { threshold: 0.01 });
    words.forEach(word => observer.observe(word));
    return () => {
      observer.disconnect();
      words.forEach(word => {
        word.classList.remove("writing-visible");
        word.style.removeProperty("--write-delay");
      });
    };
  }, [language, homeVisible]);
}

import { useState, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import { Moon, Sun } from "lucide-react";

const isDark = () => document.documentElement.classList.contains("dark");

/**
 * Interruptor de dos estados; la elección se guarda en el navegador (HU-25). El nuevo tema se expande en
 * círculo desde el botón (View Transitions); sin soporte o con «reducir movimiento» cambia al instante.
 */
export function ThemeToggle() {
  const [dark, setDark] = useState(isDark);

  function toggle(e: MouseEvent<HTMLButtonElement>) {
    const next = !dark;
    // Se guarda en el clic: la animación aplica el tema más tarde y una navegación inmediata perdería la elección.
    try {
      localStorage.setItem("tema", next ? "oscuro" : "claro");
    } catch {
      // Sin almacenamiento disponible: el tema cambia solo en esta visita.
    }
    const apply = () => {
      document.documentElement.classList.toggle("dark", next);
      flushSync(() => setDark(next));
    };

    if (!document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      apply();
      return;
    }
    const r = e.currentTarget.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    document
      .startViewTransition(apply)
      .ready.then(() => {
        document.documentElement.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          { duration: 550, easing: "ease-in-out", pseudoElement: "::view-transition-new(root)" },
        );
      })
      .catch(() => {
        // Transición omitida (por ejemplo, dos clics seguidos): el tema ya quedó aplicado.
      });
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={dark}
      aria-label="Tema oscuro"
      title={dark ? "Cambiar a tema claro" : "Cambiar a tema oscuro"}
      className="inline-flex size-11 items-center justify-center rounded-full hover:bg-surface"
    >
      {dark ? <Moon aria-hidden className="size-5" /> : <Sun aria-hidden className="size-5" />}
    </button>
  );
}

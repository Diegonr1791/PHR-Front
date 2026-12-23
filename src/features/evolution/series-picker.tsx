import { ChevronDown } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { latestOf } from "./chart";
import type { EvolutionSeries } from "./types";

type SeriesPickerProps = {
  series: EvolutionSeries[];
  /** Ids de los análisis que se ven en el gráfico. */
  visible: string[];
  onChange: (visible: string[]) => void;
};

/** Menú para elegir qué análisis se ven. Queda abierto mientras se marcan varios. */
export function SeriesPicker({ series, visible, onChange }: SeriesPickerProps) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const closeOutside = ({ target }: Event) => {
      if (!root.current?.contains(target as Node)) setOpen(false);
    };
    const closeOnEscape = ({ key }: KeyboardEvent) => {
      if (key !== "Escape") return;
      setOpen(false);
      trigger.current?.focus();
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  const ids = series.map(({ biomarker_id }) => biomarker_id);
  const outOfRange = series.filter((one) => latestOf(one).outOfRange);
  const toggle = (id: string) =>
    onChange(ids.filter((one) => (one === id ? !visible.includes(one) : visible.includes(one))));

  return (
    <div ref={root} className="relative shrink-0">
      <Button
        ref={trigger}
        variant="outline"
        className="bg-card px-4 font-normal"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(!open)}
      >
        {visible.length === ids.length
          ? "Todos los análisis"
          : `${visible.length} de ${ids.length} análisis`}
        <ChevronDown aria-hidden className={cn(open && "rotate-180")} />
      </Button>
      {open && (
        <div
          id={panelId}
          role="group"
          aria-label="Análisis que se ven en el gráfico"
          className="absolute top-full right-0 z-40 mt-1.5 w-[330px] rounded-lg border border-border bg-card py-3"
        >
          <div className="flex gap-5 px-4 pb-2">
            <Shortcut onClick={() => onChange(ids)}>Todos</Shortcut>
            {outOfRange.length > 0 && (
              <Shortcut onClick={() => onChange(outOfRange.map((one) => one.biomarker_id))}>
                Fuera de referencia
              </Shortcut>
            )}
            <Shortcut onClick={() => onChange([])}>Ninguno</Shortcut>
          </div>
          <div className="max-h-[380px] overflow-y-auto">
            {series.map((one) => {
              const latest = latestOf(one);
              return (
                <label
                  key={one.biomarker_id}
                  className="flex cursor-pointer items-center gap-3 px-4 py-1.5 text-[15px] hover:bg-surface"
                >
                  <input
                    type="checkbox"
                    className="size-4 shrink-0 accent-primary"
                    checked={visible.includes(one.biomarker_id)}
                    onChange={() => toggle(one.biomarker_id)}
                  />
                  <span className="min-w-0 flex-1 truncate">{one.name}</span>
                  <span
                    aria-hidden
                    className={cn(
                      "text-sm whitespace-nowrap",
                      latest.outOfRange ? "text-destructive" : "text-muted-foreground",
                    )}
                  >
                    {latest.text}
                  </span>
                </label>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function Shortcut({ onClick, children }: { onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-sm text-sm font-semibold text-primary outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/40"
    >
      {children}
    </button>
  );
}

import { cn } from "@/lib/utils";

type ToggleGroupProps = {
  label: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
};

/** Botones unidos para elegir una sola opción. */
export function ToggleGroup({ label, options, value, onChange }: ToggleGroupProps) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex shrink-0 self-end rounded-md border border-border bg-card"
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={cn(
            "h-11 px-[18px] whitespace-nowrap outline-none first:rounded-l-md last:rounded-r-md focus-visible:ring-[3px] focus-visible:ring-ring/40",
            option.value === value ? "bg-primary-tint font-semibold" : "hover:bg-surface",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

import { useSearchParams } from "react-router";

import { ToggleGroup } from "@/components/ui/toggle-group";

const TABS = [
  { value: "evolucion", label: "Evolución" },
  { value: "estudios", label: "Estudios" },
  { value: "medicacion", label: "Medicación" },
];

/** Las pestañas de Mi historia. La elegida va en la dirección. */
export function HistoryTabs({ value }: { value: "evolucion" | "estudios" | "medicacion" }) {
  const [, setParams] = useSearchParams();
  return (
    <div className="flex">
      <ToggleGroup
        label="Vista"
        options={TABS}
        value={value}
        onChange={(next) => setParams({ ver: next })}
      />
    </div>
  );
}

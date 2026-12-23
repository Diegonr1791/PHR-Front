import { useId, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { getErrorMessage } from "@/lib/api-error";

import { GROUPS } from "./review";
import type { Biomarker, Section } from "./types";
import { useCreateBiomarker } from "./use-studies";

const CREATE = "create";
const SECTIONS = GROUPS.filter((group): group is [Section, string] => group[0] !== "other");

type PickerProps = {
  catalog: Biomarker[];
  value: string | null;
  /** Nombre y unidad que se proponen si hay que crear el análisis. */
  suggestion: { name: string; unit: string };
  label: string;
  autoFocus?: boolean;
  onPick: (biomarker: Biomarker | null) => void;
};

/** Elegir a qué análisis del catálogo corresponde un valor, o crear uno propio. */
export function BiomarkerPicker({
  catalog,
  value,
  suggestion,
  label,
  autoFocus,
  onPick,
}: PickerProps) {
  const [creating, setCreating] = useState(false);

  if (creating) {
    return (
      <NewBiomarkerForm
        suggestion={suggestion}
        onCancel={() => setCreating(false)}
        onCreated={(biomarker) => {
          setCreating(false);
          onPick(biomarker);
        }}
      />
    );
  }
  return (
    <Select
      aria-label={label}
      value={value ?? ""}
      autoFocus={autoFocus}
      onChange={({ target }) => {
        if (target.value === CREATE) setCreating(true);
        else onPick(catalog.find((biomarker) => biomarker.id === target.value) ?? null);
      }}
    >
      <option value="">Elegir análisis</option>
      <option value={CREATE}>No está en la lista: agregarlo</option>
      {SECTIONS.map(([section, title]) => (
        <optgroup key={section} label={title}>
          {catalog
            .filter((biomarker) => biomarker.section === section)
            .map((biomarker) => (
              <option key={biomarker.id} value={biomarker.id}>
                {biomarker.name}
              </option>
            ))}
        </optgroup>
      ))}
    </Select>
  );
}

function NewBiomarkerForm({
  suggestion,
  onCancel,
  onCreated,
}: {
  suggestion: PickerProps["suggestion"];
  onCancel: () => void;
  onCreated: (biomarker: Biomarker) => void;
}) {
  const create = useCreateBiomarker();
  const [name, setName] = useState(suggestion.name);
  const [unit, setUnit] = useState(suggestion.unit);
  const [section, setSection] = useState<Section>("clinical_chemistry");
  const id = useId();

  return (
    <div
      role="group"
      aria-label="Análisis nuevo"
      className="flex flex-col gap-2 text-sm font-normal"
    >
      <label htmlFor={`${id}-name`}>Nombre del análisis</label>
      <Input
        id={`${id}-name`}
        className="h-10"
        maxLength={100}
        autoFocus
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      <label htmlFor={`${id}-unit`}>Unidad (si tiene)</label>
      <Input
        id={`${id}-unit`}
        className="h-10"
        maxLength={30}
        value={unit}
        onChange={(event) => setUnit(event.target.value)}
      />
      <label htmlFor={`${id}-section`}>Sección</label>
      <Select
        id={`${id}-section`}
        value={section}
        onChange={(event) => setSection(event.target.value as Section)}
      >
        {SECTIONS.map(([value, title]) => (
          <option key={value} value={value}>
            {title}
          </option>
        ))}
      </Select>
      {create.error && (
        <p role="alert" className="text-destructive">
          {getErrorMessage(create.error)}
        </p>
      )}
      <div className="flex gap-2">
        <Button
          size="sm"
          disabled={!name.trim() || create.isPending}
          onClick={() =>
            create.mutate({ name, section, canonical_unit: unit }, { onSuccess: onCreated })
          }
        >
          Agregar
        </Button>
        <Button variant="ghost" size="sm" onClick={onCancel}>
          Cancelar
        </Button>
      </div>
    </div>
  );
}

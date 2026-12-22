import { Checkbox } from "@/components/ui/checkbox";

import type { ConsentState } from "./consent";

type ConsentChecksProps = {
  value: ConsentState;
  onChange: (value: ConsentState) => void;
  termsVersion: string;
  error?: string;
};

/**
 * Los dos consentimientos obligatorios: términos, y tratamiento de datos de salud según la
 * Ley 25.326 con su procesamiento en Google Gemini.
 */
export function ConsentChecks({ value, onChange, termsVersion, error }: ConsentChecksProps) {
  return (
    <fieldset
      aria-describedby={error ? "consent-error" : undefined}
      className="flex flex-col gap-3.5 rounded-lg border border-border-subtle bg-surface p-4"
    >
      <legend className="px-1.5 text-[13px] font-semibold text-muted-foreground">
        Antes de continuar
      </legend>
      <label className="flex items-start gap-2.5 text-sm">
        <Checkbox
          checked={value.terms}
          onChange={(event) => onChange({ ...value, terms: event.target.checked })}
          aria-invalid={error && !value.terms ? true : undefined}
        />
        <span>
          Leí y acepto los Términos y condiciones, la Política de privacidad y el Aviso legal
          (versión {termsVersion}).
        </span>
      </label>
      <label className="flex items-start gap-2.5 text-sm">
        <Checkbox
          checked={value.health}
          onChange={(event) => onChange({ ...value, health: event.target.checked })}
          aria-invalid={error && !value.health ? true : undefined}
        />
        <span>
          Doy mi consentimiento expreso para el tratamiento de mis datos de salud, según la Ley
          25.326. Entiendo que los archivos que subo se procesan con Google Gemini para extraer sus
          datos.
        </span>
      </label>
      {error && (
        <p id="consent-error" role="alert" className="text-[13px] text-destructive">
          {error}
        </p>
      )}
    </fieldset>
  );
}

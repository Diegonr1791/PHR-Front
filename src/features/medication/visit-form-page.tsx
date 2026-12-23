import { useId, useReducer, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";

import { BackHeader } from "@/components/back-header";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { FormField } from "@/components/form-field";
import { ErrorState, LoadingState } from "@/components/page-status";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ToggleGroup } from "@/components/ui/toggle-group";
import { formatLongDate, formatStudyDate } from "@/features/studies/format";
import { getApiError, getErrorMessage } from "@/lib/api-error";
import { today } from "@/lib/today";
import { useUnsavedChanges } from "@/lib/use-unsaved-changes";

import { MEDICATION_URL, VISIT_SAVED } from "./routes";
import type { Medication, MedicationOverview, VisitDetail } from "./types";
import { useMedication, useSaveVisit, useVisit } from "./use-medication";
import {
  baseFor,
  editOf,
  formReducer,
  medicationKey,
  startCorrection,
  startNew,
  summaryOf,
  toInput,
  validate,
  type Base,
  type Decision,
  type Edit,
  type OwnRow,
  type RowErrors,
} from "./visit-form";

const DECISIONS: { value: Decision; label: string }[] = [
  { value: "same", label: "Sigue igual" },
  { value: "changed", label: "Cambia" },
  { value: "stopped", label: "Se suspende" },
];
const ROW = "border-t border-border-subtle px-6 py-4 first:border-t-0";

export function NewVisitPage() {
  const medication = useMedication();

  if (medication.isFetchedAfterMount && medication.data) {
    return <VisitForm overview={medication.data} />;
  }
  return medication.isError ? (
    <ErrorState
      message={getErrorMessage(medication.error)}
      onRetry={() => void medication.refetch()}
    />
  ) : (
    <LoadingState label="Cargando tu medicación…" />
  );
}

export function EditVisitPage() {
  const { visitId = "" } = useParams();
  const visit = useVisit(visitId);
  const medication = useMedication();
  // Al cambiar, el formulario arranca de nuevo con lo que hay en el servidor.
  const [version, setVersion] = useState(0);

  // No alcanza con lo guardado en memoria: se corrige sobre la última versión del servidor.
  if (visit.isFetchedAfterMount && visit.data && medication.data) {
    return (
      <VisitForm
        key={`${visitId}-${version}`}
        overview={medication.data}
        visit={visit.data}
        onReload={async () => {
          await visit.refetch();
          setVersion((value) => value + 1);
        }}
      />
    );
  }
  const failed = [visit, medication].find((query) => query.isError);
  return failed ? (
    <ErrorState
      message={getErrorMessage(failed.error)}
      onRetry={() => void Promise.all([visit.refetch(), medication.refetch()])}
    />
  ) : (
    <LoadingState label="Cargando la visita…" />
  );
}

const NO_BASE: Base = { visit: null, isLatest: true, medications: [] };

function VisitForm({
  overview,
  visit,
  onReload,
}: {
  overview: MedicationOverview;
  /** La visita que se corrige. Sin ella, es una nueva. */
  visit?: VisitDetail;
  onReload?: () => Promise<void>;
}) {
  const navigate = useNavigate();
  const save = useSaveVisit(visit);
  const [state, dispatch] = useReducer(formReducer, null, () =>
    visit ? startCorrection(visit) : startNew(overview.current.length === 0),
  );
  const [submitted, setSubmitted] = useState(false);
  const content = useRef<HTMLDivElement>(null);
  const namesId = useId();

  const base = visit ? NO_BASE : baseFor(overview, state.date);
  const errors = submitted ? validate(state, base.medications) : null;
  const blocker = useUnsavedChanges(state.touched, VISIT_SAVED);

  const submit = () => {
    setSubmitted(true);
    if (validate(state, base.medications)) {
      // Cuando los errores ya están en pantalla, el foco va al primero.
      requestAnimationFrame(() =>
        content.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus(),
      );
      return;
    }
    save.mutate(toInput(state, base.medications), {
      onSuccess: () => void navigate(MEDICATION_URL, { state: VISIT_SAVED }),
    });
  };

  return (
    <>
      <BackHeader to={MEDICATION_URL} back="Volver a Medicación" {...headerFor(visit, base)} />
      {/* Sin <form>: un Enter al escribir una dosis no tiene que guardar toda la visita. */}
      <div ref={content} className="flex flex-col gap-8">
        <div className="grid grid-cols-[200px_minmax(0,1fr)_minmax(0,2fr)] gap-5">
          <FormField
            label="Fecha de la visita"
            error={errors?.date}
            // El navegador puede mostrar el mes primero: en palabras no hay confusión.
            hint={formatLongDate(state.date)}
          >
            <Input
              type="date"
              max={today()}
              value={state.date}
              onChange={(event) =>
                dispatch({ type: "field", changes: { date: event.target.value } })
              }
            />
          </FormField>
          <FormField label="Médico (opcional)">
            <Input
              maxLength={255}
              value={state.doctor}
              onChange={(event) =>
                dispatch({ type: "field", changes: { doctor: event.target.value } })
              }
            />
          </FormField>
          <FormField label="Anotaciones (opcional)">
            <Input
              maxLength={5000}
              placeholder="Por ejemplo, control de presión en un mes"
              value={state.notes}
              onChange={(event) =>
                dispatch({ type: "field", changes: { notes: event.target.value } })
              }
            />
          </FormField>
        </div>

        <section className="flex flex-col gap-4">
          <h2 className="text-2xl font-semibold">Medicación</h2>
          {!visit && !base.isLatest && (
            <Alert variant="warning" role="status">
              {base.visit
                ? `Es una visita anterior a otras que ya cargaste: partimos de lo que tomabas el ${formatStudyDate(base.visit.visit_date)}.`
                : "Es anterior a todas las visitas que cargaste: escribí lo que tomabas ese día."}{" "}
              Las visitas posteriores quedan como están: si algo siguió igual, corregilas también.
            </Alert>
          )}
          <ul className="rounded-lg border border-border bg-card">
            {base.medications.map((medication) => {
              const key = medicationKey(medication.name);
              return (
                <KnownMedication
                  key={key}
                  medication={medication}
                  edit={editOf(state, medication)}
                  error={errors?.edits[key]}
                  onChange={(changes) => dispatch({ type: "edit", medication, changes })}
                />
              );
            })}
            {state.own.map((row) => (
              <OwnMedication
                key={row.id}
                row={row}
                errors={errors?.own[row.id]}
                namesId={namesId}
                onChange={(changes) => dispatch({ type: "own", id: row.id, changes })}
                onRemove={() => dispatch({ type: "remove", id: row.id })}
              />
            ))}
            <li className={ROW}>
              <Button variant="outline" onClick={() => dispatch({ type: "add" })}>
                Agregar medicamento
              </Button>
              {errors?.list && (
                <p role="alert" className="mt-2 text-[13px] text-destructive">
                  {errors.list}
                </p>
              )}
            </li>
          </ul>
          {/* Los nombres ya usados, para no cargar el mismo medicamento de dos formas. */}
          <datalist id={namesId}>
            {overview.history.map(({ name }) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </section>

        {save.isError && (
          <Alert>
            {getErrorMessage(save.error)}{" "}
            {onReload && getApiError(save.error).code === "visit_changed" && (
              <Button variant="link" className="h-auto p-0" onClick={() => void onReload()}>
                Cargar la última versión
              </Button>
            )}
          </Alert>
        )}
        <div className="flex items-center justify-between gap-6 border-t border-border-subtle pt-5">
          <p role="status" className="text-muted-foreground">
            {errors
              ? "Revisá los datos marcados para poder guardar."
              : visit
                ? correctionSummary(state.own.length)
                : summaryOf(state, base.medications)}
          </p>
          <div className="flex gap-3">
            <Button asChild variant="outline">
              <Link to={MEDICATION_URL}>Cancelar</Link>
            </Button>
            <Button disabled={save.isPending} onClick={submit}>
              {save.isPending ? "Guardando…" : visit ? "Guardar cambios" : "Guardar visita"}
            </Button>
          </div>
        </div>
      </div>
      {blocker.state === "blocked" && (
        <ConfirmDialog
          title="¿Salir sin guardar?"
          cancelLabel="Seguir cargando"
          confirmLabel="Salir sin guardar"
          onCancel={() => blocker.reset()}
          onConfirm={() => blocker.proceed()}
        >
          Vas a perder lo que cargaste en esta visita.
        </ConfirmDialog>
      )}
    </>
  );
}

function headerFor(visit: VisitDetail | undefined, base: Base) {
  if (visit) {
    return {
      title: "Corregir la visita",
      description: "Tiene que quedar todo lo que tomabas desde ese día, no solo lo que cambió.",
    };
  }
  return {
    title: "Cargar visita",
    description:
      base.medications.length > 0
        ? "Partimos de lo que venías tomando. Marcá solo lo que cambió el médico."
        : "Anotá todo lo que tomás desde esta visita, con su dosis.",
  };
}

function correctionSummary(count: number): string {
  if (count === 0) return "Sin medicamentos: queda como que se suspendió todo.";
  return count === 1 ? "1 medicamento en esta visita." : `${count} medicamentos en esta visita.`;
}

/** Uno que ya se tomaba: alcanza con decir si sigue igual, cambia o se suspende. */
function KnownMedication({
  medication: { name, dose, instructions },
  edit,
  error,
  onChange,
}: {
  medication: Medication;
  edit: Edit;
  error: string | undefined;
  onChange: (changes: Partial<Edit>) => void;
}) {
  return (
    <li className={`${ROW} flex flex-col gap-4`}>
      <div className="flex items-center justify-between gap-6">
        <div className="min-w-0 break-words">
          <p className="font-semibold">
            {name} {dose}
          </p>
          {instructions && <p className="text-muted-foreground">{instructions}</p>}
        </div>
        <ToggleGroup
          label={name}
          options={DECISIONS}
          value={edit.decision}
          onChange={(value) => onChange({ decision: value as Decision })}
        />
      </div>
      {edit.decision === "changed" && (
        <div className="grid grid-cols-[200px_minmax(0,1fr)] gap-5">
          <FormField label="Dosis nueva" error={error}>
            <Input
              maxLength={100}
              value={edit.dose}
              onChange={(event) => onChange({ dose: event.target.value })}
            />
          </FormField>
          <FormField label="Cómo se toma (opcional)">
            <Input
              maxLength={500}
              value={edit.instructions}
              onChange={(event) => onChange({ instructions: event.target.value })}
            />
          </FormField>
        </div>
      )}
    </li>
  );
}

function OwnMedication({
  row,
  errors,
  namesId,
  onChange,
  onRemove,
}: {
  row: OwnRow;
  errors: RowErrors | undefined;
  namesId: string;
  onChange: (changes: Partial<Omit<OwnRow, "id">>) => void;
  onRemove: () => void;
}) {
  return (
    <li
      className={`${ROW} grid grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)_minmax(0,2fr)_auto] gap-5`}
    >
      <FormField label="Medicamento" error={errors?.name}>
        <Input
          maxLength={255}
          list={namesId}
          placeholder="Por ejemplo, Losartán"
          value={row.name}
          onChange={(event) => onChange({ name: event.target.value })}
        />
      </FormField>
      <FormField label="Dosis" error={errors?.dose}>
        <Input
          maxLength={100}
          placeholder="50 mg"
          value={row.dose}
          onChange={(event) => onChange({ dose: event.target.value })}
        />
      </FormField>
      <FormField label="Cómo se toma (opcional)">
        <Input
          maxLength={500}
          placeholder="1 comprimido a la mañana"
          value={row.instructions}
          onChange={(event) => onChange({ instructions: event.target.value })}
        />
      </FormField>
      {/* Alineado con los campos, que tienen el label arriba. */}
      <Button variant="ghost" className="mt-[26px]" onClick={onRemove}>
        Quitar <span className="sr-only">{row.name || "este medicamento"}</span>
      </Button>
    </li>
  );
}

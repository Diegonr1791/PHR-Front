import { Link } from "react-router";

import { Button } from "@/components/ui/button";
import { useScrollToNewest } from "@/features/evolution/use-scroll-to-newest";
import { formatStudyDate } from "@/features/studies/format";

import { CHANGE_LABELS, describeVisit } from "./format";
import { DELETED_VISITS_URL, NEW_VISIT_URL } from "./routes";
import type { MedicationCell, MedicationOverview, VisitRef } from "./types";

const TABLE =
  "w-full text-left [&_td]:px-4 [&_td]:py-3 [&_td]:align-top [&_td]:break-words [&_th]:px-4 [&_th]:py-3 [&_th]:align-top [&_th]:break-words";
const HEAD = "bg-surface text-sm text-muted-foreground";
const NAME_WIDTH = 220;
const VISIT_WIDTH = 160;

/** La pestaña Medicación: lo que se toma hoy y cómo cambió en cada visita. */
export function MedicationView({ medication }: { medication: MedicationOverview }) {
  const latest = medication.visits.at(-1);
  if (!latest) return <EmptyMedication />;

  return (
    <div className="flex flex-col gap-10">
      <Current current={medication.current} latest={latest} />
      {medication.history.length > 0 && <History medication={medication} />}
      <Button asChild variant="link" className="self-start px-0">
        <Link to={DELETED_VISITS_URL}>Ver las visitas eliminadas</Link>
      </Button>
    </div>
  );
}

function Current({
  current,
  latest,
}: {
  current: MedicationOverview["current"];
  latest: VisitRef;
}) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-0.5">
        <h2 className="text-2xl font-semibold">Medicación actual</h2>
        <p className="text-muted-foreground">Según la visita {describeVisit(latest)}.</p>
      </div>
      {current.length === 0 ? (
        <p className="rounded-lg border border-border bg-card p-8 text-muted-foreground">
          Hoy no tomás ningún medicamento.
        </p>
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <table aria-label="Medicación actual" className={`${TABLE} table-fixed`}>
            <thead className={HEAD}>
              <tr>
                <th scope="col" className="w-[25%]">
                  Medicamento
                </th>
                <th scope="col" className="w-[17%]">
                  Dosis
                </th>
                <th scope="col" className="w-[36%]">
                  Cómo se toma
                </th>
                <th scope="col">Con esta dosis desde</th>
              </tr>
            </thead>
            <tbody>
              {current.map(({ name, dose, instructions, since }) => (
                <tr key={name} className="border-t border-border-subtle">
                  <th scope="row" className="font-semibold">
                    {name}
                  </th>
                  <td className="font-semibold">{dose}</td>
                  <td>{instructions}</td>
                  <td>{formatStudyDate(since)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function History({ medication: { visits, history } }: { medication: MedicationOverview }) {
  const scroller = useScrollToNewest(visits.length);

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-0.5">
        <h2 className="text-2xl font-semibold">Cambios en cada visita</h2>
        <p className="text-muted-foreground">
          En negrita, lo que cambió ese día. Tocá una fecha para ver la visita completa.
        </p>
      </div>
      {/* `relative` contiene los textos `sr-only`, que si no ensanchan toda la página. */}
      <div
        ref={scroller}
        className="relative overflow-x-auto rounded-lg border border-border bg-card"
      >
        <table
          aria-label="Cambios en cada visita"
          className={`${TABLE} table-fixed`}
          style={{ minWidth: NAME_WIDTH + visits.length * VISIT_WIDTH }}
        >
          <thead className={HEAD}>
            <tr>
              <th scope="col" style={{ width: NAME_WIDTH }} className="sticky left-0 bg-surface">
                Medicamento
              </th>
              {visits.map(({ id, visit_date, doctor }) => (
                <th key={id} scope="col">
                  <Link
                    to={`/medicacion/${id}`}
                    className="rounded-sm text-[15px] text-primary underline underline-offset-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
                  >
                    {formatStudyDate(visit_date)}
                  </Link>
                  {doctor && <span className="block font-normal">{doctor}</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {history.map(({ name, cells }) => (
              <tr key={name} className="border-t border-border-subtle">
                <th scope="row" className="sticky left-0 bg-card font-semibold">
                  {name}
                </th>
                {visits.map(({ id }, index) => (
                  <HistoryCell key={id} cell={cells[index] ?? null} />
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function HistoryCell({ cell }: { cell: MedicationCell | null }) {
  if (!cell) {
    return (
      <td>
        <span className="sr-only">No se tomaba</span>
      </td>
    );
  }
  if (!cell.change) return <td className="text-muted-foreground">{cell.dose}</td>;
  const label = CHANGE_LABELS[cell.change];
  if (!cell.dose) return <td className="text-sm font-semibold text-muted-foreground">{label}</td>;
  return (
    <td>
      <span className="block font-semibold">{cell.dose}</span>
      <span className="text-sm font-semibold text-primary">{label}</span>
    </td>
  );
}

function EmptyMedication() {
  return (
    <section className="flex flex-col items-start gap-5 rounded-lg border border-border bg-card p-8">
      <div className="flex flex-col gap-1.5">
        <h2 className="text-xl font-semibold">Todavía no cargaste tu medicación</h2>
        <p className="text-muted-foreground">
          Empezá por tu última visita al médico y anotá todo lo que tomás, con su dosis. En las
          próximas, solo vas a marcar lo que cambió.
        </p>
      </div>
      <div className="flex gap-3">
        <Button asChild>
          <Link to={NEW_VISIT_URL}>Cargar mi primera visita</Link>
        </Button>
        <Button asChild variant="ghost">
          <Link to={DELETED_VISITS_URL}>Ver las visitas eliminadas</Link>
        </Button>
      </div>
    </section>
  );
}

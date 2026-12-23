import { Pencil, X } from "lucide-react";
import { memo, useId, useState, type Dispatch } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

import { BiomarkerPicker } from "./biomarker-picker";
import {
  repeatedBiomarkers,
  rowLevel,
  rowProblems,
  valueNote,
  GROUPS,
  type ReviewAction,
  type ReviewRow,
} from "./review";
import type { Biomarker } from "./types";

type TableProps = {
  rows: ReviewRow[];
  catalog: Biomarker[];
  dispatch: Dispatch<ReviewAction>;
};

/** Los valores del estudio, por sección. Todo se corrige en la misma tabla. */
export function ReviewTables({ rows, catalog, dispatch }: TableProps) {
  const repeated = repeatedBiomarkers(rows);

  return GROUPS.map(({ id: group, title }) => {
    const groupRows = rows.filter((row) => row.group === group);
    if (groupRows.length === 0) return null;
    return (
      <section key={group} aria-label={title} className="flex flex-col gap-2.5">
        <h2 className="text-xl font-semibold">{title}</h2>
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <table className="w-full table-fixed text-left text-[15px] [&_td]:px-2 [&_td]:py-2.5 [&_td]:align-top [&_th]:px-3 [&_th]:py-2.5 [&_th]:align-top">
            <thead className="bg-surface text-[13px] text-muted-foreground">
              <tr>
                <th scope="col" className="w-[31%]">
                  Análisis
                </th>
                <th scope="col" className="w-[18%]">
                  Valor
                </th>
                <th scope="col" className="w-[15%]">
                  Unidad
                </th>
                <th scope="col" className="w-[19%]">
                  Referencia
                </th>
                <th scope="col" className="w-[17%]">
                  Resultado
                </th>
              </tr>
            </thead>
            <tbody>
              {groupRows.map((row) => (
                <Row
                  key={row.key}
                  row={row}
                  repeated={repeated.has(row.biomarkerId ?? "")}
                  catalog={catalog}
                  dispatch={dispatch}
                />
              ))}
            </tbody>
          </table>
        </div>
      </section>
    );
  });
}

type RowProps = Omit<TableProps, "rows"> & { row: ReviewRow; repeated: boolean };

// Con `memo`, escribir en una fila no vuelve a dibujar las otras cuarenta.
const Row = memo(function Row({ row, repeated, catalog, dispatch }: RowProps) {
  const problemsId = useId();
  const [changing, setChanging] = useState(false);
  const biomarker = catalog.find(({ id }) => id === row.biomarkerId);
  const name = biomarker?.name ?? (row.name || "análisis nuevo");

  if (row.removed) {
    if (!row.saved) return null;
    return (
      <tr className="border-t border-border-subtle text-muted-foreground">
        <td colSpan={5}>
          <span className="flex items-center gap-3 px-1">
            Quitaste {name}.
            <Button
              variant="link"
              className="h-auto p-0"
              onClick={() => dispatch({ type: "restore", key: row.key })}
            >
              Deshacer
            </Button>
          </span>
        </td>
      </tr>
    );
  }

  const { required, doubts } = rowProblems(row, repeated);
  const pending = required.length + doubts.length > 0;
  const acceptLabel = row.issues.includes("unknown_biomarker") ? "Dejarlo así" : "Es correcto";
  const note = valueNote(row);
  const level = rowLevel(row);
  const picking = changing || !biomarker;
  const edit = (changes: { value?: string; unit?: string; reference?: string }) =>
    dispatch({ type: "edit", key: row.key, changes });

  return (
    <tr
      data-pending={pending || undefined}
      className={cn("border-t border-border-subtle", pending && "bg-warning/5")}
    >
      <th scope="row" className="font-semibold">
        <div className="flex flex-col gap-1.5">
          {!picking && (
            <div className="flex min-h-10 items-center justify-between gap-1">
              <span className="min-w-0 break-words">{name}</span>
              <IconButton
                label={`Cambiar el análisis de ${name}`}
                onClick={() => setChanging(true)}
              >
                <Pencil className="size-4" aria-hidden />
              </IconButton>
            </div>
          )}
          {row.name && row.name.toLowerCase() !== biomarker?.name.toLowerCase() && (
            <span
              className={cn(
                "break-words",
                biomarker && "text-[13px] leading-snug font-normal text-muted-foreground",
              )}
            >
              {biomarker ? `En el informe: ${row.name}` : row.name}
            </span>
          )}
          {picking && (
            <BiomarkerPicker
              catalog={catalog}
              value={row.biomarkerId}
              suggestion={{ name: row.name, unit: row.unit }}
              label={row.name ? `Análisis de ${row.name}` : "Análisis"}
              autoFocus={changing || !row.saved}
              onPick={(picked) => {
                setChanging(false);
                dispatch({ type: "assign", key: row.key, biomarker: picked });
              }}
            />
          )}
          {pending && (
            <div
              id={problemsId}
              className="flex flex-col items-start gap-1.5 text-sm leading-snug font-normal text-warning"
            >
              {[...required, ...doubts].map((text) => (
                <p key={text}>{text}</p>
              ))}
              {doubts.length > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  className="border-warning text-warning"
                  disabled={required.length > 0}
                  aria-label={`${acceptLabel}: ${name}`}
                  onClick={() => dispatch({ type: "accept", key: row.key })}
                >
                  {acceptLabel}
                </Button>
              )}
            </div>
          )}
        </div>
      </th>
      <td>
        <Input
          aria-label={`Valor de ${name}`}
          aria-describedby={pending ? problemsId : undefined}
          className={cn("h-10 px-2.5 font-semibold", pending && "border-warning")}
          maxLength={255}
          title={row.value}
          value={row.value}
          onChange={(event) => edit({ value: event.target.value })}
        />
        {note && (
          <p role="status" className="pt-1.5 text-[13px] leading-snug text-muted-foreground">
            {note}
          </p>
        )}
      </td>
      <td>
        <CellText
          label={`Unidad de ${name}`}
          maxLength={50}
          value={row.unit}
          onChange={(unit) => edit({ unit })}
        />
      </td>
      <td>
        <CellText
          label={`Referencia de ${name}`}
          maxLength={1000}
          value={row.reference}
          onChange={(reference) => edit({ reference })}
        />
      </td>
      <td>
        <div className="flex min-h-10 items-center justify-between gap-1 pl-1">
          <span className={level.outOfRange ? "font-semibold text-destructive" : undefined}>
            {level.label}
          </span>
          <IconButton
            label={`Quitar ${name}`}
            onClick={() => dispatch({ type: "remove", key: row.key })}
          >
            <X className="size-[18px]" aria-hidden />
          </IconButton>
        </div>
      </td>
    </tr>
  );
});

function IconButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Button
      variant="ghost"
      className="size-9 shrink-0 p-0 text-muted-foreground"
      aria-label={label}
      title={label}
      onClick={onClick}
    >
      {children}
    </Button>
  );
}

/** Texto que se corrige en el lugar: parece texto hasta que se le pasa por encima. */
function CellText({
  label,
  value,
  maxLength,
  onChange,
}: {
  label: string;
  value: string;
  maxLength: number;
  onChange: (value: string) => void;
}) {
  return (
    <textarea
      aria-label={label}
      rows={1}
      maxLength={maxLength}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className={cn(
        "block field-sizing-content min-h-10 w-full resize-none rounded-md border border-transparent bg-transparent px-1.5 py-2 text-muted-foreground outline-none",
        "hover:border-input hover:bg-card focus-visible:border-ring focus-visible:bg-card focus-visible:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/30",
        !value && "border-input bg-card",
      )}
    />
  );
}

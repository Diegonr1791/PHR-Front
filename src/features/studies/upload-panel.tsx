import { FileText } from "lucide-react";
import { useEffect, useRef, useState, type DragEvent, type ReactNode } from "react";
import { Link, useNavigate } from "react-router";

import { WAKING_DELAY_MS } from "@/components/page-status";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { getErrorMessage } from "@/lib/api-error";
import { useDelayedFlag } from "@/lib/use-delayed-flag";
import { cn } from "@/lib/utils";

import { DiscardButton } from "./discard-button";
import { ACCEPTED_TYPES, MAX_FILES, type StudyItem } from "./files";
import { describeStudy, formatSize } from "./format";
import type { StudyDetail, StudyRef } from "./types";
import { useUploadStudy } from "./use-upload-study";

/** Elegir los archivos de un estudio, subirlos y pedir la lectura. */
export function UploadPanel({ draft = null }: { draft?: StudyDetail | null }) {
  const navigate = useNavigate();
  const { studyId, items, tooMany, add, remove, submit, error, busy } = useUploadStudy(draft);
  const uploading = items.some((item) => item.progress !== null);
  const waking = useDelayedFlag(submit.isPending && !uploading, WAKING_DELAY_MS);
  const duplicate = submit.data?.kind === "duplicate" ? submit.data.of : null;
  const blocked = busy || items.length === 0 || items.some((item) => item.problem);

  useWarnBeforeLeaving(submit.isPending);

  const read = (acceptDuplicate = false) =>
    submit.mutate(
      { acceptDuplicate },
      {
        // Solo se navega si el usuario sigue en esta pantalla.
        onSuccess: (outcome) => {
          if (outcome.kind === "reading") {
            void navigate(`/estudios/${outcome.studyId}`, { replace: true });
          }
        },
      },
    );

  return (
    <section className="flex flex-col gap-6 rounded-lg border border-border bg-card p-8">
      <DropZone disabled={busy} onFiles={add} />

      <div className="flex flex-col">
        <h2 className="mb-2 font-sans text-base font-semibold">{countLabel(items.length)}</h2>
        <ul>
          {items.map((item) => (
            <FileRow key={item.key} item={item} disabled={busy} onRemove={() => remove(item)} />
          ))}
        </ul>
      </div>

      {tooMany && (
        <Alert variant="warning">
          Un estudio puede tener hasta {MAX_FILES} archivos. Los que sobraban no se agregaron.
        </Alert>
      )}
      {error && <Alert>{getErrorMessage(error)}</Alert>}
      {waking && (
        <p role="status" className="text-sm text-muted-foreground">
          Iniciando el servidor. Puede tardar hasta un minuto la primera vez. Tus archivos no se
          pierden.
        </p>
      )}

      {duplicate ? (
        <DuplicateNotice of={duplicate} onAccept={() => read(true)}>
          {studyId && <DiscardButton studyId={studyId} />}
        </DuplicateNotice>
      ) : (
        <div className="flex items-center justify-between gap-6 border-t border-border-subtle pt-6">
          <p className="max-w-[440px] text-sm text-muted-foreground">
            Los valores se leen con Google Gemini. Vas a poder revisar todo antes de guardarlo. Por
            ahora usá solo estudios inventados.
          </p>
          <div className="flex gap-3">
            {studyId && !submit.isPending && <DiscardButton studyId={studyId} />}
            <Button disabled={blocked} onClick={() => read()}>
              {submit.isPending ? "Subiendo…" : "Leer estudio"}
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}

function countLabel(count: number): string {
  if (count === 0) return "Todavía no elegiste archivos";
  return count === 1 ? "1 archivo" : `${count} archivos`;
}

function useWarnBeforeLeaving(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [active]);
}

function DropZone({ disabled, onFiles }: { disabled: boolean; onFiles: (files: File[]) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);

  // Sin esto, soltar un archivo afuera del recuadro lo abre y se pierde la pantalla.
  useEffect(() => {
    const ignore = (event: globalThis.DragEvent) => event.preventDefault();
    window.addEventListener("dragover", ignore);
    window.addEventListener("drop", ignore);
    return () => {
      window.removeEventListener("dragover", ignore);
      window.removeEventListener("drop", ignore);
    };
  }, []);

  const drop = (event: DragEvent) => {
    event.preventDefault();
    setOver(false);
    const files = [...event.dataTransfer.files];
    if (!disabled && files.length > 0) onFiles(files);
  };

  return (
    <div
      data-testid="drop-zone"
      onDragOver={() => setOver(true)}
      onDragLeave={() => setOver(false)}
      onDrop={drop}
      className={cn(
        "flex flex-col items-center gap-3 rounded-lg border-[1.5px] border-dashed px-6 py-10 text-center",
        over && !disabled
          ? "border-primary bg-primary-tint"
          : "border-muted-foreground/50 bg-background",
      )}
    >
      <h2 className="text-xl font-semibold">Arrastrá los archivos acá</h2>
      <p className="text-muted-foreground">
        PDF, JPG, PNG o WEBP. Hasta {MAX_FILES} archivos de 20 MB cada uno.
      </p>
      <Button variant="outline" disabled={disabled} onClick={() => input.current?.click()}>
        Elegir archivos
      </Button>
      <input
        ref={input}
        type="file"
        multiple
        accept={ACCEPTED_TYPES}
        aria-label="Archivos del estudio"
        className="hidden"
        onChange={(event) => {
          onFiles([...(event.target.files ?? [])]);
          event.target.value = ""; // permite volver a elegir un archivo quitado
        }}
      />
    </div>
  );
}

function FileRow({
  item,
  disabled,
  onRemove,
}: {
  item: StudyItem;
  disabled: boolean;
  onRemove: () => void;
}) {
  return (
    <li className="flex min-h-14 items-center gap-3 border-t border-border-subtle py-1.5">
      <FileText className="size-5 shrink-0 text-muted-foreground" strokeWidth={1.6} aria-hidden />
      <span className="flex min-w-0 flex-1 flex-col leading-snug">
        <span className="truncate font-semibold" title={item.name}>
          {item.name}
        </span>
        <span
          className={cn("text-sm", item.problem ? "text-destructive" : "text-muted-foreground")}
        >
          {itemInfo(item)}
        </span>
      </span>
      <Button
        variant="ghost"
        className="px-3 font-normal text-muted-foreground"
        disabled={disabled}
        aria-label={`Quitar ${item.name}`}
        onClick={onRemove}
      >
        Quitar
      </Button>
    </li>
  );
}

function itemInfo({ problem, progress, savedId, size }: StudyItem): string {
  if (problem) return problem;
  if (progress !== null) return progress < 100 ? `Subiendo, ${progress} %` : "Guardando…";
  return savedId ? `${formatSize(size)}, guardado` : formatSize(size);
}

function DuplicateNotice({
  of,
  onAccept,
  children,
}: {
  of: StudyRef;
  onAccept: () => void;
  children: ReactNode;
}) {
  const description = describeStudy(of);
  return (
    <div role="alert" className="flex flex-col gap-4 border-t border-border-subtle pt-6">
      <div className="flex flex-col gap-1.5">
        <h2 className="text-xl font-semibold">Este estudio parece repetido</h2>
        <p className="text-muted-foreground">
          {description ? `Ya tenés uno ${description}.` : "Ya subiste este mismo archivo antes."} Si
          es otro, podés cargarlo igual.
        </p>
      </div>
      <div className="flex gap-3">
        <Button asChild>
          <Link to={`/estudios/${of.id}`}>Ver el que ya está</Link>
        </Button>
        <Button variant="outline" onClick={onAccept}>
          Cargar igual
        </Button>
        {children}
      </div>
    </div>
  );
}

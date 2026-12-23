import { useState } from "react";

import { Button } from "@/components/ui/button";

import { fileUrl } from "./api";
import type { StudyFile } from "./types";

/** El informe original: los PDF con el visor del navegador y las fotos como imagen. */
export function OriginalViewer({ studyId, files }: { studyId: string; files: StudyFile[] }) {
  const [selected, setSelected] = useState(0);
  const file = files[selected];
  if (!file) return null;
  const url = fileUrl(studyId, file.id);

  return (
    <section aria-label="Informe original" className="flex flex-col gap-3 xl:sticky xl:top-6">
      <div className="flex items-center justify-between gap-4 text-[15px]">
        <h2 className="truncate font-sans font-semibold" title={file.original_name}>
          {file.original_name}
        </h2>
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="shrink-0 rounded-sm text-primary underline underline-offset-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
        >
          Abrir en otra pestaña
        </a>
      </div>
      {files.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {files.map(({ id, original_name }, index) => (
            <Button
              key={id}
              variant="outline"
              size="sm"
              aria-pressed={index === selected}
              title={original_name}
              className={index === selected ? "bg-primary-tint" : undefined}
              onClick={() => setSelected(index)}
            >
              Archivo {index + 1}
            </Button>
          ))}
        </div>
      )}
      {file.content_type === "application/pdf" ? (
        <iframe
          key={file.id}
          src={`${url}#navpanes=0&view=FitH`}
          title={`Informe original: ${file.original_name}`}
          className="h-96 w-full rounded-md border border-border bg-surface xl:h-[calc(100vh-9rem)]"
        />
      ) : (
        <Photo key={file.id} url={url} name={file.original_name} />
      )}
    </section>
  );
}

function Photo({ url, name }: { url: string; name: string }) {
  const [zoomed, setZoomed] = useState(false);
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <p role="alert" className="rounded-md border border-border bg-card p-5 text-muted-foreground">
        No pudimos mostrar la foto. Recargá la página para probar de nuevo.
      </p>
    );
  }
  return (
    <>
      <div className="max-h-96 overflow-auto rounded-md border border-border bg-surface xl:max-h-[calc(100vh-12rem)]">
        <img
          src={url}
          alt={`Informe original: ${name}`}
          className={zoomed ? "w-[220%] max-w-none" : "w-full"}
          onError={() => setFailed(true)}
        />
      </div>
      <Button
        variant="outline"
        size="sm"
        className="self-start"
        onClick={() => setZoomed((value) => !value)}
      >
        {zoomed ? "Ver más chica" : "Ampliar la foto"}
      </Button>
    </>
  );
}

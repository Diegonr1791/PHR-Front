import { Link } from "react-router";

import { PageHeader } from "@/components/page-header";

export function StudyHeader({ uploading = false }: { uploading?: boolean }) {
  return (
    <div className="flex flex-col gap-1">
      <Link
        to="/"
        className="self-start rounded-sm text-[15px] text-primary underline underline-offset-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
      >
        Volver a Mi historia
      </Link>
      <PageHeader
        title="Subir un estudio"
        description={
          uploading
            ? "Un análisis de laboratorio por vez. Si tiene varias páginas o fotos, subilas juntas."
            : undefined
        }
      />
    </div>
  );
}

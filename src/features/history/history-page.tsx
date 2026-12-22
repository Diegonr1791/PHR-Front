import { PageHeader } from "@/components/page-header";

export function HistoryPage() {
  return (
    <>
      <PageHeader
        title="Mi historia"
        description="Tus estudios y datos de salud, en un solo lugar."
      />
      <section className="rounded-lg border border-border bg-card p-8">
        <h2 className="text-xl font-semibold">Todavía no hay estudios cargados</h2>
        <p className="mt-1.5 text-muted-foreground">
          La carga de estudios llega en un próximo módulo. Mientras tanto, podés revisar los datos
          de tu cuenta en Mi perfil.
        </p>
      </section>
    </>
  );
}

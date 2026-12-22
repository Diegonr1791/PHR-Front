import { Button } from "@/components/ui/button";

/** "Mostrando X a Y de Z" con Anterior y Siguiente. */
export function Pagination({
  page,
  pageSize,
  total,
  loading,
  onPage,
}: {
  page: number;
  pageSize: number;
  total: number;
  loading: boolean;
  onPage: (page: number) => void;
}) {
  const first = (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, total);
  const lastPage = Math.max(1, Math.ceil(total / pageSize));

  return (
    <nav aria-label="Páginas" className="flex items-center justify-between text-sm">
      <span className="text-muted-foreground" aria-live="polite">
        {loading ? "Cargando…" : `Mostrando ${first} a ${last} de ${total}`}
      </span>
      <span className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1 || loading}
          onClick={() => onPage(page - 1)}
        >
          Anterior
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={page >= lastPage || loading}
          onClick={() => onPage(page + 1)}
        >
          Siguiente
        </Button>
      </span>
    </nav>
  );
}

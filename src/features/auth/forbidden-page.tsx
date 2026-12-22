import { Link } from "react-router";

import { Button } from "@/components/ui/button";

export function ForbiddenPage() {
  return (
    <div className="flex max-w-xl flex-col gap-3 py-12">
      <p className="text-sm font-semibold text-muted-foreground">Error 403</p>
      <h1 className="text-3xl font-semibold">No tenés acceso a esta sección</h1>
      <p className="text-muted-foreground">
        La administración de usuarios es solo para administradores.
      </p>
      <div className="mt-2">
        <Button variant="outline" asChild>
          <Link to="/">Volver a mi historia</Link>
        </Button>
      </div>
    </div>
  );
}

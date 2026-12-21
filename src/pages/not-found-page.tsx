import { Link } from "react-router";

import { Button } from "@/components/ui/button";

export function NotFoundPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-6">
      <h1 className="mb-3 text-4xl font-semibold">Página no encontrada</h1>
      <p className="mb-8 text-muted-foreground">La dirección que abriste no existe.</p>
      <div>
        <Button asChild>
          <Link to="/">Ir al inicio</Link>
        </Button>
      </div>
    </main>
  );
}

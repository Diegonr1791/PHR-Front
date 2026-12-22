import { Link } from "react-router";

/** Pantalla provisoria para rutas que se construyen en los próximos pasos. */
export function ComingSoonPage({ title, description }: { title: string; description: string }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center gap-3 px-6">
      <h1 className="text-4xl font-semibold">{title}</h1>
      <p className="text-muted-foreground">{description}</p>
      <p>
        <Link to="/estado" className="text-primary underline-offset-4 hover:underline">
          Ver el estado del sistema
        </Link>
      </p>
    </main>
  );
}

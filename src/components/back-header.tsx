import { Link } from "react-router";

import { PageHeader } from "./page-header";

/** Título de una pantalla interna, con el enlace para volver. */
export function BackHeader({
  to,
  back,
  title,
  description,
}: {
  to: string;
  back: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="flex flex-col gap-1">
      <Link
        to={to}
        className="self-start rounded-sm text-[15px] text-primary underline underline-offset-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
      >
        {back}
      </Link>
      <PageHeader title={title} description={description} />
    </div>
  );
}

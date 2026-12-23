import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";

import { cn } from "@/lib/utils";

export type SortOrder = "asc" | "desc";

type SortHeaderProps = {
  label: string;
  /** El orden actual si la tabla está ordenada por esta columna. */
  order: SortOrder | null;
  onSort: () => void;
};

/** Título de una columna que ordena la tabla al tocarlo. */
export function SortHeader({ label, order, onSort }: SortHeaderProps) {
  const Icon = order === "asc" ? ArrowUp : order === "desc" ? ArrowDown : ChevronsUpDown;
  return (
    <th
      scope="col"
      aria-sort={order === "asc" ? "ascending" : order === "desc" ? "descending" : undefined}
    >
      <button
        type="button"
        onClick={onSort}
        className={cn(
          "-mx-1.5 flex min-h-7 cursor-pointer items-center gap-1.5 rounded-sm px-1.5 text-left font-semibold outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/40",
          order && "text-foreground",
        )}
      >
        {label}
        <Icon aria-hidden className={cn("size-3.5 shrink-0", !order && "opacity-60")} />
      </button>
    </th>
  );
}

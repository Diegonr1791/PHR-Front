import type { ReactNode } from "react";

import { useScrollToNewest } from "./use-scroll-to-newest";

const MIN_COLUMN_WIDTH = 78;

/** Con muchos estudios el gráfico se desplaza hacia el costado, y arranca en los más nuevos. */
export function ChartScroll({ columns, children }: { columns: number; children: ReactNode }) {
  const scroller = useScrollToNewest(columns);

  return (
    <div ref={scroller} className="overflow-x-auto overflow-y-hidden">
      <div style={{ minWidth: columns * MIN_COLUMN_WIDTH }}>{children}</div>
    </div>
  );
}

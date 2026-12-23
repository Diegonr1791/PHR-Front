import { useLayoutEffect, useRef } from "react";

/** Para que lo que se desplaza hacia el costado arranque en los estudios más nuevos. */
export function useScrollToNewest(columns: number) {
  const scroller = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (scroller.current) scroller.current.scrollLeft = scroller.current.scrollWidth;
  }, [columns]);
  return scroller;
}

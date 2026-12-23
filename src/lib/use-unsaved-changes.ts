import { useEffect } from "react";
import { useBlocker } from "react-router";

/**
 * Frena la salida de un formulario con cambios sin guardar. Al guardar se navega con
 * `savedState`, que es la única salida que no pregunta.
 */
export function useUnsavedChanges(touched: boolean, savedState: string) {
  useEffect(() => {
    if (!touched) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [touched]);

  return useBlocker(({ nextLocation }) => touched && nextLocation.state !== savedState);
}

import { useNavigate } from "react-router";

import { Button } from "@/components/ui/button";

import { useArchiveStudy } from "./use-studies";

/** Descarta un estudio sin terminar. Es una baja lógica: no se borra nada. */
export function DiscardButton({ studyId }: { studyId: string }) {
  const navigate = useNavigate();
  const discard = useArchiveStudy();

  return (
    <Button
      variant="ghost"
      disabled={discard.isPending}
      onClick={() => discard.mutate(studyId, { onSuccess: () => void navigate("/") })}
    >
      {discard.isError ? "No se pudo. Probar de nuevo" : "Descartar"}
    </Button>
  );
}

import { BackHeader } from "@/components/back-header";

export function StudyHeader(props: { title: string; description?: string }) {
  return <BackHeader to="/" back="Volver a Mi historia" {...props} />;
}

export function UploadHeader() {
  return (
    <StudyHeader
      title="Subir un estudio"
      description="Un análisis de laboratorio por vez. Si tiene varias páginas o fotos, subilas juntas."
    />
  );
}

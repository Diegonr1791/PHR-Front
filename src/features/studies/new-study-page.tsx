import { StudyHeader } from "./study-header";
import { UploadPanel } from "./upload-panel";

export function NewStudyPage() {
  return (
    <>
      <StudyHeader uploading />
      <UploadPanel />
    </>
  );
}

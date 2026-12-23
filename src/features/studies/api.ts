import { api } from "@/lib/api";

import type { ReadingStatus, StudyDetail, StudyPage, UploadedFile } from "./types";

// Un archivo de 20 MB con una conexión lenta, más el arranque del servidor.
const UPLOAD_TIMEOUT_MS = 5 * 60_000;
// El encabezado admite 2000 caracteres y cada letra codificada puede ocupar hasta 12.
const MAX_NAME_LENGTH = 160;

export async function listStudies(): Promise<StudyPage> {
  const { data } = await api.get<StudyPage>("/v1/records", { params: { page_size: 100 } });
  return data;
}

export async function createStudy(): Promise<StudyDetail> {
  const { data } = await api.post<StudyDetail>("/v1/records");
  return data;
}

export async function getStudy(id: string): Promise<StudyDetail> {
  const { data } = await api.get<StudyDetail>(`/v1/records/${id}`);
  return data;
}

function encodeFileName(name: string): string {
  // Un carácter suelto de un par (nombres raros de Windows) no se puede codificar.
  const clean = name.replace(/\p{Surrogate}/gu, "");
  return encodeURIComponent([...clean].slice(0, MAX_NAME_LENGTH).join(""));
}

/** El cuerpo es el archivo mismo. El nombre va en un encabezado, no en la dirección. */
export async function uploadFile(
  studyId: string,
  file: File,
  onProgress: (percent: number) => void,
): Promise<UploadedFile> {
  const { data } = await api.post<UploadedFile>(`/v1/records/${studyId}/files`, file, {
    headers: {
      "Content-Type": "application/octet-stream",
      "X-File-Name": encodeFileName(file.name),
    },
    timeout: UPLOAD_TIMEOUT_MS,
    onUploadProgress: ({ progress }) => onProgress(Math.round((progress ?? 0) * 100)),
  });
  return data;
}

export async function removeFile(studyId: string, fileId: string): Promise<void> {
  await api.post(`/v1/records/${studyId}/files/${fileId}/remove`);
}

/** Pide la lectura con IA, o la reintenta. Sigue en el servidor aunque se cierre la página. */
export async function startReading(studyId: string): Promise<ReadingStatus> {
  const { data } = await api.post<ReadingStatus>(`/v1/records/${studyId}/extract`);
  return data;
}

export async function getReadingStatus(studyId: string): Promise<ReadingStatus> {
  const { data } = await api.get<ReadingStatus>(`/v1/records/${studyId}/status`);
  return data;
}

/** Baja lógica: sale de la lista y se puede recuperar. */
export async function archiveStudy(studyId: string): Promise<void> {
  await api.post(`/v1/records/${studyId}/archive`);
}

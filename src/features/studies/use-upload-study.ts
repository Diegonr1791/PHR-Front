import { useMutation } from "@tanstack/react-query";
import { useState } from "react";

import { getApiError, getErrorMessage } from "@/lib/api-error";

import { createStudy, getStudy, removeFile, uploadFile } from "./api";
import { MAX_FILES, itemFromFile, itemFromSaved, matchSaved, type StudyItem } from "./files";
import type { StudyDetail, StudyRef } from "./types";
import { requestReading, useRefreshStudies } from "./use-studies";

/** Problemas de un archivo en particular: se muestran en su fila y se sigue con los demás. */
const FILE_ERRORS = new Set(["unsupported_file_type", "file_too_large", "unreadable_file"]);

type Outcome =
  { kind: "reading"; studyId: string } | { kind: "rejected" } | { kind: "duplicate"; of: StudyRef };

/**
 * Archivos de un estudio y su subida. Se suben recién al pedir la lectura, de a uno. Si algo
 * falla, lo que ya se guardó no se vuelve a subir. `draft` es un estudio que quedó sin terminar.
 */
export function useUploadStudy(draft: StudyDetail | null) {
  const refresh = useRefreshStudies();
  const [studyId, setStudyId] = useState(draft?.id ?? null);
  const [items, setItems] = useState<StudyItem[]>(() => draft?.files.map(itemFromSaved) ?? []);
  const [tooMany, setTooMany] = useState(false);

  const updateItem = (key: string, changes: Partial<StudyItem>) =>
    setItems((current) =>
      current.map((item) => (item.key === key ? { ...item, ...changes } : item)),
    );

  // Axios puede avisar un avance después de la respuesta: ahí el archivo ya no se está subiendo.
  const updateProgress = (key: string, progress: number) =>
    setItems((current) =>
      current.map((item) =>
        item.key === key && item.progress !== null ? { ...item, progress } : item,
      ),
    );

  const submit = useMutation({
    mutationFn: async ({ acceptDuplicate }: { acceptDuplicate: boolean }): Promise<Outcome> => {
      let id = studyId;
      let pending = items;
      if (id) {
        pending = matchSaved(items, (await getStudy(id)).files);
        setItems(pending);
      } else {
        id = (await createStudy()).id;
        setStudyId(id);
      }

      let rejected = false;
      let repeated = pending.find((item) => item.duplicateOf)?.duplicateOf ?? null;
      for (const { key, file, savedId } of pending) {
        if (savedId || !file) continue;
        updateItem(key, { progress: 0 });
        try {
          const saved = await uploadFile(id, file, (progress) => updateProgress(key, progress));
          const duplicateOf = saved.duplicate_of?.id === id ? null : saved.duplicate_of;
          updateItem(key, { savedId: saved.id, progress: null, duplicateOf });
          repeated ??= duplicateOf;
        } catch (error) {
          updateItem(key, { progress: null });
          if (!FILE_ERRORS.has(getApiError(error).code)) throw error;
          updateItem(key, { problem: getErrorMessage(error) });
          rejected = true;
        }
      }
      if (rejected) return { kind: "rejected" };
      if (repeated && !acceptDuplicate) return { kind: "duplicate", of: repeated };

      await requestReading(id);
      await refresh(id);
      return { kind: "reading", studyId: id };
    },
    onError: () => refresh(),
  });

  const remove = useMutation({
    mutationFn: async ({ savedId }: StudyItem) => {
      if (studyId && savedId) await removeFile(studyId, savedId);
    },
    onSuccess: (_, { key }) => setItems((current) => current.filter((item) => item.key !== key)),
  });

  const add = (files: File[]) => {
    submit.reset();
    remove.reset();
    const known = new Set(items.map((item) => item.key));
    const added = files.map(itemFromFile).filter(({ key }) => !known.has(key) && known.add(key));
    const free = MAX_FILES - items.length;
    setTooMany(added.length > free);
    setItems([...items, ...added.slice(0, free)]);
  };

  return {
    studyId,
    items,
    tooMany,
    add,
    remove: (item: StudyItem) => {
      submit.reset();
      setTooMany(false);
      remove.mutate(item);
    },
    submit,
    error: submit.error ?? remove.error,
    busy: submit.isPending || remove.isPending,
  };
}

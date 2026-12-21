import { useQuery } from "@tanstack/react-query";

import { getLiveness, getReadiness } from "./api";

export function useLiveness() {
  return useQuery({ queryKey: ["health", "live"], queryFn: getLiveness });
}

export function useReadiness() {
  return useQuery({ queryKey: ["health", "ready"], queryFn: getReadiness });
}

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { occurrenceQueryKeys } from "@/lib/occurrence-query-keys";
import { createOccurrenceDemo } from "@/services/occurrences";
import type { CreateOccurrenceInput, Occurrence } from "@/types/occurrence";
import type { CreateTaskInput } from "@/types/task";

export function useCreateOccurrenceMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateOccurrenceInput & { linkedTask?: CreateTaskInput }) => {
      const { linkedTask, ...occurrence } = input;
      return createOccurrenceDemo(occurrence, linkedTask);
    },
    onSuccess: async (createdOccurrence) => {
      queryClient.setQueryData<Occurrence[]>(occurrenceQueryKeys.list(), (current) => [
        createdOccurrence,
        ...(current ?? []),
      ]);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: occurrenceQueryKeys.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.operations.overview() }),
      ]);
    },
  });
}

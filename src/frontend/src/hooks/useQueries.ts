import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Pin, PinInput } from "../backend.d";
import { useActor } from "./useActor";

export function useListPins() {
  const { actor, isFetching } = useActor();
  return useQuery<Pin[]>({
    queryKey: ["pins"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.listPins();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useCreatePin() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: PinInput) => {
      if (!actor) throw new Error("No actor");
      return actor.createPin(input);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pins"] });
    },
  });
}

export function useUpdatePin() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, input }: { id: bigint; input: PinInput }) => {
      if (!actor) throw new Error("No actor");
      return actor.updatePin(id, input);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pins"] });
    },
  });
}

export function useDeletePin() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: bigint) => {
      if (!actor) throw new Error("No actor");
      return actor.deletePin(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pins"] });
    },
  });
}

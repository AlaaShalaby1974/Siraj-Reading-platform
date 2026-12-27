import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { QueryKey } from "@tanstack/react-query";
import { toast } from "sonner";
import { describeError } from "./errors";
import { useMessages } from "./messages";

/** Runs one write. A refusal is shown once in Arabic and never retried; on success the lists it
 *  touches are read again. */
export function useAction<TInput, TResult>(
  action: (input: TInput) => Promise<TResult>,
  options: {
    invalidate?: readonly QueryKey[];
    success?: string;
    onSuccess?: (result: TResult, input: TInput) => void | Promise<void>;
  } = {},
) {
  const m = useMessages();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: action,
    retry: false,
    onSuccess: async (result, input) => {
      await Promise.all((options.invalidate ?? []).map((queryKey) => queryClient.invalidateQueries({ queryKey })));
      if (options.success) toast.success(options.success);
      await options.onSuccess?.(result, input);
    },
    onError: (error) => {
      toast.error(describeError(error, m.errors));
    },
  });
}

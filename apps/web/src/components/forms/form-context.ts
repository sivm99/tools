import { createFormHookContexts } from "@tanstack/react-form";

export const { fieldContext, formContext, useFieldContext, useFormContext } =
  createFormHookContexts();

export function firstError(errors: readonly unknown[]): string | null {
  const error = errors[0];
  if (!error) return null;
  if (typeof error === "string") return error;
  return (error as { message?: string }).message ?? String(error);
}

export function useFieldError() {
  const { isTouched, errors } = useFieldContext<unknown>().state.meta;
  return isTouched ? firstError(errors) : null;
}

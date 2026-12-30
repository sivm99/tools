import { useNavigate, useSearch } from "@tanstack/react-router";
import { useEffect } from "react";
import type { z } from "zod";

import { useAppForm } from "@/components/forms/app-form";

import { usePageKey } from "./use-page-key";

/** A tool's settings form. It starts from the URL and writes every valid change back to it. */
export function useToolForm<S extends z.ZodObject>(schema: S) {
  const search = useSearch({ strict: false });
  const navigate = useNavigate();
  const pageKey = usePageKey();
  const form = useAppForm({
    defaultValues: search as z.infer<S>,
    validators: { onChange: schema as never },
  });

  // The store, not `listeners`: those stay silent for a setting that has no field on the page.
  useEffect(() => {
    let written = form.state.values;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const write = () => {
      written = form.state.values;
      const values = schema.safeParse(written);
      if (!values.success) return;
      void navigate({
        to: ".",
        search: values.data as never,
        state: (s) => ({ ...s, pageKey }) as never,
        replace: true,
        resetScroll: false,
        viewTransition: false,
      });
    };
    const { unsubscribe } = form.store.subscribe(() => {
      if (form.state.values === written) return;
      clearTimeout(timer);
      timer = setTimeout(write, 250);
    });
    return () => {
      clearTimeout(timer);
      unsubscribe();
    };
  }, [form, schema, navigate, pageKey]);

  return form;
}

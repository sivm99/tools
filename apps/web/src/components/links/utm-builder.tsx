import { useSelector } from "@tanstack/react-form";

import { check } from "@/components/qr/content/fields";
import { Stage } from "@/components/workbench/stage";
import { Workbench } from "@/components/workbench/workbench";
import { useToolForm } from "@/hooks/use-tool-form";

import { Anatomy } from "./anatomy";
import { EmptyAddress } from "./empty-address";
import { LinkResult } from "./link-result";
import { PLACES, tagLink, zUtm } from "./utm";

const FIELDS = [
  {
    name: "source",
    label: "Source",
    placeholder: "whatsapp",
    hint: "Where people see the link",
  },
  {
    name: "medium",
    label: "Medium",
    placeholder: "chat",
    hint: "The kind of place: social, email, ad",
  },
  {
    name: "campaign",
    label: "Campaign",
    placeholder: "diwali_sale",
    hint: "What it is for",
  },
] as const;
const MORE = [
  { name: "term", label: "Keyword", placeholder: "running shoes" },
  { name: "content", label: "Version", placeholder: "blue_banner" },
] as const;

export function UtmBuilder() {
  const form = useToolForm(zUtm);
  const values = useSelector(form.store, (s) => s.values);
  const tagged = tagLink(values);
  return (
    <Workbench
      settings={
        <>
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium">
              Where will you share it?
            </legend>
            <div className="grid grid-cols-2 gap-1.5">
              {PLACES.map(({ name, source, medium }) => (
                <button
                  key={name}
                  type="button"
                  aria-pressed={
                    values.source === source && values.medium === medium
                  }
                  onClick={() => {
                    form.setFieldValue("source", source);
                    form.setFieldValue("medium", medium);
                  }}
                  className="min-h-11 rounded-control border bg-bg px-3 text-left text-sm text-muted transition-colors hover:border-accent hover:text-fg aria-pressed:border-accent aria-pressed:bg-accent-soft aria-pressed:font-medium aria-pressed:text-fg"
                >
                  {name}
                </button>
              ))}
            </div>
          </fieldset>
          {FIELDS.map(({ name, ...field }) => (
            <form.AppField key={name} name={name}>
              {(f) => (
                <f.TextField {...field} maxLength={120} autoCapitalize="none" />
              )}
            </form.AppField>
          ))}
          <div className="grid grid-cols-2 gap-3">
            {MORE.map(({ name, ...field }) => (
              <form.AppField key={name} name={name}>
                {(f) => (
                  <f.TextField
                    {...field}
                    maxLength={120}
                    autoCapitalize="none"
                  />
                )}
              </form.AppField>
            ))}
          </div>
          <form.AppField name="tidy">
            {(f) => (
              <f.SwitchField
                label="Keep tags tidy"
                hint="Small letters, _ for spaces, so reports don't split"
              />
            )}
          </form.AppField>
        </>
      }
      action={<LinkResult url={tagged?.tags ? tagged.url : null} />}
    >
      <form.AppField name="url" validators={{ onChange: check.url }}>
        {(f) => (
          <f.TextField
            className="px-1"
            label="Your page"
            type="url"
            mono
            maxLength={2048}
            placeholder="hishivam.com/offer"
            autoCapitalize="none"
          />
        )}
      </form.AppField>
      <Stage>
        {tagged ? (
          <Anatomy title="Your campaign link" parts={tagged.parts} />
        ) : (
          <EmptyAddress>
            Enter your page, and watch the link come together here.
          </EmptyAddress>
        )}
      </Stage>
    </Workbench>
  );
}

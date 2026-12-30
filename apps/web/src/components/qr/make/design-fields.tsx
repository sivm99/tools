import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";

import { type PRESETS, presetValues } from "../draw/style";
import { SvgView } from "../draw/svg-view";
import { Colours, Frame, Logo, Scanning, Shape } from "./design-parts";
import type { QrForm } from "./form";
import type { GROUPS, QrValues } from "./schema";
import { FRAME_OPTIONS, MODULE_OPTIONS, PRESET_DRAWINGS } from "./swatches";

type Props = { form: QrForm; values: QrValues };

function applyPreset(form: QrForm, look: (typeof PRESETS)[number]["look"]) {
  for (const [name, value] of Object.entries(presetValues(look)))
    form.setFieldValue(name as keyof QrValues, value as never);
}

const Presets = ({ form, values }: Props) => (
  <div className="grid grid-cols-4 gap-2">
    {PRESET_DRAWINGS.map(({ name, look, root }) => {
      const current = Object.entries(presetValues(look)).every(
        ([key, value]) => values[key as keyof QrValues] === value,
      );
      return (
        <button
          key={name}
          type="button"
          aria-pressed={current}
          onClick={() => applyPreset(form, look)}
          className="group grid gap-1 rounded-control text-xs text-muted hover:text-fg aria-pressed:font-medium aria-pressed:text-fg"
        >
          <SvgView
            root={root}
            className="w-full overflow-hidden rounded-control border transition-[scale,border-color] group-hover:border-accent group-active:scale-95 group-aria-pressed:outline-2 group-aria-pressed:outline-offset-1 group-aria-pressed:outline-accent"
          />
          {name}
        </button>
      );
    })}
  </div>
);

/** One part of the design at a time. Which one is open is in the URL. */
const Group = ({
  form,
  id,
  name,
  value,
  children,
}: {
  form: QrForm;
  id: (typeof GROUPS)[number];
  name: string;
  /** What is chosen, readable while closed. */
  value?: ReactNode;
  children: ReactNode;
}) => (
  <form.AppField name="group">
    {(field) => {
      const open = field.state.value === id;
      return (
        <details open={open} className="group border-t">
          <summary
            onClick={(e) => {
              e.preventDefault();
              field.handleChange(open ? "" : id);
            }}
            className="flex min-h-12 list-none items-center gap-2 text-sm font-medium [&::-webkit-details-marker]:hidden"
          >
            {name}
            <span className="ml-auto font-normal text-muted">{value}</span>
            <ChevronDown
              className="size-4 text-muted transition-transform group-open:rotate-180"
              aria-hidden
            />
          </summary>
          {open && <div className="grid gap-4 pb-5">{children}</div>}
        </details>
      );
    }}
  </form.AppField>
);

const LOGO = { none: "None", glyph: "Icon", picture: "Picture" };

export const DesignFields = (props: Props) => {
  const { form, values } = props;
  const frame = FRAME_OPTIONS.find((o) => o.value === values.frame)!;
  const pattern = MODULE_OPTIONS.find((o) => o.value === values.modules)!;
  return (
    <div className="grid gap-5">
      <Presets {...props} />
      <div>
        <Group form={form} id="shape" name="Shape" value={pattern.title}>
          <Shape {...props} />
        </Group>
        <Group
          form={form}
          id="colour"
          name="Colours"
          value={
            <span className="flex gap-1">
              {[values.fg, values.clear ? "transparent" : values.bg].map(
                (background, i) => (
                  <i
                    key={i}
                    className="size-4 rounded-full border"
                    style={{ background }}
                  />
                ),
              )}
            </span>
          }
        >
          <Colours {...props} />
        </Group>
        <Group form={form} id="logo" name="Logo" value={LOGO[values.logo]}>
          <Logo {...props} />
        </Group>
        <Group form={form} id="frame" name="Frame" value={frame.title}>
          <Frame {...props} />
        </Group>
        <Group form={form} id="scanning" name="Toughness">
          <Scanning {...props} />
        </Group>
      </div>
    </div>
  );
};

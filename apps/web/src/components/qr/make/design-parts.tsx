import { AddFiles } from "@/components/workbench/drop-zone";
import { useFiles } from "@/stores/files-store";

import { TYPE_INFO } from "../content/types";
import type { QrForm } from "./form";
import { logoIntake } from "./logo-picture";
import type { QrValues } from "./schema";
import {
  BALL_OPTIONS,
  EYE_OPTIONS,
  FRAME_OPTIONS,
  MODULE_OPTIONS,
} from "./swatches";

type Props = { form: QrForm; values: QrValues };

export const Shape = ({ form }: Props) => (
  <>
    <form.AppField name="modules">
      {(f) => (
        <f.SegmentedField
          label="Pattern"
          columns={4}
          options={MODULE_OPTIONS}
        />
      )}
    </form.AppField>
    <form.AppField name="eye">
      {(f) => <f.SegmentedField label="Corners" options={EYE_OPTIONS} />}
    </form.AppField>
    <form.AppField name="ball">
      {(f) => (
        <f.SegmentedField label="Corner centres" options={BALL_OPTIONS} />
      )}
    </form.AppField>
  </>
);

export const Colours = ({ form, values }: Props) => (
  <>
    <form.AppField name="fill">
      {(f) => (
        <f.SegmentedField
          label="Fill"
          options={[
            { value: "solid", label: "Plain" },
            { value: "linear", label: "Blend" },
            { value: "radial", label: "Glow" },
          ]}
        />
      )}
    </form.AppField>
    <div className="grid grid-cols-2 gap-3">
      <form.AppField name="fg">
        {(f) => <f.ColorField label="Code" />}
      </form.AppField>
      {values.fill !== "solid" && (
        <form.AppField name="fg2">
          {(f) => <f.ColorField label="Second" />}
        </form.AppField>
      )}
      {!values.clear && (
        <form.AppField name="bg">
          {(f) => <f.ColorField label="Background" />}
        </form.AppField>
      )}
      {values.ownEyes && (
        <form.AppField name="eyeColor">
          {(f) => <f.ColorField label="Corners" />}
        </form.AppField>
      )}
    </div>
    {values.fill === "linear" && (
      <form.AppField name="angle">
        {(f) => (
          <f.SliderField
            label="Direction"
            min={0}
            max={360}
            step={15}
            format={(v) => `${v}°`}
          />
        )}
      </form.AppField>
    )}
    <form.AppField name="ownEyes">
      {(f) => <f.SwitchField label="Different colour for corners" />}
    </form.AppField>
    <form.AppField name="clear">
      {(f) => (
        <f.SwitchField
          label="See-through background"
          hint="Only put it on something light"
        />
      )}
    </form.AppField>
  </>
);

export function Logo({ form, values }: Props) {
  const file = useFiles((s) => s.qr[0]?.file);
  return (
    <>
      <form.AppField name="logo">
        {(f) => (
          <f.SegmentedField
            label="In the middle"
            options={[
              { value: "none", label: "Nothing" },
              { value: "glyph", label: "Icon" },
              { value: "picture", label: "Picture" },
            ]}
          />
        )}
      </form.AppField>
      {values.logo === "picture" && (
        <div className="grid gap-1.5">
          <AddFiles intake={logoIntake}>
            <span className="min-w-0 truncate">
              {file ? file.name : "Choose your logo"}
            </span>
          </AddFiles>
          <p className="text-[13px] leading-snug text-muted">
            It stays on your device and isn't part of this page's link.
          </p>
        </div>
      )}
      {values.logo !== "none" && (
        <>
          <form.AppField name="logoSize">
            {(f) => (
              <f.SliderField
                label="Size"
                min={12}
                max={30}
                format={(v) => `${v}%`}
                hint="Stops growing where the code would no longer scan."
              />
            )}
          </form.AppField>
          <form.AppField name="logoShape">
            {(f) => (
              <f.SegmentedField
                label="Shape"
                options={[
                  { value: "square", label: "Square" },
                  { value: "circle", label: "Circle" },
                ]}
              />
            )}
          </form.AppField>
        </>
      )}
    </>
  );
}

export const Frame = ({ form, values }: Props) => (
  <>
    <form.AppField name="frame">
      {(f) => <f.SegmentedField label="Style" options={FRAME_OPTIONS} />}
    </form.AppField>
    {values.frame !== "none" && (
      <form.AppField name="caption">
        {(f) => (
          <f.TextField
            label="Caption"
            maxLength={40}
            placeholder={TYPE_INFO[values.type].caption}
          />
        )}
      </form.AppField>
    )}
  </>
);

export const Scanning = ({ form, values }: Props) => (
  <>
    {values.logo === "none" ? (
      <form.AppField name="ecc">
        {(f) => (
          <f.SegmentedField
            label="Survives damage up to"
            options={[
              { value: "L", label: "7%" },
              { value: "M", label: "15%" },
              { value: "Q", label: "25%" },
              { value: "H", label: "30%" },
            ]}
          />
        )}
      </form.AppField>
    ) : (
      <p className="text-sm text-muted">
        With a logo the code is made as tough as it can be (30%).
      </p>
    )}
    <form.AppField name="quiet">
      {(f) => (
        <f.SliderField
          label="Empty space around"
          min={0}
          max={8}
          hint="4 is the standard. Less only works on a plain, light surface."
        />
      )}
    </form.AppField>
  </>
);

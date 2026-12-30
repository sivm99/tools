import { useSelector } from "@tanstack/react-form";
import { useId } from "react";

import { Help } from "@/components/help/help";
import { CopyButton } from "@/components/links/copy-button";

import { check, isVpa } from "../content/fields";
import type { QrForm } from "./form";
import { useWifiPassword } from "./wifi-password";

export function UpiFields({ form }: { form: QrForm }) {
  const vpa = useSelector(form.store, (s) => s.values.vpa.trim());
  return (
    <>
      <form.AppField name="vpa" validators={{ onChange: check.vpa }}>
        {(f) => (
          <f.TextField
            label="UPI ID"
            mono
            maxLength={120}
            placeholder="name@bank"
            autoCapitalize="none"
            spellCheck={false}
            hint="In your payment app, under your profile."
          />
        )}
      </form.AppField>
      <form.AppField name="payee">
        {(f) => (
          <f.TextField
            label="Name"
            maxLength={80}
            placeholder="Who gets the money"
          />
        )}
      </form.AppField>
      <form.AppField name="amount" validators={{ onChange: check.amount }}>
        {(f) => (
          <f.TextField
            label="Amount in ₹"
            mono
            inputMode="decimal"
            maxLength={12}
            placeholder="Payer decides"
            hint="Leave empty and the payer types it."
          />
        )}
      </form.AppField>
      <form.AppField name="note">
        {(f) => (
          <f.TextField label="Note" maxLength={80} placeholder="Order 42" />
        )}
      </form.AppField>
      {isVpa(vpa) && <CopyButton text={vpa}>Copy UPI ID</CopyButton>}
    </>
  );
}

function WifiPasswordField() {
  const { password, set } = useWifiPassword();
  const id = useId();
  return (
    <div>
      <div className="mb-1.5 flex items-center gap-1.5">
        <label htmlFor={id} className="text-sm font-medium">
          Password
        </label>
        <Help topic="/qr/create#wifiPassword" label="Password" />
      </div>
      <input
        id={id}
        value={password}
        onChange={({ target }) => set(target.value)}
        maxLength={63}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        aria-describedby={`${id}-note`}
        className="control font-mono"
      />
      <p
        id={`${id}-note`}
        className="mt-1.5 text-[13px] leading-snug text-muted"
      >
        It isn't put in this page's link, so type it again after a reload.
        Anyone who scans the code can read it.
      </p>
    </div>
  );
}

export function WifiFields({ form }: { form: QrForm }) {
  const open = useSelector(form.store, (s) => s.values.security === "nopass");
  return (
    <>
      <form.AppField name="ssid">
        {(f) => (
          <f.TextField
            label="Network name"
            maxLength={64}
            autoCapitalize="none"
            spellCheck={false}
            hint="Exactly as phones show it, capitals too."
          />
        )}
      </form.AppField>
      {!open && <WifiPasswordField />}
      <form.AppField name="security">
        {(f) => (
          <f.SegmentedField
            label="Security"
            options={[
              { value: "WPA", label: "WPA" },
              { value: "WEP", label: "WEP" },
              { value: "nopass", label: "None" },
            ]}
          />
        )}
      </form.AppField>
      <form.AppField name="hidden">
        {(f) => (
          <f.SwitchField
            label="Hidden network"
            hint="It doesn't show up in the list"
          />
        )}
      </form.AppField>
    </>
  );
}

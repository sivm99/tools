import { useSelector } from "@tanstack/react-form";

import { check } from "../content/fields";
import { COINS } from "../content/schema";
import type { QrForm } from "./form";

type Props = { form: QrForm };

export const ContactFields = ({ form }: Props) => (
  <>
    <div className="grid grid-cols-2 gap-3">
      <form.AppField name="first">
        {(f) => <f.TextField label="First name" maxLength={60} />}
      </form.AppField>
      <form.AppField name="last">
        {(f) => <f.TextField label="Last name" maxLength={60} />}
      </form.AppField>
    </div>
    <form.AppField name="phone" validators={{ onChange: check.phone }}>
      {(f) => (
        <f.TextField
          label="Phone"
          type="tel"
          maxLength={24}
          placeholder="+91 98765 43210"
        />
      )}
    </form.AppField>
    <form.AppField name="email" validators={{ onChange: check.email }}>
      {(f) => <f.TextField label="Email" type="email" maxLength={254} />}
    </form.AppField>
    <div className="grid grid-cols-2 gap-3">
      <form.AppField name="org">
        {(f) => <f.TextField label="Company" maxLength={100} />}
      </form.AppField>
      <form.AppField name="job">
        {(f) => <f.TextField label="Job" maxLength={100} />}
      </form.AppField>
    </div>
    <form.AppField name="site" validators={{ onChange: check.url }}>
      {(f) => <f.TextField label="Website" type="url" maxLength={300} />}
    </form.AppField>
    <form.AppField name="address">
      {(f) => (
        <f.TextareaField
          label="Address"
          rows={2}
          maxLength={200}
          hint="Fill in only what people need: less makes a simpler code."
        />
      )}
    </form.AppField>
  </>
);

export function EventFields({ form }: Props) {
  const allDay = useSelector(form.store, (s) => s.values.allDay);
  const type = allDay ? "date" : "datetime-local";
  return (
    <>
      <form.AppField name="title">
        {(f) => <f.TextField label="Name" maxLength={150} />}
      </form.AppField>
      <form.AppField
        name="allDay"
        listeners={{
          onChange: ({ value }) => {
            for (const name of ["start", "end"] as const) {
              const moment = form.getFieldValue(name);
              if (moment)
                form.setFieldValue(
                  name,
                  value ? moment.slice(0, 10) : `${moment}T09:00`,
                );
            }
          },
        }}
      >
        {(f) => <f.SwitchField label="All day" />}
      </form.AppField>
      <form.AppField name="start">
        {(f) => <f.TextField label="Starts" type={type} />}
      </form.AppField>
      <form.AppField
        name="end"
        validators={{
          onChangeListenTo: ["start"],
          onChange: ({ value, fieldApi }) =>
            value && value < fieldApi.form.getFieldValue("start")
              ? "It can't end before it starts"
              : undefined,
        }}
      >
        {(f) => (
          <f.TextField
            label="Ends"
            type={type}
            hint="Local time, wherever the phone is. You can leave the end out."
          />
        )}
      </form.AppField>
      <form.AppField name="place">
        {(f) => <f.TextField label="Place" maxLength={300} />}
      </form.AppField>
      <form.AppField name="details">
        {(f) => <f.TextareaField label="Details" rows={2} maxLength={500} />}
      </form.AppField>
    </>
  );
}

const name = (coin: string) => coin[0]!.toUpperCase() + coin.slice(1);

export const CryptoFields = ({ form }: Props) => (
  <>
    <form.AppField name="coin">
      {(f) => (
        <f.SelectField
          label="Coin"
          options={COINS.map((coin) => ({ value: coin, label: name(coin) }))}
        />
      )}
    </form.AppField>
    <form.AppField
      name="wallet"
      validators={{
        onChangeListenTo: ["coin"],
        onChange: ({ value, fieldApi }) =>
          check.wallet(fieldApi.form.getFieldValue("coin")).safeParse(value)
            .error?.issues[0]?.message,
      }}
    >
      {(f) => (
        <f.TextField
          label="Wallet address"
          mono
          maxLength={120}
          autoCapitalize="none"
          spellCheck={false}
          hint="Compare the first and last few characters: payments can't be taken back."
        />
      )}
    </form.AppField>
    <form.AppField
      name="coinAmount"
      validators={{ onChange: check.coinAmount }}
    >
      {(f) => (
        <f.TextField
          label="Amount"
          mono
          inputMode="decimal"
          maxLength={30}
          placeholder="Sender decides"
        />
      )}
    </form.AppField>
  </>
);

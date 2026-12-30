import type { ReactNode } from "react";

import { check } from "../content/fields";
import type { QrType } from "../content/schema";
import type { QrForm } from "./form";
import { ContactFields, CryptoFields, EventFields } from "./long-fields";
import { UpiFields, WifiFields } from "./upi-wifi-fields";

type Fields = (props: { form: QrForm }) => ReactNode;

const PhoneField = ({ form, chat }: { form: QrForm; chat?: boolean }) => (
  <form.AppField
    name="phone"
    validators={{ onChange: chat ? check.whatsapp : check.phone }}
  >
    {(f) => (
      <f.TextField
        label={chat ? "WhatsApp number" : "Phone number"}
        type="tel"
        maxLength={24}
        placeholder="+91 98765 43210"
        hint={
          chat
            ? "With the country code. Ten digits alone count as Indian."
            : "Add the country code if people abroad may scan it."
        }
      />
    )}
  </form.AppField>
);

const MessageField = ({ form }: { form: QrForm }) => (
  <form.AppField name="message">
    {(f) => (
      <f.TextareaField
        label="Message"
        maxLength={700}
        hint="Already typed when they open it. Leave empty for none."
      />
    )}
  </form.AppField>
);

const WebsiteFields: Fields = ({ form }) => (
  <form.AppField name="url" validators={{ onChange: check.url }}>
    {(f) => (
      <f.TextField
        label="Web address"
        type="url"
        maxLength={2000}
        placeholder="hishivam.com"
        hint="Shorter addresses make simpler codes that scan from further away."
      />
    )}
  </form.AppField>
);

const TextFields: Fields = ({ form }) => (
  <form.AppField name="text">
    {(f) => (
      <f.TextareaField
        label="Text"
        rows={5}
        maxLength={2000}
        placeholder="A note, a serial number, anything"
        hint={`${f.state.value.length} of 2,000 characters`}
      />
    )}
  </form.AppField>
);

const EmailFields: Fields = ({ form }) => (
  <>
    <form.AppField name="email" validators={{ onChange: check.email }}>
      {(f) => (
        <f.TextField
          label="To"
          type="email"
          maxLength={254}
          placeholder="you@example.com"
        />
      )}
    </form.AppField>
    <form.AppField name="subject">
      {(f) => <f.TextField label="Subject" maxLength={200} />}
    </form.AppField>
    <form.AppField name="body">
      {(f) => <f.TextareaField label="Message" maxLength={1000} />}
    </form.AppField>
  </>
);

const MapFields: Fields = ({ form }) => (
  <>
    <form.AppField
      name="place"
      validators={{
        onChangeListenTo: ["mapAs"],
        onChange: ({ value, fieldApi }) =>
          fieldApi.form.getFieldValue("mapAs") === "geo"
            ? check.geo.safeParse(value).error?.issues[0]?.message
            : undefined,
      }}
    >
      {(f) => (
        <f.TextField
          label="Address or coordinates"
          maxLength={300}
          placeholder="Gateway of India, Mumbai"
          hint="For an exact spot, long-press it in Google Maps and copy the numbers."
        />
      )}
    </form.AppField>
    <form.AppField name="mapAs">
      {(f) => (
        <f.SegmentedField
          label="Opens in"
          options={[
            { value: "google", label: "Google Maps" },
            { value: "geo", label: "Any maps app" },
          ]}
        />
      )}
    </form.AppField>
  </>
);

const AppFields: Fields = ({ form }) => (
  <>
    <form.AppField name="store">
      {(f) => (
        <f.SegmentedField
          label="Store"
          options={[
            { value: "google", label: "Play Store" },
            { value: "apple", label: "App Store" },
          ]}
        />
      )}
    </form.AppField>
    <form.AppField
      name="app"
      validators={{
        onChangeListenTo: ["store"],
        onChange: ({ value, fieldApi }) =>
          check.app(fieldApi.form.getFieldValue("store")).safeParse(value).error
            ?.issues[0]?.message,
      }}
    >
      {(f) => (
        <f.TextField
          label="App link"
          maxLength={300}
          placeholder="Paste the link from the store"
          hint="In the store, open the app and use Share to copy its link."
        />
      )}
    </form.AppField>
  </>
);

const FIELDS: Record<QrType, Fields> = {
  website: WebsiteFields,
  text: TextFields,
  upi: UpiFields,
  phone: PhoneField,
  sms: ({ form }) => (
    <>
      <PhoneField form={form} />
      <MessageField form={form} />
    </>
  ),
  whatsapp: ({ form }) => (
    <>
      <PhoneField form={form} chat />
      <MessageField form={form} />
    </>
  ),
  email: EmailFields,
  wifi: WifiFields,
  contact: ContactFields,
  event: EventFields,
  map: MapFields,
  app: AppFields,
  crypto: CryptoFields,
};

export function ContentFields({ form, type }: { form: QrForm; type: QrType }) {
  const Fields = FIELDS[type];
  return <Fields key={type} form={form} />;
}

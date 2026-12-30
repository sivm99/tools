import { createFormHook } from "@tanstack/react-form";

import {
  ColorField,
  SegmentedField,
  SelectField,
  SliderField,
  SwitchField,
} from "./choice-fields";
import { fieldContext, formContext } from "./form-context";
import {
  NumberField,
  PasswordField,
  TextareaField,
  TextField,
} from "./text-fields";

export const { useAppForm, withForm } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: {
    TextField,
    TextareaField,
    NumberField,
    PasswordField,
    SliderField,
    SegmentedField,
    SelectField,
    SwitchField,
    ColorField,
  },
  formComponents: {},
});

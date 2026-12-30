import { useSelector } from "@tanstack/react-form";
import { useQuery } from "@tanstack/react-query";

import { useDebounced } from "@/hooks/use-debounced";
import { useFiles } from "@/stores/files-store";

import { encodeContent, sampleOf } from "../content/encode";
import { TYPE_INFO } from "../content/types";
import { drawQr, type QrJob } from "../draw/qr-svg";
import { zStyle } from "../draw/style";
import type { QrForm } from "./form";
import { logoQuery } from "./logo-picture";
import { judge, readsBack } from "./verdict";
import { useWifiPassword } from "./wifi-password";

/** From the settings to the drawing: what the code says, how it looks, and whether it scans. */
export function useQr(form: QrForm) {
  const values = useSelector(form.store, (s) => s.values);
  const wifiPassword = useWifiPassword((s) => s.password);
  const logo = useFiles((s) => s.qr[0]);
  const { data: picture = null } = useQuery(logoQuery(logo));

  const text = encodeContent({ ...values, wifiPassword });
  const { type } = values;
  const job: QrJob = {
    text: text ?? sampleOf(type),
    type,
    style: zStyle.parse(values),
    caption: values.caption.trim() || TYPE_INFO[type].caption,
    picture,
    id: "qr",
  };
  const drawing = drawQr(job);

  const usesPicture = values.logo === "picture" && !!picture;
  const settled = useDebounced(
    { ...job, picture: null, logo: usesPicture ? logo?.id : null },
    250,
  );
  const { data: reads } = useQuery({
    queryKey: ["qr-reads", settled],
    queryFn: () => readsBack({ ...settled, picture }),
    enabled: text !== null && !!drawing,
    placeholderData: (previous) => previous,
    staleTime: Infinity,
    gcTime: 60_000,
  });

  return {
    values,
    text,
    drawing,
    verdict:
      text !== null && drawing && reads !== undefined
        ? judge(job, reads)
        : null,
  };
}
export type Qr = ReturnType<typeof useQr>;

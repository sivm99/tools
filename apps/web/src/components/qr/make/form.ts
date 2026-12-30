import { useToolForm } from "@/hooks/use-tool-form";

import { zQr } from "./schema";

export const useQrForm = () => useToolForm(zQr);
export type QrForm = ReturnType<typeof useQrForm>;

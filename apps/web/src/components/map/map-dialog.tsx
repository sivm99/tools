import { lazy } from "react";

import { OverlayDialog } from "@/components/search/overlay";

import "./map.css";

const importMap = () => import("./tool-map");
const ToolMap = lazy(importMap);

export const prepareMap = () => void importMap().catch(() => null);

/** All tools on one sheet. Mounted once, in the shell. */
export const MapDialog = () => (
  <OverlayDialog id="tool-map" label="Map of all tools" className="map-dialog">
    <ToolMap />
  </OverlayDialog>
);

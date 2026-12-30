import {
  Braces,
  Droplets,
  FileImage,
  FileMinus2,
  PenTool,
  Spline,
} from "lucide-react";

import type { Section } from "./types";

export const svg: Section = {
  id: "svg",
  name: "SVG",
  does: "Clean, convert, trace and draw vectors.",
  icon: Spline,
  tools: [
    {
      path: "/svg/optimize",
      name: "Optimize SVG",
      does: "Strip what design apps leave behind.",
      icon: FileMinus2,
      words: "svgo minify compress clean shrink smaller",
      local: true,
    },
    {
      path: "/svg/to-image",
      name: "SVG to image",
      does: "Save an SVG as PNG, WebP or JPEG at any size.",
      icon: FileImage,
      words: "png jpg export raster convert",
      local: true,
    },
    {
      path: "/svg/trace",
      name: "Image to SVG",
      does: "Trace a logo or drawing into clean shapes.",
      icon: PenTool,
      words: "vectorize vector trace convert png jpg logo",
    },
    {
      path: "/svg/to-code",
      name: "SVG to code",
      does: "React component, CSS background or data URI.",
      icon: Braces,
      words: "jsx react css data uri component",
      local: true,
    },
    {
      path: "/svg/recolor",
      name: "Recolour SVG",
      does: "Swap any colour in a drawing for another.",
      icon: Droplets,
      words: "color change fill stroke replace",
      local: true,
    },
    {
      path: "/svg/shapes",
      name: "Shape maker",
      does: "Blobs, waves and patterns, drawn from maths.",
      icon: Spline,
      words: "blob wave pattern generator background",
      local: true,
    },
  ],
};

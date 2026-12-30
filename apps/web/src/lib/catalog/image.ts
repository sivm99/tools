import {
  ArrowLeftRight,
  Binary,
  Blend,
  CropIcon,
  FlipHorizontal2,
  Grid2X2,
  ImageDown,
  Palette,
  Scaling,
  SlidersHorizontal,
} from "lucide-react";

import type { Section } from "./types";

export const image: Section = {
  id: "image",
  name: "Image",
  does: "Shrink, resize, crop and convert pictures.",
  icon: ImageDown,
  tools: [
    {
      path: "/image/compress",
      name: "Compress image",
      does: "Make pictures smaller, or hit an exact size in KB.",
      icon: ImageDown,
      words: "reduce size smaller shrink photo picture 50kb 100kb form upload",
    },
    {
      path: "/image/resize",
      name: "Resize image",
      does: "Set the width and height in pixels.",
      icon: Scaling,
      words:
        "dimensions scale pixels photo picture bigger smaller width height",
    },
    {
      path: "/image/crop",
      name: "Crop image",
      does: "Cut out the part you want, in any ratio.",
      icon: CropIcon,
      words: "trim cut aspect ratio photo picture",
      local: true,
    },
    {
      path: "/image/convert",
      name: "Convert image",
      does: "Change between JPEG, PNG and WebP. iPhone HEIC works in Safari.",
      icon: ArrowLeftRight,
      words: "jpg jpeg png webp heic format photo picture change",
    },
    {
      path: "/image/rotate",
      name: "Rotate and flip",
      does: "Turn a picture or mirror it.",
      icon: FlipHorizontal2,
      words: "mirror turn image photo picture",
    },
    {
      path: "/image/adjust",
      name: "Adjust colours",
      does: "Change brightness and saturation, or go black and white.",
      icon: SlidersHorizontal,
      words:
        "brightness saturation grayscale black white image photo filter colors",
    },
    {
      path: "/image/palette",
      name: "Colour palette",
      does: "Find the main colours in a picture.",
      icon: Palette,
      words: "colors hex picker image photo",
      local: true,
    },
    {
      path: "/image/favicon",
      name: "Favicon maker",
      does: "Every icon size a website needs, from one picture.",
      icon: Grid2X2,
      words: "ico icon website app logo",
      local: true,
    },
    {
      path: "/image/placeholder",
      name: "Blur placeholder",
      does: "A tiny blurred preview to show while a picture loads.",
      icon: Blend,
      words: "lqip thumbhash blurhash base64 image loading",
    },
    {
      path: "/image/base64",
      name: "Image to Base64",
      does: "A picture as text for HTML and CSS.",
      icon: Binary,
      words: "data uri url encode photo",
      local: true,
    },
  ],
};

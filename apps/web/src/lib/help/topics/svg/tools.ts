import type { ToolTopic } from "../../types";
import { LOCAL, SENT, tool } from "../../write";

const SVG =
  "An SVG is a drawing stored as shapes instead of dots, so it stays sharp at any size.";

export const svgTools: Record<string, ToolTopic> = {
  "/svg/optimize": tool(
    "How optimizing works",
    `Makes an SVG smaller by taking out what design apps leave behind. ${SVG}`,
    [
      "Drop your SVGs, or paste the code.",
      "Compare before and after.",
      "Download or copy the code.",
    ],
    "Up to 30 files, 50 MB each. If curves look different, keep more decimals.",
    LOCAL,
  ),
  "/svg/to-image": tool(
    "How SVG to image works",
    `Saves a drawing as a PNG, WebP or JPEG, for apps that don't take SVG. ${SVG}`,
    [
      "Drop your SVGs, or paste the code.",
      "Choose a scale, an exact size or a set of app icons.",
      "Pick the format and background, then download.",
    ],
    "At most 8,192 pixels on a side and 16.7 million in all, the most every browser can draw. Fonts that aren't on your device are replaced.",
    LOCAL,
  ),
  "/svg/trace": tool(
    "How image to SVG works",
    `Follows the edges in a picture and redraws it as shapes. ${SVG}`,
    [
      "Drop a logo, a drawing or a scan.",
      "Start from Logo, Drawing, Photo, Pixel art or Ink.",
      "Move the sliders until it looks clean.",
      "Download the SVG.",
    ],
    "Best for flat colours and clear edges. A photo turns into thousands of patches. Pictures over 4 megapixels are made smaller before tracing. Letters become shapes, not text.",
    SENT,
  ),
  "/svg/to-code": tool(
    "How SVG to code works",
    `Turns a drawing into code you can paste into a website. ${SVG}`,
    [
      "Drop an SVG, or paste its code.",
      "Choose React, Vue, HTML, CSS, Mask or Data URI.",
      "Copy the code.",
    ],
    "One drawing at a time. CSS and Data URI keep the drawing's own colours. Mask takes the colour of the text around it.",
    LOCAL,
  ),
  "/svg/recolor": tool(
    "How recolouring works",
    `Swaps the colours in a drawing. ${SVG}`,
    [
      "Drop an SVG, or paste its code.",
      "Tap a colour and choose another.",
      "Or turn all colours at once, or make it one colour.",
      "Download or copy.",
    ],
    "One drawing at a time. Photos placed inside an SVG keep their colours.",
    LOCAL,
  ),
  "/svg/shapes": tool(
    "How the shape maker works",
    "Draws blobs, waves and patterns for backgrounds and posters. You need no file.",
    [
      "Pick a kind of shape.",
      "Press Shuffle until you like one.",
      "Change the sliders and colours.",
      "Download it as SVG or PNG, or copy the CSS.",
    ],
    "Everything is in the page's address: bookmark it to get the same shape again. You may use what you make for anything.",
    "There is no file. The shape is drawn in this browser.",
  ),
};

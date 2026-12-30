import type { ToolTopic } from "../../types";
import { LOCAL, SENT, tool } from "../../write";

const LIMITS =
  "Up to 30 pictures at once, 50 MB and 80 megapixels each. iPhone photos (HEIC) open only in browsers that can show them, such as Safari.";
const GPS =
  "The location and camera details saved in a photo are left out of the result.";
const BROWSER = "Up to 50 MB a picture.";

export const imageTools: Record<string, ToolTopic> = {
  "/image/compress": tool(
    "How compressing works",
    "Makes pictures smaller, for example for a form that only takes 50 KB.",
    [
      "Drop your pictures.",
      "Lower the quality, or type the size the file may have.",
      "Drag the line across the picture to compare before and after.",
      "Download. Several pictures come as a ZIP.",
    ],
    `${LIMITS} ${GPS} An animated GIF comes out as one still picture.`,
    SENT,
  ),
  "/image/resize": tool(
    "How resizing works",
    "Gives pictures the width and height you need.",
    [
      "Drop your pictures.",
      "Type a width or a height, or choose a percentage.",
      "Check the new size, then download.",
    ],
    `${LIMITS} ${GPS} Making a small picture larger doesn't bring back detail.`,
    SENT,
  ),
  "/image/crop": tool(
    "How cropping works",
    "Cuts out the part of a picture you want to keep.",
    [
      "Drop a picture.",
      "Pick a shape, such as a square or a passport photo.",
      "Drag the frame and its corners.",
      "Download. With several pictures, all get the same crop.",
    ],
    `Up to 30 pictures at once, 50 MB each. ${GPS} What you cut off is really gone from the new file.`,
    LOCAL,
  ),
  "/image/convert": tool(
    "How converting works",
    "Saves pictures in another format, when a site or an app doesn't accept yours.",
    ["Drop your pictures.", "Pick WebP, JPEG or PNG.", "Download."],
    `${LIMITS} ${GPS} JPEG can't be see-through, so clear parts turn white.`,
    SENT,
  ),
  "/image/rotate": tool(
    "How turning works",
    "Turns a picture by quarters, or mirrors it.",
    ["Drop your pictures.", "Tap a button until it looks right.", "Download."],
    `${LIMITS} ${GPS} A picture that is slightly crooked can't be straightened here.`,
    SENT,
  ),
  "/image/adjust": tool(
    "How adjusting works",
    "Makes a picture brighter, more colourful, or black and white.",
    [
      "Drop your pictures.",
      "Tap a ready-made look, or move the sliders.",
      "Download.",
    ],
    `${LIMITS} ${GPS} Parts that are pure white or pure black hold no detail to bring back.`,
    SENT,
  ),
  "/image/palette": tool(
    "How the palette works",
    "Finds the main colours in a picture, for a website or a design.",
    [
      "Drop a picture.",
      "Choose how many colours you want.",
      "Tap a colour to copy it, or tap the picture to pick any spot.",
    ],
    `${BROWSER} The percentage is how much of the picture is close to that colour.`,
    LOCAL,
  ),
  "/image/favicon": tool(
    "How the favicon maker works",
    "Makes the small icons a website needs for browser tabs and home screens.",
    [
      "Drop your logo. A square one works best.",
      "Set the space, the corners and the background.",
      "Download the ZIP and put the files in the top folder of your site.",
      "Copy the HTML into the head of your page.",
    ],
    `${BROWSER} Icons in a tab are 16 dots wide, so thin lines and small words disappear.`,
    LOCAL,
  ),
  "/image/placeholder": tool(
    "How the blur placeholder works",
    "Makes a tiny blurred preview that people see while the real picture loads.",
    [
      "Drop a picture.",
      "Choose how you want the code.",
      "Paste it into your page, behind the real picture.",
    ],
    "Up to 50 MB and 80 megapixels. The preview shows colours and rough shapes, nothing you can recognise.",
    SENT,
  ),
  "/image/base64": tool(
    "How image to Base64 works",
    "Writes a picture as text, so that it can live inside HTML or CSS without a file of its own.",
    ["Drop a picture.", "Choose how you want the code.", "Copy it."],
    `${BROWSER} The text is about a third longer than the file, so it suits small icons under 32 KB. It holds the file as it is, with any location saved in it.`,
    LOCAL,
  ),
};

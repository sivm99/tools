import type { Topic } from "../../types";
import { topic } from "../../write";

const NO_SIZE = topic(
  "Drop width and height",
  "Takes the fixed size out of the drawing.",
  "On, your page's CSS decides how large it is. Without any CSS it fills the space it gets.",
  "An icon made at 24 × 24 can then be 16 in a button and 200 on a poster, from the same code.",
);

/** Optimizing, saving as a picture and as code. */
export const codeFields: Record<string, Topic> = {
  "/svg/optimize#precision": topic(
    "Decimals to keep",
    "How exactly the points of the drawing are written down.",
    "Fewer makes a smaller file. Too few, and curves get bumps and thin lines shift.",
    "With 2, a point at 12.34567 is written as 12.35. That is enough for most icons. Try 1, or even 0 for large drawings.",
  ),
  "/svg/optimize#merge": topic(
    "Join paths that look alike",
    "Turns neighbouring shapes with the same colour into one.",
    "Smaller, but you can't move or colour those shapes one by one later.",
    "Turn it off if you want to animate the parts of a logo.",
  ),
  "/svg/optimize#ids": topic(
    "Remove unused ids",
    "Ids are names inside the file that let one part point to another.",
    "On, unused names go and the rest get short ones. Off, all names stay as they are.",
    "Turn it off if your page's code looks for a part by name, such as #left-arm.",
  ),
  "/svg/optimize#scripts": topic(
    "Remove scripts",
    "An SVG can contain small programs. A drawing doesn't need them.",
    "Leave it on for files from someone else, because a script can do harm on your page.",
    "Icons and logos look the same without scripts.",
  ),
  "/svg/optimize#viewBox": topic(
    "Keep the viewBox",
    "The viewBox says which part of the drawing is shown. A browser needs it to scale the drawing.",
    "Off saves a few letters, but then a larger size only adds empty space.",
    "Keep it on, unless the drawing is always shown at its own size.",
  ),
  "/svg/optimize#fluid": NO_SIZE,
  "/svg/optimize#pretty": topic(
    "Readable code",
    "Puts every shape on its own line.",
    "Easier to read and change by hand, and a little larger. The drawing stays the same.",
    "Turn it on to change a colour in the code yourself. Leave it off for your website.",
  ),
  "/svg/to-image#by": topic(
    "How to set the size",
    "By scale, by exact pixels, or all common icon sizes at once.",
    "“Scale” multiplies the size the drawing has. “Exact” takes your numbers. “App icons” makes six squares.",
    "App icons gives 16, 32, 48, 180, 192 and 512 pixels, for tabs and home screens.",
  ),
  "/svg/to-image#scales": topic(
    "Save at",
    "How many times larger than the drawing itself. You can pick several.",
    "Phones and good screens show 2 or 3 dots where others show one, so websites often keep a 2× and a 3×.",
    "A 24 × 24 icon gives 24 at 1×, 48 at 2× and 72 at 3×.",
  ),
  "/svg/to-image#format": topic(
    "Save as",
    "The kind of file you get.",
    "PNG is exact and can be see-through. WebP is smaller and can be see-through too. JPEG always has a background.",
    "Take PNG for a logo in a letter or a slide.",
  ),
  "/svg/to-image#padding": topic(
    "Space around",
    "An empty edge around the drawing, as a share of the shorter side.",
    "The file keeps its size; the drawing in it gets smaller.",
    "10% on a 512 × 512 picture leaves 51 pixels free on each side.",
  ),
  "/svg/to-image#clear": topic(
    "See-through background",
    "Whether you can look through the empty parts.",
    "On, the drawing sits on whatever is behind it. Off, you choose a colour.",
    "Keep it on for a logo that goes on a coloured page.",
  ),
  "/svg/to-image#background": topic(
    "Background",
    "The colour behind the drawing. JPEG always needs one.",
    "It also fills the space around the drawing.",
    "A white logo needs a dark background, or you see nothing.",
  ),
  "/svg/to-code#as": topic(
    "Turn it into",
    "What kind of code you want.",
    "React and Vue make a component. HTML goes straight into a page. CSS makes a background. Mask takes the colour of the text. Data URI is one long address you can use anywhere.",
    "For an icon that changes colour when you point at it, take React, Vue, HTML or Mask.",
  ),
  "/svg/to-code#name": topic(
    "Name",
    "What the component or the CSS class is called.",
    "Spaces and signs are taken out, because code doesn't allow them.",
    "“arrow left” becomes ArrowLeft in React and .arrow-left in CSS.",
  ),
  "/svg/to-code#current": topic(
    "Main colour follows the text",
    "The colour used most is replaced by “the colour of the text around me”.",
    "The icon changes along with its button or link, also in dark mode. Other colours stay.",
    "A black arrow inside a blue link turns blue.",
  ),
  "/svg/to-code#fluid": NO_SIZE,
  "/svg/to-code#tidy": topic(
    "Clean it first",
    "Takes out what design apps leave behind before the code is written.",
    "The code gets shorter, because numbers are rounded and unused parts go. Turn it off if the drawing looks different.",
    "An icon from a design app often comes with layer names and notes. Your page doesn't need them.",
  ),
  "/svg/to-code#safe": topic(
    "Safe code",
    "Takes out scripts and everything that would load something from another website.",
    "Leave it on for drawings from the internet. Turn it off only for your own drawing that needs those parts.",
    "A hidden link that would tell someone else each time your page is opened is removed.",
  ),
};

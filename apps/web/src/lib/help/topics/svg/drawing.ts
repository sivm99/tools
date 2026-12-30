import type { Topic } from "../../types";
import { topic } from "../../write";

/** Tracing, recolouring and making shapes. */
export const drawingFields: Record<string, Topic> = {
  "/svg/trace#view": topic(
    "Show",
    "What you see on the page. It doesn't change the file.",
    "“Compare” puts the picture and the drawing side by side with a line to drag. “Outline” shows only the edges of the shapes.",
    "Use Outline to spot crumbs: many tiny loops mean you should ignore more specks.",
  ),
  "/svg/trace#mode": topic(
    "Colours",
    "Trace in colour, or only in black.",
    "Black and white gives one clean shape, best for signatures, stamps and ink drawings. Light parts become empty.",
    "A signature on paper: choose Black & white, and the paper disappears.",
  ),
  "/svg/trace#curve": topic(
    "Edges",
    "How the outline of each shape is drawn.",
    "“Smooth” makes curves. “Straight” uses short lines. “Pixels” follows every dot, like stairs.",
    "Smooth for a logo, Pixels for the figures of an old video game.",
    "trace-curves",
  ),
  "/svg/trace#speckle": topic(
    "Ignore specks",
    "Leaves out patches smaller than a square with this side.",
    "Higher gives a cleaner, smaller drawing, but small details such as the dot on an i can go.",
    "At 4, patches under 4 × 4 = 16 dots are dropped. Go up to 10 for a dusty scan.",
  ),
  "/svg/trace#precision": topic(
    "Colour detail",
    "How finely colours are told apart.",
    "Higher keeps shades apart and makes more shapes. Lower treats close shades as one.",
    "At 6 there are 64 steps each of red, green and blue. At 3 there are only 8, which looks like a poster.",
  ),
  "/svg/trace#layers": topic(
    "Merge close colours",
    "How different two neighbouring colours must be to become separate shapes.",
    "Higher merges more: fewer shapes, a smaller file and harder steps in soft shadows.",
    "A flat logo is clean at 32. For soft shading, try 16 or less.",
  ),
  "/svg/trace#corner": topic(
    "Round corners",
    "Bends up to this angle are drawn as a curve. Sharper bends stay a corner.",
    "Higher makes everything softer. Lower keeps more sharp corners.",
    "A square turns by 90° at each corner. At 60° its corners stay sharp, at 120° they become round.",
  ),
  "/svg/recolor#swaps": topic(
    "The colours in this drawing",
    "Every colour the drawing uses, the most used first. Left is what it was, right is what it is now.",
    "Tap one to change it everywhere. The arrow puts it back.",
    "Tap the blue of a logo and choose green: every blue part turns green at once.",
  ),
  "/svg/recolor#mono": topic(
    "One colour",
    "Draws everything in shades of one colour.",
    "Light parts stay light and dark parts stay dark. White stays white. Colours you changed by hand keep your choice.",
    "Give the logos of ten partners the same purple, and they look like a set.",
  ),
  "/svg/recolor#tone": topic(
    "The one colour",
    "The colour all the shades are made from.",
    "Strong colours give a clear result. Grey turns the drawing black and white.",
    "With #6a42d6 the whole drawing goes from dark to light purple.",
  ),
  "/svg/recolor#hue": topic(
    "Turn all colours",
    "Imagine all colours on a wheel. This turns the wheel, so every colour moves by the same amount.",
    "Colours that matched still match. Black, white and grey don't change.",
    "Turned by 120°, pure red becomes green (#17a34a).",
  ),
  "/svg/shapes#kind": topic(
    "Kind of shape",
    "Six families: blobs, waves, the lines of a hiking map, dots, a bent grid and triangles.",
    "The sliders below change their names, because they do something else for each kind.",
    "Waves suit the foot of a web page. Contours and dots are quiet enough to put text on.",
  ),
  "/svg/shapes#seed": topic(
    "Shuffle",
    "Every shape comes from a number, and Shuffle picks a new one.",
    "The same number with the same settings always draws the same shape, on any device.",
    "The link of this page holds the number. Send it to someone, and they see your shape.",
  ),
  "/svg/shapes#complexity": topic(
    "How much is in it",
    "Corners of a blob, bumps in a wave, hills on a map, or how many dots, lines or triangles there are.",
    "Higher is busier and gives a larger file.",
    "A blob with 6 has six corners you can drag on the page. Dots at 6 puts 24 of them side by side.",
  ),
  "/svg/shapes#contrast": topic(
    "How wild it is",
    "How far the shape moves away from being regular.",
    "0 is calm: a round blob, flat waves, equal dots, a straight grid. 100 is wild.",
    "Try 20 behind text and 80 for a poster.",
  ),
  "/svg/shapes#layers": topic(
    "Layers",
    "How many shapes or shades lie between the first and the second colour.",
    "More gives smoother steps from one colour to the other.",
    "A blob with 1 layer is one flat shape. With 5 it looks like an onion cut in half.",
  ),
  "/svg/shapes#from": topic(
    "From",
    "The colour of the first layer.",
    "The layers in between are mixed from this one and “To”.",
    "Two colours that are close look calm. Dark blue to orange looks like a sunset.",
  ),
  "/svg/shapes#to": topic(
    "To",
    "The colour of the last layer.",
    "The layers in between are mixed from “From” and this one.",
    "Make it the same as the background, and the shape seems to fade away.",
  ),
  "/svg/shapes#solid": topic(
    "Fill the background",
    "Whether there is a colour behind the shape.",
    "Off, the background is see-through and shows what lies behind it.",
    "Turn it off to place a blob behind a photo in your own design.",
  ),
  "/svg/shapes#paper": topic(
    "Background",
    "The colour behind the shape.",
    "A dark background makes the colours glow, a light one makes them softer.",
    "For a web page, take the page's own background colour, and you won't see an edge.",
  ),
  "/svg/shapes#size": topic(
    "Size",
    "The width and height of the drawing, in pixels.",
    "It sets the shape of the sheet. The SVG can be made larger later without getting blurry; the PNG can't.",
    "1200 × 630 is the picture that shows when you share a link in a chat.",
  ),
  "/svg/shapes#points": topic(
    "Dragged corners",
    "Where you moved the corners of a blob.",
    "Drag a dot on the blob to bend it. Shuffle, or “Undo my changes”, puts the corners back.",
    "Pull one corner far out to make a drop.",
  ),
  "/svg/shapes#move": topic(
    "Move on screen",
    "Lets the shape drift slowly while you look at it.",
    "It is only for this page. The file you save stands still, unless you choose to save it moving.",
    "Turn it off if it distracts you while you choose colours.",
  ),
  "/svg/shapes#moving": topic(
    "Save it moving",
    "Puts the movement into the SVG itself. Blobs and waves can do this.",
    "The file gets several times larger. It plays in a browser; most design and office apps show it standing still.",
    "Use it as the background of a web page. One round takes 24 seconds.",
  ),
};

import type { Topic } from "../../types";
import { topic } from "../../write";

/** How the code looks, how tough it is, and how it is saved. */
export const designFields: Record<string, Topic> = {
  "/qr/create#modules": topic(
    "Pattern",
    "The shape of the small squares that carry the text.",
    "It is only looks. Plain shapes scan best; thin or loose ones need good light.",
    "If the note says it won't scan, go back to Rounded or Square.",
  ),
  "/qr/create#eye": topic(
    "Corners",
    "The three large frames. A phone finds the code by them.",
    "Change the shape, but keep them easy to see.",
    "Round frames with round centres go together. Mixing round and square confuses some scanners.",
  ),
  "/qr/create#ball": topic(
    "Corner centres",
    "The solid shape inside each of the three large frames.",
    "Best the same shape as the frame around it.",
    "With Circle corners, choose Circle here too.",
  ),
  "/qr/create#fill": topic(
    "Fill",
    "One colour, or two that flow into each other.",
    "“Blend” runs from one side to the other, “Glow” from the middle outwards. Both colours have to be dark.",
    "Dark blue into dark green works. Dark blue into yellow doesn't: the yellow half can't be read.",
  ),
  "/qr/create#fg": topic(
    "Colour of the code",
    "The colour of the pattern.",
    "Dark on light scans best. The note under the settings warns you when the difference is too small.",
    "Black on white has a contrast of 21:1. Stay above 4:1.",
  ),
  "/qr/create#fg2": topic(
    "Second colour",
    "Where the blend or the glow ends.",
    "It has to be as easy to see on the background as the first one.",
    "Take a darker or lighter version of your first colour.",
  ),
  "/qr/create#angle": topic(
    "Direction",
    "Which way the two colours flow.",
    "It is only looks.",
    "0° and 180° use the same line, with the two colours swapped.",
  ),
  "/qr/create#bg": topic(
    "Background",
    "The colour behind the pattern and in the empty edge.",
    "Keep it light. Some scanners can't read light patterns on dark.",
    "Cream under dark brown is fine. White on black is a risk.",
  ),
  "/qr/create#clear": topic(
    "See-through background",
    "Leaves the background out, so that whatever is behind the code shows.",
    "Only put it on something light and plain. On a dark poster it can't be read.",
    "Good for engraving, or for printing on kraft paper.",
  ),
  "/qr/create#ownEyes": topic(
    "Different colour for corners",
    "Gives the three large frames a colour of their own.",
    "It adds some character without touching the part that carries the text.",
    "A black code with dark red corners.",
  ),
  "/qr/create#eyeColor": topic(
    "Colour of the corners",
    "The colour of the three large frames.",
    "It has to be dark as well, because phones look for the corners first.",
    "Take a dark shade from your logo.",
  ),
  "/qr/create#logo": topic(
    "In the middle",
    "Puts an icon or your logo on the code.",
    "It covers part of the pattern. The code repairs that by itself, so with a logo it is always made as tough as possible, with more squares.",
    "tools.hishivam.com needs 25 × 25 squares without a logo and 33 × 33 with one.",
  ),
  "/qr/create#logoSize": topic(
    "Size of the logo",
    "How much of the code's width the logo may take.",
    "It stops growing where too much would be covered, whatever you choose.",
    "At 22%, a code of 33 × 33 squares gives the logo 7 × 7 of them.",
  ),
  "/qr/create#logoShape": topic(
    "Shape of the logo",
    "A square space or a round one.",
    "A picture in the circle fills it, so its corners are cut off. In the square all of it is shown.",
    "Take Circle for a face, Square for a logo with words.",
  ),
  "/qr/create#frame": topic(
    "Frame",
    "A border around the code, with room for a few words.",
    "People scan more often when they know what they get. A frame makes the picture larger.",
    "“Scan to pay” on a counter.",
  ),
  "/qr/create#caption": topic(
    "Caption",
    "The words in the frame, up to 40 characters.",
    "Longer words get smaller letters. Empty, it says what fits the kind of code.",
    "“Menu” can be read from further away than “Scan here to see our menu”.",
  ),
  "/qr/create#ecc": topic(
    "Survives damage",
    "How much of the code can be dirty, torn or covered while it still scans.",
    "Higher needs more squares, which get smaller at the same print size.",
    "tools.hishivam.com takes 25 × 25 squares at 15%, and 33 × 33 at 30%. Take 15% on a screen, 25% or 30% outdoors.",
    "qr-recovery",
  ),
  "/qr/create#quiet": topic(
    "Empty space around",
    "The blank edge around the code, counted in squares.",
    "Phones need it to see where the code begins. Less than 2 often fails.",
    "4 is the standard. A code of 25 squares is then 33 wide, edges included.",
  ),
  "/qr/create#format": topic(
    "Save as",
    "The kind of file you get.",
    "SVG stays sharp at any size: take it for printing. PNG works everywhere. WebP is smaller, for websites.",
    "Send a print shop the SVG. Put the PNG in a chat.",
  ),
  "/qr/create#px": topic(
    "Width in pixels",
    "How many dots wide the picture is.",
    "More can be printed larger without getting blurry.",
    "At 300 dots per inch, a good print, 1024 pixels are 8.7 cm wide.",
  ),
  "/qr/create#away": topic(
    "Scanned from",
    "How far away people stand when they scan.",
    "It doesn't change the file. It tells you how wide to print the code: about a tenth of the distance, and more for full codes.",
    "A code of 25 squares, scanned from 1 m, should be at least 13.2 cm wide, edges included.",
  ),
};

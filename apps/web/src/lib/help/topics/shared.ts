import type { HelpTexts } from "../types";
import { topic } from "../write";

/** Settings that mean the same in several tools. */
export default {
  tools: {},
  fields: {
    "#pages": topic(
      "Choosing pages",
      "The pages this tool works on. Leave it empty for all of them.",
      "Type page numbers with commas between them, and a dash for a run of pages. You can also tap the pages themselves. The pages you leave out stay in the file, unchanged.",
      "In a 9-page PDF, “1-3, 5, 8-” means pages 1, 2, 3, 5, 8 and 9. A dash at the end runs to the last page.",
    ),
    "#quality": topic(
      "Quality",
      "How closely the saved picture follows the original, from rough to nearly perfect. It isn't a percentage of the size.",
      "Lower makes a smaller file. Go too low and you see blocks and smudges, first around text and sharp edges.",
      "Between 75 and 85 most photos look the same as the original. If the file is still too big, make the picture smaller before you go under 50.",
    ),
    "#width": topic(
      "Width",
      "How wide the result will be, in pixels. Pixels are the dots a picture is made of.",
      "With the height left empty, the height follows by itself and nothing is squashed.",
      "A 4000 × 3000 photo with width 1200 becomes 1200 × 900.",
    ),
    "#height": topic(
      "Height",
      "How tall the result will be, in pixels.",
      "With the width left empty, the width follows by itself and nothing is squashed.",
      "A 4000 × 3000 photo with height 600 becomes 800 × 600.",
    ),
  },
} satisfies HelpTexts;

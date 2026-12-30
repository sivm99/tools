import type { ToolTopic } from "../../types";
import { SENT, tool } from "../../write";

const SIGNED = "A digital signature in the file stops being valid.";
const SIZE = "Up to 50 MB.";

export const pdfTools: Record<string, ToolTopic> = {
  "/pdf/merge": tool(
    "How merging works",
    "Joins several PDFs into one, for example a form with its proofs.",
    [
      "Drop your PDFs, or tap to choose them.",
      "Drag them into the order you want.",
      "Press Merge and download the result.",
    ],
    `2 to 30 PDFs, 50 MB each and 100 MB together. Files attached inside a PDF and its hidden labels for screen readers don't come along. ${SIGNED}`,
    SENT,
  ),
  "/pdf/split": tool(
    "How splitting works",
    "Cuts one PDF into several, or takes out only the pages you need.",
    [
      "Drop a PDF.",
      "Tap the scissors between two pages to cut there, or choose “Every few” or “Each page”.",
      "Tap a page to leave it out.",
      "Download one PDF, or a ZIP when there are several.",
    ],
    `${SIZE} Files attached inside the PDF and its hidden labels for screen readers don't come along. ${SIGNED}`,
    SENT,
  ),
  "/pdf/compress": tool(
    "How compressing works",
    "Makes a PDF smaller by shrinking the pictures in it. Text and drawings are never turned into pictures, so they stay sharp and you can still search them.",
    [
      "Drop a PDF.",
      "Pick Light, Balanced or Strong.",
      "Compare the size and the look, then download.",
    ],
    `${SIZE} A PDF that is mostly text has little to shrink. If it can't get smaller, you get your own file back. Otherwise, a digital signature in it stops being valid.`,
    SENT,
  ),
  "/pdf/organize": tool(
    "How organizing works",
    "Puts pages in another order, turns, repeats or deletes them, and adds blank ones.",
    [
      "Drop a PDF.",
      "Drag a page to move it.",
      "Tap pages to select them, then turn, repeat or delete them together.",
      "Save the new order.",
    ],
    `${SIZE} Files attached inside the PDF and its hidden labels for screen readers don't come along. ${SIGNED}`,
    SENT,
  ),
  "/pdf/unlock": tool(
    "How unlocking works",
    "Makes a copy of a locked PDF that opens without a password. Limits on printing and copying go too.",
    [
      "Drop the locked PDF.",
      "Type its password.",
      "Press the button and download the open copy.",
    ],
    `${SIZE} You have to know the password: this tool doesn't guess or break it. ${SIGNED}`,
    `${SENT} The password is used once and isn't put in this page's link.`,
  ),
  "/pdf/protect": tool(
    "How protecting works",
    "Locks a PDF, so that it only opens with a password. It uses AES-256, the strongest lock a PDF can have.",
    [
      "Drop a PDF.",
      "Type the password twice.",
      "Choose what readers may do, then lock it.",
    ],
    `${SIZE} If you forget the password, nobody can open the copy, and neither can we. Keep the original. Very old PDF readers may not open it.`,
    `${SENT} The password is used once and isn't put in this page's link.`,
  ),
  "/pdf/images-to-pdf": tool(
    "How images become a PDF",
    "Puts each photo or scan on its own page of one PDF.",
    [
      "Drop your pictures.",
      "Drag them into order.",
      "Choose the paper and the margin, then make the PDF.",
    ],
    "Up to 60 pictures, 50 MB each and 100 MB together. JPEG photos go in untouched, so a location saved in them can stay. Run them through Compress image first to take it out.",
    SENT,
  ),
  "/pdf/pdf-to-images": tool(
    "How pages become images",
    "Saves pages of a PDF as pictures, to post or to put in a slide.",
    [
      "Drop a PDF.",
      "Pick the pages, or leave it at all of them.",
      "Choose PNG or JPEG and the sharpness, then save.",
    ],
    `${SIZE} Several pages come as a ZIP. Very large pages are kept to 40 million pixels each. Text in a picture can't be searched or copied.`,
    SENT,
  ),
  "/pdf/rotate": tool(
    "How rotating works",
    "Turns pages that lie on their side, and saves them that way.",
    ["Drop a PDF.", "Pick the pages.", "Choose which way to turn, then save."],
    `${SIZE} Pages turn by quarters, so a scan that is slightly crooked stays crooked. ${SIGNED}`,
    SENT,
  ),
  "/pdf/crop": tool(
    "How cropping works",
    "Trims the edges of pages, for example the wide margins of a scan.",
    [
      "Drop a PDF.",
      "Drag the edges of the page inwards, or use the sliders.",
      "Pick the pages it should apply to, then save.",
    ],
    `${SIZE} What you crop is hidden, not deleted: someone with a PDF editor can bring it back. Don't use it to hide secrets. ${SIGNED}`,
    SENT,
  ),
  "/pdf/watermark": tool(
    "How watermarks work",
    "Writes words over the pages, such as DRAFT or the name of who the copy is for.",
    [
      "Drop a PDF.",
      "Type the words.",
      "Set the size, angle and strength, and watch the page.",
      "Pick the pages, then save.",
    ],
    `${SIZE} Latin letters, numbers and common signs only. It makes copying less tempting, but someone with a PDF editor can take it out. ${SIGNED}`,
    SENT,
  ),
  "/pdf/page-numbers": tool(
    "How page numbers work",
    "Prints a number on every page, or only on the ones you pick.",
    [
      "Drop a PDF.",
      "Tap the place on the little page.",
      "Set the first number and the look, then save.",
    ],
    `${SIZE} Numbers already on the page stay, so check that the new ones don't land on top. ${SIGNED}`,
    SENT,
  ),
  "/pdf/n-up": tool(
    "How pages per sheet works",
    "Puts several pages on one sheet, to save paper or make a handout.",
    [
      "Drop a PDF.",
      "Choose how many pages go on a sheet.",
      "Set the paper and the space between, then save.",
    ],
    `${SIZE} The sheet is upright or sideways, whichever shows the pages larger. Links, bookmarks and form boxes stop working; what is filled in stays visible. ${SIGNED}`,
    SENT,
  ),
  "/pdf/extract-text": tool(
    "How taking out text works",
    "Gives you the words of a PDF as plain text, to copy or save.",
    ["Drop a PDF.", "Pick the pages.", "Read, copy or save the text."],
    `${SIZE} A scan is a photo of words, so there is nothing to take out: this tool can't read pictures. Fonts and layout are lost, and tables become plain lines.`,
    SENT,
  ),
  "/pdf/metadata": tool(
    "How PDF details work",
    "Shows and changes what a PDF says about itself: its title, author, subject and keywords.",
    [
      "Drop a PDF and see what it says now.",
      "Type only what you want to change.",
      "Or switch on “Wipe everything else”, then save.",
    ],
    `${SIZE} It doesn't change the pages. Names in the text or in comments stay, and so does a location saved inside a photo on a page. ${SIGNED}`,
    SENT,
  ),
  "/pdf/repair": tool(
    "How repairing works",
    "Rescues a PDF that won't open or shows an error.",
    [
      "Drop the damaged PDF.",
      "Press “Repair it”.",
      "Check the pages it found, then download.",
    ],
    `${SIZE} It saves the pages that are still in the file. If a download stopped halfway, the missing part can't come back: download it again. ${SIGNED}`,
    SENT,
  ),
};
